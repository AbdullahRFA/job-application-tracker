-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE IF NOT EXISTS 'AUTONOMOUS';

-- CreateEnum
CREATE TYPE "AutonomousBodyType" AS ENUM ('POWER_UTILITY', 'OIL_GAS_MINERAL', 'WATER_TELECOM_AVIATION', 'REGULATORY_INVESTMENT_RESEARCH');

-- CreateEnum
CREATE TYPE "AutonomousAppointmentType" AS ENUM ('PERMANENT_REVENUE', 'CONTRACTUAL_RENEWABLE', 'PROJECT_ADHOC');

-- CreateEnum
CREATE TYPE "AutonomousExamAuthority" AS ENUM ('BUET', 'IBA_DU', 'MIST', 'OWN_BOARD', 'TELETALK_OR_OTHER');

-- CreateEnum
CREATE TYPE "AutonomousJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_FEE_PAID', 'PRELIMINARY_MCQ', 'WRITTEN_TECH_EXAM', 'VIVA_AND_NOC_CHECK', 'FINAL_MERIT_LIST', 'OFFER_JOINED', 'REJECTED');

-- CreateTable
CREATE TABLE "autonomous_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "post_name" TEXT NOT NULL,
    "body_type" "AutonomousBodyType" NOT NULL DEFAULT 'POWER_UTILITY',
    "appointment_type" "AutonomousAppointmentType" NOT NULL DEFAULT 'CONTRACTUAL_RENEWABLE',
    "contract_duration_rule" TEXT,
    "pay_scale_type" TEXT,
    "min_cgpa_rule" TEXT,
    "degree_accreditation_rule" TEXT,
    "exam_authority" "AutonomousExamAuthority" NOT NULL DEFAULT 'BUET',
    "exam_pattern" TEXT,
    "application_fee" TEXT,
    "age_limit_rule" TEXT,
    "district_quota_rule" TEXT,
    "noc_required" BOOLEAN NOT NULL DEFAULT true,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "AutonomousJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "autonomous_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedAutonomousJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedAutonomousJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "autonomous_job_applications_user_id_status_idx" ON "autonomous_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "autonomous_job_applications_user_id_closing_date_idx" ON "autonomous_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedAutonomousJobs_B_index" ON "_SharedAutonomousJobs"("B");

-- AddForeignKey
ALTER TABLE "autonomous_job_applications" ADD CONSTRAINT "autonomous_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedAutonomousJobs" ADD CONSTRAINT "_SharedAutonomousJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "autonomous_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedAutonomousJobs" ADD CONSTRAINT "_SharedAutonomousJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
