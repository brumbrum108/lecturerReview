ALTER TABLE "reviews" ADD COLUMN "anonymous_session_hash" VARCHAR(64);

CREATE INDEX "reviews_anonymous_session_hash_idx" ON "reviews"("anonymous_session_hash");
