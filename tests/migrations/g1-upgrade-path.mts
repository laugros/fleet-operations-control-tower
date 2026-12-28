import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { dirname, resolve } from "node:path";

import { Client } from "pg";

const repositoryRoot = process.cwd();
const baseCommit = "880e2f202014f8a9f17f58657ccf49e45541f796";
const migrationsPath = "packages/database/prisma/migrations";
const foundationMigration = `${migrationsPath}/202608020001_g1_foundation/migration.sql`;
const correctionName = "202608240001_g1_demo_generation_preparing_status";
const correctionMigration = `${migrationsPath}/${correctionName}/migration.sql`;
const runId = `${process.pid}-${randomUUID().slice(0, 8)}`;
const containerName = `fotc-g1-migration-${runId}`;
const volumeName = `${containerName}-data`;
const temporaryProject = resolve(repositoryRoot, "packages/database/test-results", `g1-migration-${runId}`);
const prismaCli = resolve(repositoryRoot, "packages/database/node_modules/prisma/build/index.js");
const dockerLabel = `fotc.test.run=${runId}`;

interface CommandResult {
  stdout: string;
  stderr: string;
}

function run(
  command: string,
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv; timeout?: number } = {}
): CommandResult {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repositoryRoot,
    env: options.env ?? process.env,
    encoding: "utf8",
    timeout: options.timeout ?? 120_000,
    maxBuffer: 16 * 1024 * 1024,
    shell: false
  });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(" ")} failed: ${result.error?.message ?? stderr ?? stdout}`
  );
  return { stdout, stderr };
}

function gitBlob(path: string): Buffer {
  const result = spawnSync("git", ["show", `${baseCommit}:${path}`], {
    cwd: repositoryRoot,
    encoding: null,
    maxBuffer: 16 * 1024 * 1024,
    shell: false
  });
  assert.equal(result.status, 0, `Unable to read ${path} from ${baseCommit}`);
  return result.stdout as Buffer;
}

function baseMigrationPaths(): string[] {
  return run("git", ["ls-tree", "-r", "--name-only", baseCommit, "--", migrationsPath])
    .stdout.trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .sort();
}

function assertPublishedMigrationsImmutable(): string[] {
  const paths = baseMigrationPaths();
  assert(paths.includes(foundationMigration), "The PR base foundation migration is missing");
  for (const path of paths) {
    assert(existsSync(resolve(repositoryRoot, path)), `Published migration file is missing: ${path}`);
    const workingBytes = readFileSync(resolve(repositoryRoot, path));
    const gitCanonicalBytes = Buffer.from(
      workingBytes.toString("utf8").replaceAll("\r\n", "\n"),
      "utf8"
    );
    assert.deepEqual(gitCanonicalBytes, gitBlob(path), `Published migration changed: ${path}`);
  }
  return paths;
}

function assertCorrectiveMigration(): void {
  assert(existsSync(resolve(repositoryRoot, correctionMigration)), `Corrective migration is missing: ${correctionMigration}`);
  const source = readFileSync(resolve(repositoryRoot, correctionMigration), "utf8");
  assert.match(source, /ALTER TABLE "demo_generation"/);
  assert.match(source, /DROP CONSTRAINT "ck_demo_generation_status"/);
  assert.match(source, /ADD CONSTRAINT "ck_demo_generation_status"/);
  assert.match(source, /'CREATED','PREPARING','ACTIVE','RETIRED','FAILED'/);
}

function prepareBasePrismaProject(paths: string[]): string {
  const configPath = resolve(temporaryProject, "prisma.config.ts");
  const schemaTarget = resolve(temporaryProject, "prisma/schema.prisma");
  mkdirSync(dirname(schemaTarget), { recursive: true });
  writeFileSync(schemaTarget, readFileSync(resolve(repositoryRoot, "packages/database/prisma/schema.prisma")));
  for (const path of paths) {
    const relative = path.slice(`${migrationsPath}/`.length);
    const target = resolve(temporaryProject, "prisma/migrations", relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, gitBlob(path));
  }
  writeFileSync(
    configPath,
    `import { defineConfig } from "prisma/config";\n\nexport default defineConfig({\n  schema: "prisma/schema.prisma",\n  migrations: { path: "prisma/migrations" },\n  datasource: { url: process.env.DATABASE_URL }\n});\n`
  );
  return configPath;
}

function sleep(milliseconds: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

function createDisposablePostgres(): number {
  run("docker", ["volume", "create", "--label", dockerLabel, volumeName]);
  run("docker", [
    "run",
    "--detach",
    "--name", containerName,
    "--label", dockerLabel,
    "--publish", "127.0.0.1::5432",
    "--env", "POSTGRES_DB=fotc_upgrade",
    "--env", "POSTGRES_USER=fotc_migration",
    "--env", "POSTGRES_PASSWORD=fotc_migration",
    "--volume", `${volumeName}:/var/lib/postgresql/data`,
    "--health-cmd", "pg_isready -U fotc_migration -d fotc_upgrade",
    "--health-interval", "1s",
    "--health-timeout", "2s",
    "--health-retries", "60",
    "postgres:17-alpine"
  ]);
  let health = "";
  for (let attempt = 0; attempt < 60; attempt += 1) {
    health = run("docker", ["inspect", "--format", "{{.State.Health.Status}}", containerName]).stdout.trim();
    if (health === "healthy") break;
    sleep(1_000);
  }
  assert.equal(health, "healthy", "Disposable PostgreSQL did not become healthy");
  const published = run("docker", ["port", containerName, "5432/tcp"]).stdout.trim();
  const match = published.match(/:(\d+)$/);
  assert(match, `Unable to determine disposable PostgreSQL port from ${published}`);
  return Number(match[1]);
}

function databaseUrl(database: string, port: number): string {
  return `postgresql://fotc_migration:fotc_migration@127.0.0.1:${port}/${database}?schema=public`;
}

