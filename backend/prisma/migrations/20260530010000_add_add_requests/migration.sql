CREATE TABLE "add_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "type" VARCHAR(40) NOT NULL,
  "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
  "requester_user_id" UUID,
  "requester_name" VARCHAR(120) NOT NULL DEFAULT '',
  "requester_contact" VARCHAR(255) NOT NULL DEFAULT '',
  "university_name" VARCHAR(255) NOT NULL DEFAULT '',
  "university_id" UUID,
  "address" VARCHAR(255) NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "lecturer_name" VARCHAR(255) NOT NULL DEFAULT '',
  "department" VARCHAR(160) NOT NULL DEFAULT '',
  "note" TEXT NOT NULL DEFAULT '',
  "created_entity_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "reviewed_at" TIMESTAMP(3),

  CONSTRAINT "add_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "add_requests_status_idx" ON "add_requests"("status");
CREATE INDEX "add_requests_type_idx" ON "add_requests"("type");
CREATE INDEX "add_requests_created_at_idx" ON "add_requests"("created_at");
