CREATE TABLE "saved_lecturers" (
  "user_id" UUID NOT NULL,
  "lecturer_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "saved_lecturers_pkey" PRIMARY KEY ("user_id", "lecturer_id"),
  CONSTRAINT "saved_lecturers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "saved_lecturers_lecturer_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "saved_lecturers_lecturer_id_idx" ON "saved_lecturers"("lecturer_id");
