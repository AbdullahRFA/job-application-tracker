-- CreateEnum
CREATE TYPE "DefenseForceBranch" AS ENUM ('ARMY', 'NAVY', 'AIR_FORCE', 'BGB', 'COAST_GUARD', 'ANSAR_VDP', 'POLICE', 'FIRE_SERVICE');

-- CreateEnum
CREATE TYPE "DefenseEntryLevel" AS ENUM ('COMMISSIONED_OFFICER', 'SPECIAL_COMMISSION_DSSC', 'SI_SERGEANT', 'SOLDIER_SAINIK_CONSTABLE');

-- CreateEnum
CREATE TYPE "DefenseJobStatus" AS ENUM ('NOT_APPLIED_YET', 'APPLIED_FEE_PAID', 'PRELIMINARY_MEDICAL_OR_PET', 'WRITTEN_EXAM', 'ISSB_OR_PSYCH_TEST', 'FINAL_MEDICAL_AND_VERIFICATION', 'SELECTED', 'REJECTED');

-- AlterEnum
ALTER TYPE "ShareCategory" ADD VALUE 'DEFENSE';

-- CreateTable
CREATE TABLE "defense_job_applications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "force_name" TEXT NOT NULL,
    "force_branch" "DefenseForceBranch" NOT NULL DEFAULT 'ARMY',
    "post_or_course_name" TEXT NOT NULL,
    "entry_level" "DefenseEntryLevel" NOT NULL DEFAULT 'COMMISSIONED_OFFICER',
    "height_req" TEXT,
    "chest_req" TEXT,
    "weight_bmi_rule" TEXT,
    "eyesight_and_medical" TEXT,
    "age_bracket" TEXT,
    "age_cutoff_date" TIMESTAMP(3),
    "marital_status_rule" TEXT,
    "citizenship_rule" TEXT,
    "education_gpa_req" TEXT,
    "driving_license_required" BOOLEAN NOT NULL DEFAULT false,
    "permanent_district" TEXT,
    "reporting_date_time" TIMESTAMP(3),
    "reporting_venue" TEXT,
    "selection_stages" TEXT,
    "fee_amount" TEXT,
    "payment_method" TEXT,
    "required_documents" TEXT,
    "portal_url" TEXT,
    "circular_url" TEXT,
    "closing_date" TIMESTAMP(3) NOT NULL,
    "status" "DefenseJobStatus" NOT NULL DEFAULT 'NOT_APPLIED_YET',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defense_job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedDefenseJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedDefenseJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "defense_job_applications_user_id_status_idx" ON "defense_job_applications"("user_id", "status");

-- CreateIndex
CREATE INDEX "defense_job_applications_user_id_closing_date_idx" ON "defense_job_applications"("user_id", "closing_date");

-- CreateIndex
CREATE INDEX "_SharedDefenseJobs_B_index" ON "_SharedDefenseJobs"("B");

-- AddForeignKey
ALTER TABLE "defense_job_applications" ADD CONSTRAINT "defense_job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedDefenseJobs" ADD CONSTRAINT "_SharedDefenseJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "defense_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedDefenseJobs" ADD CONSTRAINT "_SharedDefenseJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
