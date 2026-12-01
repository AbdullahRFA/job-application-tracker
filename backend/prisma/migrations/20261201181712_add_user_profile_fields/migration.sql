-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatar_url" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "experience_summary" TEXT,
ADD COLUMN     "github_url" TEXT,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "linkedin_url" TEXT,
ADD COLUMN     "location_lat" DOUBLE PRECISION,
ADD COLUMN     "location_lng" DOUBLE PRECISION,
ADD COLUMN     "location_name" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "portfolio_url" TEXT,
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[];
