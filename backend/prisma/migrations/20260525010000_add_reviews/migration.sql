CREATE TABLE "reviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "lecturer_id" UUID NOT NULL,
  "university_id" UUID NOT NULL,
  "course_code" VARCHAR(40) NOT NULL,
  "course_code_normalized" VARCHAR(40) NOT NULL,
  "semester" VARCHAR(80) NOT NULL,
  "rating" INTEGER NOT NULL,
  "difficulty" INTEGER NOT NULL,
  "would_take_again" BOOLEAN NOT NULL,
  "attendance" VARCHAR(40) NOT NULL,
  "textbook" VARCHAR(40) NOT NULL,
  "grade" VARCHAR(40),
  "content" TEXT NOT NULL,
  "tags" TEXT[] NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reviews_lecturer_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "reviews_lecturer_id_idx" ON "reviews"("lecturer_id");
CREATE INDEX "reviews_course_code_normalized_idx" ON "reviews"("course_code_normalized");