function prismaDeploy(configPath: string, url: string): CommandResult {
  return run(process.execPath, [prismaCli, "migrate", "deploy", "--config", configPath], {
    env: { ...process.env, DATABASE_URL: url },
    timeout: 180_000
  });
}

async function appliedMigrations(url: string): Promise<string[]> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query<{ migration_name: string }>(
      "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name"
    );
    return rows.map((row) => row.migration_name);
  } finally {
    await client.end();
  }
}

async function assertPreparingAccepted(url: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO demo_generation(id, seed_version, status, created_at)
       VALUES ('00000000-0000-4000-8000-000000000024', '2.1.3', 'PREPARING', now())`
    );
    const { rows } = await client.query<{ status: string }>(
      "SELECT status FROM demo_generation WHERE id='00000000-0000-4000-8000-000000000024'"
    );
    assert.equal(rows[0]?.status, "PREPARING", "Database did not preserve PREPARING");
    await client.query("ROLLBACK");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

async function structuralSnapshot(url: string): Promise<unknown> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const tables = await client.query(`
      SELECT table_name
        FROM information_schema.tables
       WHERE table_schema='public' AND table_type='BASE TABLE'
       ORDER BY table_name
    `);
    const columns = await client.query(`
      SELECT table_name,column_name,ordinal_position,data_type,udt_name,is_nullable,column_default
        FROM information_schema.columns
       WHERE table_schema='public'
       ORDER BY table_name,ordinal_position
    `);
    const constraints = await client.query(`
      SELECT rel.relname AS table_name,c.conname,c.contype,pg_get_constraintdef(c.oid) AS definition
        FROM pg_constraint c
        JOIN pg_class rel ON rel.oid=c.conrelid
        JOIN pg_namespace n ON n.oid=rel.relnamespace
       WHERE n.nspname='public'
       ORDER BY rel.relname,c.conname
    `);
    const indexes = await client.query(`
      SELECT tablename,indexname,indexdef
        FROM pg_indexes
       WHERE schemaname='public'
       ORDER BY tablename,indexname
    `);
    return { tables: tables.rows, columns: columns.rows, constraints: constraints.rows, indexes: indexes.rows };
  } finally {
    await client.end();
  }
}

function cleanupDisposableResources(): void {
  if (existsSync(temporaryProject)) rmSync(temporaryProject, { recursive: true, force: true });
  const container = spawnSync("docker", ["inspect", "--format", "{{.Name}} {{index .Config.Labels \"fotc.test.run\"}}", containerName], { encoding: "utf8", shell: false });
  if (container.status === 0) {
    assert.equal(container.stdout.trim(), `/${containerName} ${runId}`, "Refusing to remove unexpected container target");
    run("docker", ["rm", "--force", containerName]);
  }
  const volume = spawnSync("docker", ["volume", "inspect", "--format", "{{.Name}} {{index .Labels \"fotc.test.run\"}}", volumeName], { encoding: "utf8", shell: false });
  if (volume.status === 0) {
    assert.equal(volume.stdout.trim(), `${volumeName} ${runId}`, "Refusing to remove unexpected volume target");
    run("docker", ["volume", "rm", volumeName]);
  }
}

let summary: Record<string, unknown> | undefined;
try {
  const publishedMigrations = assertPublishedMigrationsImmutable();
  assertCorrectiveMigration();
  const baseConfig = prepareBasePrismaProject(publishedMigrations);
  const port = createDisposablePostgres();
  const upgradeUrl = databaseUrl("fotc_upgrade", port);
  const cleanUrl = databaseUrl("fotc_clean", port);
  const baseDeploy = prismaDeploy(baseConfig, upgradeUrl);
  assert.match(baseDeploy.stdout + baseDeploy.stderr, /Applying migration `202608020001_g1_foundation`/);
  assert.deepEqual(await appliedMigrations(upgradeUrl), ["202608020001_g1_foundation"]);

  const currentConfig = resolve(repositoryRoot, "packages/database/prisma.config.ts");
  const upgradeDeploy = prismaDeploy(currentConfig, upgradeUrl);
  assert.match(upgradeDeploy.stdout + upgradeDeploy.stderr, new RegExp(`Applying migration .${correctionName}.`));
  assert((await appliedMigrations(upgradeUrl)).includes(correctionName), "Corrective migration was not recorded after upgrade");
  const secondDeploy = prismaDeploy(currentConfig, upgradeUrl);
  assert.match(secondDeploy.stdout + secondDeploy.stderr, /No pending migrations to apply/);
  await assertPreparingAccepted(upgradeUrl);

  run("docker", ["exec", containerName, "createdb", "-U", "fotc_migration", "fotc_clean"]);
  const cleanDeploy = prismaDeploy(currentConfig, cleanUrl);
  assert.match(cleanDeploy.stdout + cleanDeploy.stderr, new RegExp(`Applying migration .${correctionName}.`));
  await assertPreparingAccepted(cleanUrl);
  assert.deepEqual(await structuralSnapshot(upgradeUrl), await structuralSnapshot(cleanUrl), "Upgrade and clean schemas diverge");
  summary = {
    status: "PASS",
    base_migrations_immutable: publishedMigrations.length,
    corrective_migration: correctionMigration,
    upgrade_detected_corrective_migration: true,
    second_deploy_pending_migrations: 0,
    preparing_accepted_upgrade: true,
    preparing_accepted_clean: true,
    structural_schema_equivalent: true,
    disposable_container: containerName,
    disposable_volume: volumeName
  };
} finally {
  cleanupDisposableResources();
}
assert(summary, "G1 migration upgrade-path validation did not complete");
process.stdout.write(`${JSON.stringify(summary)}\n`);
