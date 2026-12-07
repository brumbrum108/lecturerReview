CREATE TABLE "review_votes" (
  "user_id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "value" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "review_votes_pkey" PRIMARY KEY ("user_id", "review_id"),
  CONSTRAINT "review_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_votes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_votes_value_check" CHECK ("value" IN (-1, 1))
);

CREATE TABLE "saved_reviews" (
  "user_id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "saved_reviews_pkey" PRIMARY KEY ("user_id", "review_id"),
  CONSTRAINT "saved_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "saved_reviews_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "review_reports" (
  "user_id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "review_reports_pkey" PRIMARY KEY ("user_id", "review_id"),
  CONSTRAINT "review_reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_reports_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "review_votes_review_id_idx" ON "review_votes"("review_id");
CREATE INDEX "saved_reviews_review_id_idx" ON "saved_reviews"("review_id");
CREATE INDEX "review_reports_review_id_idx" ON "review_reports"("review_id");
