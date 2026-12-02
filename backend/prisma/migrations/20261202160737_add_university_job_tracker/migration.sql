-- CreateEnum
CREATE TYPE "UniversitySector" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "UniversityPostType" AS ENUM ('PERMANENT', 'CONTRACTUAL', 'AD_HOC', 'TEMPORARY', 'LEAVE_VACANCY');

-- CreateEnum
CREATE TYPE "UniversitySubmissionMode" AS ENUM ('ONLINE_ONLY', 'HARDCOPY_ONLY', 'ONLINE_AND_HARDCOPY', 'EMAIL');

-- CreateEnum
CREATE TYPE "UniversityJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_HARDCOPY_PENDING', 'APPLIED_SUBMITTED', 'SHORTLISTED', 'DEMO_CLASS_OR_VIVA', 'SELECTED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'UNIVERSITY';

-- CreateTable
CREATE TABLE "university_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "university_name" TEXT NOT NULL,
    "sector" "UniversitySector" NOT NULL DEFAULT 'PUBLIC',
    "post_name" TEXT NOT NULL,
    "department" TEXT,
    "faculty" TEXT,
    "campus_location" TEXT,
    "post_type" "UniversityPostType" NOT NULL DEFAULT 'PERMANENT',
    "pay_scale_or_salary" TEXT,
    "degree_subject_alignment" TEXT,
    "min_cgpa_rules" TEXT,
    "third_division_ban" BOOLEAN NOT NULL DEFAULT true,
    "publications_req" TEXT,
    "experience_req" TEXT,
    "submission_mode" "UniversitySubmissionMode" NOT NULL DEFAULT 'ONLINE_AND_HARDCOPY',
    "hardcopy_sets" INTEGER,
    "prescribed_form_required" BOOLEAN NOT NULL DEFAULT false,
    "prescribed_form_url" TEXT,
    "enclosures_checklist" TEXT,
    "noc_required" BOOLEAN NOT NULL DEFAULT false,
    "portal_or_email" TEXT,
    "circular_url" TEXT,
    "memo_or_ref_number" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "hardcopy_deadline" TIMESTAMP(3),
    "fee_amount" TEXT,
    "payment_method" TEXT,
    "status" "UniversityJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "university_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedUniversityJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedUniversityJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "university_job_applications_user_id_status_idx" ON "university_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "university_job_applications_user_id_closing_date_idx" ON "university_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedUniversityJobs_B_index" ON "_SharedUniversityJobs"("B");

-- AddForeignKey
ALTER TABLE "university_job_applications" ADD CONSTRAINT "university_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedUniversityJobs" ADD CONSTRAINT "_SharedUniversityJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedUniversityJobs" ADD CONSTRAINT "_SharedUniversityJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "university_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
