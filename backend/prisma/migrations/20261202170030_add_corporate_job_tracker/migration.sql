-- CreateEnum
CREATE TYPE "CorporateCompanyType" AS ENUM ('MNC', 'LOCAL_CONGLOMERATE', 'FMCG', 'THIRD_PARTY_AGENCY');

-- CreateEnum
CREATE TYPE "CorporateRoleTrack" AS ENUM ('MANAGEMENT_TRAINEE', 'TERRITORY_SALES_TSO', 'FUNCTIONAL_EXECUTIVE', 'FACTORY_SUPPLY_CHAIN', 'THIRD_PARTY_PAYROLL');

-- CreateEnum
CREATE TYPE "CorporateJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_ATS_SUBMITTED', 'APTITUDE_OR_GAMIFIED_TEST', 'VIDEO_INTERVIEW', 'ASSESSMENT_CENTER_CASE', 'PANEL_INTERVIEW', 'OFFER_RECEIVED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'CORPORATE';

-- CreateTable
CREATE TABLE "corporate_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "company_type" "CorporateCompanyType" NOT NULL DEFAULT 'MNC',
    "post_name" TEXT NOT NULL,
    "role_track" "CorporateRoleTrack" NOT NULL DEFAULT 'FUNCTIONAL_EXECUTIVE',
    "direct_employer" TEXT,
    "is_third_party_payroll" BOOLEAN NOT NULL DEFAULT false,
    "business_unit_sbu" TEXT,
    "work_location" TEXT,
    "workweek_schedule" TEXT,
    "degree_and_cgpa_req" TEXT,
    "technical_tools" TEXT,
    "age_and_exp_window" TEXT,
    "salary_package" TEXT,
    "benefits_summary" TEXT,
    "sales_kpis_and_probation" TEXT,
    "service_bond_or_notice" TEXT,
    "ats_portal_type" TEXT,
    "assessment_stages" TEXT,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "CorporateJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "corporate_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedCorporateJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedCorporateJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "corporate_job_applications_user_id_status_idx" ON "corporate_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "corporate_job_applications_user_id_closing_date_idx" ON "corporate_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedCorporateJobs_B_index" ON "_SharedCorporateJobs"("B");

-- AddForeignKey
ALTER TABLE "corporate_job_applications" ADD CONSTRAINT "corporate_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedCorporateJobs" ADD CONSTRAINT "_SharedCorporateJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "corporate_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedCorporateJobs" ADD CONSTRAINT "_SharedCorporateJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
