ALTER TABLE "reviews" ADD COLUMN "author_user_id" UUID;

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_author_user_id_fkey"
  FOREIGN KEY ("author_user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "reviews_author_user_id_idx" ON "reviews"("author_user_id");
