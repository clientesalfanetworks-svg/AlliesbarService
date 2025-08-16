/*
  Warnings:

  - You are about to drop the column `email` on the `PQR` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `PQR` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `PQR` table. All the data in the column will be lost.
  - Added the required column `id_client` to the `PQR` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `PQR` DROP COLUMN `email`,
    DROP COLUMN `name`,
    DROP COLUMN `phone`,
    ADD COLUMN `id_client` INTEGER NOT NULL,
    ADD COLUMN `id_user_client` INTEGER NULL,
    MODIFY `message` VARCHAR(191) NULL;

-- AddForeignKey
ALTER TABLE `PQR` ADD CONSTRAINT `PQR_id_client_fkey` FOREIGN KEY (`id_client`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
