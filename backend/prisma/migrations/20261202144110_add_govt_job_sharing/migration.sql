-- CreateEnum
CREATE TYPE "ShareCategory" AS ENUM ('TECH', 'GOVT');

-- AlterTable
ALTER TABLE "share_links" ADD COLUMN     "category" "ShareCategory" NOT NULL DEFAULT 'TECH';

-- CreateTable
CREATE TABLE "_SharedGovtJobs" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedGovtJobs_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_SharedGovtJobs_B_index" ON "_SharedGovtJobs"("B");

-- AddForeignKey
ALTER TABLE "_SharedGovtJobs" ADD CONSTRAINT "_SharedGovtJobs_A_fkey" FOREIGN KEY ("A") REFERENCES "govt_job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedGovtJobs" ADD CONSTRAINT "_SharedGovtJobs_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
