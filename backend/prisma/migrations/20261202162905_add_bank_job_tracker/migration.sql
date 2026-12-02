-- CreateEnum
CREATE TYPE "BankCategory" AS ENUM ('GOVT_BSC', 'PRIVATE_COMMERCIAL', 'ISLAMIC', 'FOREIGN', 'SPECIALIZED_GOVT');

-- CreateEnum
CREATE TYPE "BankCareerTrack" AS ENUM ('MTO_PO', 'OFFICER_GENERAL', 'CASH_TRACK', 'IT_SPECIALIZED', 'SALES_AGENT_SME');

-- CreateEnum
CREATE TYPE "BankJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_FEE_PENDING', 'APPLIED_COMPLETE', 'ADMIT_CARD_OPEN', 'WRITTEN_MCQ_SCHEDULED', 'VIVA_SCHEDULED', 'SELECTED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'BANK';

-- CreateTable
CREATE TABLE "bank_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "bank_category" "BankCategory" NOT NULL DEFAULT 'GOVT_BSC',
    "post_name" TEXT NOT NULL,
    "career_track" "BankCareerTrack" NOT NULL DEFAULT 'OFFICER_GENERAL',
    "is_permanent" BOOLEAN NOT NULL DEFAULT true,
    "salary_or_grade" TEXT,
    "posting_scope" TEXT,
    "min_degree_and_subject" TEXT,
    "min_cgpa_rules" TEXT,
    "third_division_ban" BOOLEAN NOT NULL DEFAULT true,
    "result_cutoff_date" TIMESTAMP(3),
    "age_limit" TEXT,
    "age_cutoff_date" TIMESTAMP(3),
    "service_bond_details" TEXT,
    "portal_url" TEXT,
    "bb_job_id" TEXT,
    "bb_cv_id_required" BOOLEAN NOT NULL DEFAULT false,
    "fee_amount" TEXT,
    "payment_method" TEXT,
    "admit_card_window" TEXT,
    "clean_cib_required" BOOLEAN NOT NULL DEFAULT true,
    "extra_requirements" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "BankJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedBankJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedBankJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "bank_job_applications_user_id_status_idx" ON "bank_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "bank_job_applications_user_id_closing_date_idx" ON "bank_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedBankJobs_B_index" ON "_SharedBankJobs"("B");

-- AddForeignKey
ALTER TABLE "bank_job_applications" ADD CONSTRAINT "bank_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedBankJobs" ADD CONSTRAINT "_SharedBankJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "bank_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedBankJobs" ADD CONSTRAINT "_SharedBankJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
