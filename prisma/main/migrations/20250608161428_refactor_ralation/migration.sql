/*
  Warnings:

  - Added the required column `id_super` to the `Bottle` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Bottle` ADD COLUMN `id_super` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `Bottle` ADD CONSTRAINT `Bottle_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
