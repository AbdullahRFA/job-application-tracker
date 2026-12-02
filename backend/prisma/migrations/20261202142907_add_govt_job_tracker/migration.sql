-- CreateEnum
CREATE TYPE "GovtApplicationMode" AS ENUM ('ONLINE_TELETALK', 'ONLINE_GOV_PORTAL', 'OFFLINE_POST', 'OTHER');

-- CreateEnum
CREATE TYPE "GovtJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_FEE_PENDING', 'APPLIED_PAID', 'ADMIT_CARD_READY', 'WRITTEN_EXAM', 'VIVA_SCHEDULED', 'SELECTED', 'REJECTED');

-- CreateTable
CREATE TABLE "govt_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ministry_or_dept" TEXT NOT NULL,
    "post_name" TEXT NOT NULL,
    "grade" TEXT,
    "vacancies" INTEGER,
    "education_req" TEXT,
    "experience_skills" TEXT,
    "age_limit" TEXT,
    "age_cutoff_date" TIMESTAMP(3),
    "eligible_districts" TEXT,
    "quota_rules" TEXT,
    "start_date" TIMESTAMP(3),
    "closing_date" TIMESTAMP(3) NOT NULL,
    "portal_url" TEXT,
    "application_mode" "GovtApplicationMode" NOT NULL DEFAULT 'ONLINE_TELETALK',
    "fee_amount" TEXT,
    "payment_method" TEXT,
    "fee_payment_deadline" TIMESTAMP(3),
    "doc_specs" TEXT,
    "memo_number" TEXT,
    "circular_date" TIMESTAMP(3),
    "circular_pdf_url" TEXT,
    "status" "GovtJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "govt_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "govt_job_applications_user_id_status_idx" ON "govt_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "govt_job_applications_user_id_closing_date_idx" ON "govt_job_applications"("user_id", "closing_date");

-- AddForeignKey
ALTER TABLE "govt_job_applications" ADD CONSTRAINT "govt_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
