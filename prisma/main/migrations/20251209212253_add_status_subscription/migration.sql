-- AlterTable
ALTER TABLE `Client` ADD COLUMN `status_subscription` ENUM('CANCELLED', 'PAID') NULL DEFAULT 'PAID';
