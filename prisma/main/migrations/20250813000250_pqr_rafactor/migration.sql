/*
  Warnings:

  - You are about to drop the column `id_super` on the `PQR` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `PQR` DROP FOREIGN KEY `PQR_id_super_fkey`;

-- DropIndex
DROP INDEX `PQR_id_super_fkey` ON `PQR`;

-- AlterTable
ALTER TABLE `PQR` DROP COLUMN `id_super`;
