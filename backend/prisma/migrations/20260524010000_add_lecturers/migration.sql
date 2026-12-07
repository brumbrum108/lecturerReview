CREATE TABLE "lecturers" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(255) NOT NULL,
  "department" VARCHAR(160) NOT NULL DEFAULT '',
  "university_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),

  CONSTRAINT "lecturers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "lecturers_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "lecturers_name_idx" ON "lecturers"("name");
CREATE INDEX "lecturers_university_id_idx" ON "lecturers"("university_id");
CREATE INDEX "lecturers_deleted_at_idx" ON "lecturers"("deleted_at");

CREATE UNIQUE INDEX "lecturers_name_university_active_unique"
ON "lecturers" (LOWER("name"), "university_id")
WHERE "deleted_at" IS NULL;
