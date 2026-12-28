# Revisão técnica independente R10 da DEMO-R1 v2.1.4

## Parecer

A candidata v5 está **tecnicamente apta para avaliação de ratificação formal**.
O achado `R9-BLK-001` foi resolvido. Os 26 contratos G1 e as 133 asserções
declaradas passaram no commit revisado, com a ressalva de inicialização
do Docker descrita abaixo.

A candidata permanece em `PENDING_FINAL_REVIEW`. A decisão formal, o merge
e a autorização de G2–G6 continuam pendentes. `PR1-BLK-005` permanece aberto.

## Escopo e identificação

| Item | Valor |
| --- | --- |
| Branch | `codex/g1-runner-contract-corrections` |
| PR de referência | [#1](https://github.com/laugros/fleet-operations-control-tower/pull/1) |
| Base usada na comparação | `880e2f202014f8a9f17f58657ccf49e45541f796` |
| Commit técnico revisado | `b1c9067da220ef695c5b584fdd0804d6fdffd742` |
| Árvore Git | `f0f5450c1e35a45a9da2989cba0236fe3ceafce6` |
| Candidata | [v5](../../baseline/candidates/demo-r1-v2.1.4-g1-correction-integrity-root-v5.yaml) |
| SHA-256 literal da v5 | `948307f40b2fc54ae32f3f01d88fc3968aabc2c740ed369f55599692abb10500` |
| SHA-256 do conjunto protegido | `620c27a08c15b2978b1a955d47b0b070fc18991806e7e5bfd2d20df50a62d084` |

A revisão cobre o commit local. A referência local de acompanhamento
`origin/codex/g1-runner-contract-corrections` apontava para
`ce008a2291a20529962ab8bb4dc35ce8ac74b037`. O estado do PR remoto ficou
fora do escopo.

A execução usou um novo clone Windows, com o commit em HEAD destacado,
`core.autocrlf=true` e dependências instaladas com o lockfile congelado.
A independência é do procedimento técnico. O recálculo foi separado
dos verificadores do projeto e ocorreu no mesmo ambiente Codex que
preparou o pacote da revisão.

## Integridade e migrações

Um comparador validou o schema e derivou o conjunto protegido a partir
do diff com a base. Os 54 caminhos alterados incluem 47 protegidos e
sete exclusões. A migration original da fundação é o 48º arquivo
protegido. Todos os bytes, tamanhos, papéis e hashes coincidiram
com a v5 e com os blobs do Git. O hash agregado também coincidiu, e os
11 caminhos permitidos após a revisão correspondem à lista esperada.
A regra LF foi aplicada no checkout Windows. As candidatas v1 a v4
e os dois arquivos da revisão R9 preservaram seus bytes.

As duas entradas publicadas no diretório de migrations são idênticas
às da base. Uma migration posterior estende a restrição
`ck_demo_generation_status` para aceitar `PREPARING`. O Prisma aplicou
essa migration ao atualizar o banco da base. O segundo deploy ficou
sem pendências. A instalação limpa e o upgrade aceitaram `PREPARING`
e produziram o mesmo esquema. Isso resolve tecnicamente
`R9-BLK-001`.

## Verificações no commit v5

| Verificação | Resultado |
| --- | --- |
| Recálculo separado dos verificadores do projeto | 48 de 48 artefatos e hash do conjunto coincidentes |
| Verificação local da v5 e montagem | `PASS_CANDIDATE_MATCH_PENDING_RATIFICATION` |
| Estáticos G1 | 51 de 51 testes passaram, incluindo 22 de montagem e mutação |
| Lint | Passou com zero avisos |
| Migrações oficiais do Prisma | Upgrade e instalação limpa passaram |
| Contratos em tempo de execução | 26 de 26 passaram, com 133 de 133 asserções declaradas executadas |
| Modo `--require-ratified` | Ambos os verificadores retornaram código 1 com `RATIFICATION_VALIDATION_UNAVAILABLE` |

O contrato `TST-API-RESET-DEMO-SCENARIO-001` confirmou a asserção
`demo_generation_id` do evento `DemoResetRequested`. As 26 evidências
foram conferidas contra o catálogo e as fixtures. Nenhuma asserção
declarada ficou ausente. A preparação das fixtures ficou fora das
diferenças de banco atribuídas aos contratos.

## Ressalva de execução

As duas primeiras tentativas atingiram o limite de 120 segundos de
`pnpm demo:up` no teste `TST-DEMO-ENV-001`. Na segunda, o PostgreSQL
ficou saudável e o setup ainda estava em execução quando o prazo
acabou. Os logs das duas tentativas foram preservados.

A terceira tentativa passou com `COMPOSE_BAKE=false` no contexto
`desktop-linux`, usando o mesmo comando, o mesmo limite de 120 segundos
e um volume novo. A CA já confiável no Windows foi usada temporariamente
nos builds e removida ao final. Os contêineres e o volume do teste foram
removidos. O checkout permaneceu limpo.

O [JSON da revisão](demo-r1-v2.1.4-r10-independent-review-evidence.json)
registra métodos, hashes por artefato e resultados das três tentativas.
Os [26 registros de execução](../../test-results/g1-r10-review-0ba4404f5c/checkout/test-results/fotc-r10-b1c9067-0ba4404f5c-compose)
ficam no diretório local de evidências.
