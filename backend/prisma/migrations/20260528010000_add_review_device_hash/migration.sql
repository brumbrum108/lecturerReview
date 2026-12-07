ALTER TABLE "reviews" ADD COLUMN "device_hash" VARCHAR(64);

CREATE INDEX "reviews_device_hash_idx" ON "reviews"("device_hash");

CREATE UNIQUE INDEX "reviews_lecturer_device_hash_unique"
  ON "reviews"("lecturer_id", "device_hash")
  WHERE "device_hash" IS NOT NULL;
