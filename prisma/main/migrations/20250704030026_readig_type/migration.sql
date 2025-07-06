/*
  Warnings:

  - The values [WHITHE] on the enum `Bottle_color` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `Bottle` MODIFY `color` ENUM('BLACK', 'WHITE') NOT NULL;
