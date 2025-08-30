/*
  Warnings:

  - You are about to drop the column `status` on the `Client` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Client` DROP COLUMN `status`,
    ADD COLUMN `statusClient` ENUM('ACTIVE', 'INACTIVE') NULL DEFAULT 'ACTIVE';
