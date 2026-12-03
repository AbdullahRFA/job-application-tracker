-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE IF NOT EXISTS 'MEDIA_AVIATION';

-- CreateEnum
CREATE TYPE "MediaAviationSector" AS ENUM ('AVIATION', 'MEDIA_BROADCAST', 'HOSPITALITY_TOURISM');

-- CreateEnum
CREATE TYPE "MediaAviationHiringMode" AS ENUM ('WALK_IN_GROOMING_SCREENING', 'AUDITION_OR_SCREEN_TEST', 'PORTFOLIO_AND_WRITTEN', 'ONLINE_PORTAL');

-- CreateEnum
CREATE TYPE "MediaAviationJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_PORTFOLIO_SENT', 'GROOMING_OR_AUDITION', 'PRACTICAL_OR_WRITTEN_TEST', 'PANEL_VIVA', 'MEDICAL_OR_SECURITY_CLEARANCE', 'OFFER_RECEIVED', 'REJECTED');

-- CreateTable
CREATE TABLE "media_aviation_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "post_name" TEXT NOT NULL,
    "sector" "MediaAviationSector" NOT NULL DEFAULT 'AVIATION',
    "department_or_role_track" TEXT,
    "caab_license_or_medical" TEXT,
    "physical_grooming_rule" TEXT,
    "age_and_marital_rule" TEXT,
    "service_bond_rule" TEXT,
    "portfolio_or_showreel_req" TEXT,
    "beat_or_software_skills" TEXT,
    "shift_roster_rule" TEXT,
    "compensation_breakdown" TEXT,
    "hiring_mode" "MediaAviationHiringMode" NOT NULL DEFAULT 'ONLINE_PORTAL',
    "audition_or_walk_in_date_time" TIMESTAMP(3),
    "audition_or_walk_in_venue" TEXT,
    "work_location" TEXT,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "MediaAviationJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_aviation_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedMediaAviationJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedMediaAviationJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "media_aviation_job_applications_user_id_status_idx" ON "media_aviation_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "media_aviation_job_applications_user_id_closing_date_idx" ON "media_aviation_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedMediaAviationJobs_B_index" ON "_SharedMediaAviationJobs"("B");

-- AddForeignKey
ALTER TABLE "media_aviation_job_applications" ADD CONSTRAINT "media_aviation_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedMediaAviationJobs" ADD CONSTRAINT "_SharedMediaAviationJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "media_aviation_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedMediaAviationJobs" ADD CONSTRAINT "_SharedMediaAviationJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
