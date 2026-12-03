-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE IF NOT EXISTS 'RMG';

-- CreateEnum
CREATE TYPE "RmgEmployerType" AS ENUM ('COMPOSITE_FACTORY', 'BUYING_HOUSE_LIAISON', 'TEXTILE_MILL', 'ACCESSORIES_TRIM');

-- CreateEnum
CREATE TYPE "RmgProductCategory" AS ENUM ('KNITWEAR', 'WOVEN', 'SWEATER_FLAT_KNIT', 'TEXTILE_DYEING_FINISHING', 'MULTI_CATEGORY');

-- CreateEnum
CREATE TYPE "RmgDepartment" AS ENUM ('MERCHANDISING', 'IE_AND_PRODUCTION', 'QA_QC_GPQ', 'COMPLIANCE_HR_SUSTAINABILITY', 'COMMERCIAL_LC_SUPPLY_CHAIN', 'TEXTILE_DYEING_KNITTING', 'MANAGEMENT_TRAINEE');

-- CreateEnum
CREATE TYPE "RmgJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED', 'TECHNICAL_OR_APTITUDE_TEST', 'BUYER_OR_TECH_INTERVIEW', 'FACTORY_FLOOR_ASSESSMENT', 'FINAL_HR_NEGOTIATION', 'OFFER_RECEIVED', 'REJECTED');

-- CreateTable
CREATE TABLE "rmg_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "post_name" TEXT NOT NULL,
    "employer_type" "RmgEmployerType" NOT NULL DEFAULT 'COMPOSITE_FACTORY',
    "product_category" "RmgProductCategory" NOT NULL DEFAULT 'KNITWEAR',
    "department" "RmgDepartment" NOT NULL DEFAULT 'MERCHANDISING',
    "buyer_portfolio" TEXT,
    "technical_skills" TEXT,
    "audit_standards" TEXT,
    "degree_alignment" TEXT,
    "age_or_bond_rule" TEXT,
    "industrial_zone" TEXT,
    "workweek_rule" TEXT,
    "transport_or_food_facility" BOOLEAN NOT NULL DEFAULT false,
    "shift_or_peak_hours" TEXT,
    "salary_package" TEXT,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "RmgJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rmg_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedRmgJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedRmgJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "rmg_job_applications_user_id_status_idx" ON "rmg_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "rmg_job_applications_user_id_closing_date_idx" ON "rmg_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedRmgJobs_B_index" ON "_SharedRmgJobs"("B");

-- AddForeignKey
ALTER TABLE "rmg_job_applications" ADD CONSTRAINT "rmg_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedRmgJobs" ADD CONSTRAINT "_SharedRmgJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "rmg_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedRmgJobs" ADD CONSTRAINT "_SharedRmgJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
