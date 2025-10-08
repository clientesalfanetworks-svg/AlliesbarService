/*
  Warnings:

  - You are about to alter the column `cost` on the `Bottle` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Double`.
  - You are about to alter the column `retailPrice` on the `Bottle` table. The data in that column could be lost. The data in that column will be cast from `Decimal(65,30)` to `Double`.

*/
-- AlterTable
ALTER TABLE `Bottle` MODIFY `cost` DOUBLE NULL,
    MODIFY `retailPrice` DOUBLE NULL;
