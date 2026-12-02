-- AlterTable
ALTER TABLE "share_connections" ADD COLUMN     "visit_count" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "share_links" ADD COLUMN     "visit_count" INTEGER NOT NULL DEFAULT 0;
