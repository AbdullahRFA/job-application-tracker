-- CreateEnum
CREATE TYPE "ShareScope" AS ENUM ('ALL', 'SELECTED');

-- CreateEnum
CREATE TYPE "SharePermission" AS ENUM ('VIEW', 'EDIT');

-- CreateTable
CREATE TABLE "share_links" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "title" TEXT,
    "scope" "ShareScope" NOT NULL DEFAULT 'ALL',
    "permission" "SharePermission" NOT NULL DEFAULT 'VIEW',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "share_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "share_connections" (
    "id" TEXT NOT NULL,
    "share_link_id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_accessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "share_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_SharedApplications" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SharedApplications_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "share_links_token_key" ON "share_links"("token");

-- CreateIndex
CREATE INDEX "share_links_owner_id_idx" ON "share_links"("owner_id");

-- CreateIndex
CREATE INDEX "share_connections_viewer_id_last_accessed_at_idx" ON "share_connections"("viewer_id", "last_accessed_at");

-- CreateIndex
CREATE UNIQUE INDEX "share_connections_share_link_id_viewer_id_key" ON "share_connections"("share_link_id", "viewer_id");

-- CreateIndex
CREATE INDEX "_SharedApplications_B_index" ON "_SharedApplications"("B");

-- AddForeignKey
ALTER TABLE "share_links" ADD CONSTRAINT "share_links_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_connections" ADD CONSTRAINT "share_connections_share_link_id_fkey" FOREIGN KEY ("share_link_id") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_connections" ADD CONSTRAINT "share_connections_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_connections" ADD CONSTRAINT "share_connections_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedApplications" ADD CONSTRAINT "_SharedApplications_A_fkey" FOREIGN KEY ("A") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_SharedApplications" ADD CONSTRAINT "_SharedApplications_B_fkey" FOREIGN KEY ("B") REFERENCES "share_links"("id") ON DELETE CASCADE ON UPDATE CASCADE;
