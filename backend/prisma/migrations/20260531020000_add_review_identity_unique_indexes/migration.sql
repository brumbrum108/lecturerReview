CREATE UNIQUE INDEX IF NOT EXISTS "reviews_lecturer_course_author_user_unique"
  ON "reviews"("lecturer_id", "course_code_normalized", "author_user_id")
  WHERE "author_user_id" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "reviews_lecturer_course_anon_session_unique"
  ON "reviews"("lecturer_id", "course_code_normalized", "anonymous_session_hash")
  WHERE "anonymous_session_hash" IS NOT NULL;
