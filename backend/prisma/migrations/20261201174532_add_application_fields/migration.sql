-- AlterEnum
ALTER TYPE "ApplicationStatus" ADD VALUE 'NOT_APPLIED_YET';

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "approx_joining_date" TIMESTAMP(3),
ADD COLUMN     "job_description" TEXT;
