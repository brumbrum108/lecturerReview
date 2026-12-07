DROP INDEX IF EXISTS "reviews_lecturer_device_hash_unique";

CREATE UNIQUE INDEX "reviews_lecturer_course_device_hash_unique"
  ON "reviews"("lecturer_id", "course_code_normalized", "device_hash")
  WHERE "device_hash" IS NOT NULL;
