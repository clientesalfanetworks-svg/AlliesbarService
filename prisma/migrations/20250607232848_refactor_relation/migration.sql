/*
  Warnings:

  - You are about to drop the column `id_user` on the `TypeUser` table. All the data in the column will be lost.
  - Added the required column `id_type_user` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `TypeUser` DROP FOREIGN KEY `TypeUser_id_user_fkey`;

-- DropIndex
DROP INDEX `TypeUser_id_user_fkey` ON `TypeUser`;

-- AlterTable
ALTER TABLE `TypeUser` DROP COLUMN `id_user`;

-- AlterTable
ALTER TABLE `User` ADD COLUMN `id_type_user` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_id_type_user_fkey` FOREIGN KEY (`id_type_user`) REFERENCES `TypeUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
