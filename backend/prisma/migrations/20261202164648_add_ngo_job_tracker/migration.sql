-- CreateEnum
CREATE TYPE "NgoOrgType" AS ENUM ('LOCAL_NGO', 'INGO', 'UN_AGENCY', 'DONOR_AGENCY');

-- CreateEnum
CREATE TYPE "NgoContractType" AS ENUM ('FIXED_TERM_PROJECT', 'CORE_REGULAR', 'EMERGENCY_RESPONSE', 'CONSULTANCY');

-- CreateEnum
CREATE TYPE "NgoJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_SUBMITTED', 'SHORTLISTED', 'WRITTEN_TEST_OR_ASSESSMENT', 'CBI_INTERVIEW_SCHEDULED', 'REFERENCE_SAFEGUARDING_CHECK', 'SELECTED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'NGO';

-- CreateTable
CREATE TABLE "ngo_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "org_type" "NgoOrgType" NOT NULL DEFAULT 'INGO',
    "post_name" TEXT NOT NULL,
    "contract_type" "NgoContractType" NOT NULL DEFAULT 'FIXED_TERM_PROJECT',
    "contract_duration" TEXT,
    "renewable_on_funding" BOOLEAN NOT NULL DEFAULT true,
    "project_name" TEXT,
    "donor_name" TEXT,
    "duty_station" TEXT,
    "travel_percentage" TEXT,
    "motorcycle_license_required" BOOLEAN NOT NULL DEFAULT false,
    "thematic_area" TEXT,
    "experience_years" TEXT,
    "language_and_dialect" TEXT,
    "digital_tools" TEXT,
    "salary_or_band" TEXT,
    "benefits_summary" TEXT,
    "nationality_rule" TEXT,
    "is_rolling_basis" BOOLEAN NOT NULL DEFAULT false,
    "application_format" TEXT,
    "safeguarding_pseah_required" BOOLEAN NOT NULL DEFAULT true,
    "diversity_note" TEXT,
    "age_limit" TEXT,
    "portal_or_email" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "NgoJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ngo_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedNgoJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedNgoJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "ngo_job_applications_user_id_status_idx" ON "ngo_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "ngo_job_applications_user_id_closing_date_idx" ON "ngo_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedNgoJobs_B_index" ON "_SharedNgoJobs"("B");

-- AddForeignKey
ALTER TABLE "ngo_job_applications" ADD CONSTRAINT "ngo_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedNgoJobs" ADD CONSTRAINT "_SharedNgoJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "ngo_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedNgoJobs" ADD CONSTRAINT "_SharedNgoJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
