ALTER TABLE "review_reports" ADD COLUMN "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING';
ALTER TABLE "review_reports" ADD COLUMN "resolved_at" TIMESTAMP(3);
