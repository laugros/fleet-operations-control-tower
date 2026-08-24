ALTER TABLE "demo_generation"
  DROP CONSTRAINT "ck_demo_generation_status",
  ADD CONSTRAINT "ck_demo_generation_status"
    CHECK ("status" IN ('CREATED','PREPARING','ACTIVE','RETIRED','FAILED'));
