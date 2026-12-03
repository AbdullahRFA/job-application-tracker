-- CreateEnum
CREATE TYPE "HealthcareSectorTrack" AS ENUM ('PHARMA_SALES_MPO', 'PHARMA_PLANT_QA_QC', 'PHARMA_CORPORATE_PMD', 'HOSPITAL_DOCTOR', 'HOSPITAL_NURSE_MIDWIFE', 'DIAGNOSTIC_LAB_TECH');

-- CreateEnum
CREATE TYPE "HealthcareLicenseBody" AS ENUM ('NONE', 'BMDC', 'BNMC', 'PCB_GRADE_A', 'STATE_MEDICAL_FACULTY');

-- CreateEnum
CREATE TYPE "HealthcareHiringMode" AS ENUM ('WALK_IN_INTERVIEW', 'ONLINE_PORTAL', 'CV_DROP_OR_EMAIL', 'HARDCOPY_POSTAL');

-- CreateEnum
CREATE TYPE "HealthcareJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_CV_SUBMITTED', 'WALK_IN_ATTENDED', 'WRITTEN_TEST', 'CLINICAL_OR_PANEL_VIVA', 'TRAINING_OR_PROBATION', 'OFFER_RECEIVED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'HEALTHCARE';

-- CreateTable
CREATE TABLE "healthcare_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "post_name" TEXT NOT NULL,
    "sector_track" "HealthcareSectorTrack" NOT NULL DEFAULT 'PHARMA_PLANT_QA_QC',
    "license_body" "HealthcareLicenseBody" NOT NULL DEFAULT 'NONE',
    "license_reg_type" TEXT,
    "degree_subject_req" TEXT,
    "postgrad_qualification" TEXT,
    "cgpa_or_age_rule" TEXT,
    "gmp_audit_compliance" TEXT,
    "posting_location_type" TEXT,
    "work_location" TEXT,
    "transport_provided" BOOLEAN NOT NULL DEFAULT false,
    "shift_roster_rule" TEXT,
    "motorcycle_license_req" BOOLEAN NOT NULL DEFAULT false,
    "hiring_mode" "HealthcareHiringMode" NOT NULL DEFAULT 'ONLINE_PORTAL',
    "walk_in_date_time" TIMESTAMP(3),
    "walk_in_venue" TEXT,
    "training_duration_rule" TEXT,
    "salary_package" TEXT,
    "required_documents" TEXT,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "HealthcareJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "healthcare_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedHealthcareJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedHealthcareJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "healthcare_job_applications_user_id_status_idx" ON "healthcare_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "healthcare_job_applications_user_id_closing_date_idx" ON "healthcare_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedHealthcareJobs_B_index" ON "_SharedHealthcareJobs"("B");

-- AddForeignKey
ALTER TABLE "healthcare_job_applications" ADD CONSTRAINT "healthcare_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedHealthcareJobs" ADD CONSTRAINT "_SharedHealthcareJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "healthcare_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedHealthcareJobs" ADD CONSTRAINT "_SharedHealthcareJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
