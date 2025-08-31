-- AlterTable
ALTER TABLE `super` ADD COLUMN `last_otp_request_at` DATETIME(3) NULL,
    ADD COLUMN `otp_request_count` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `password_reset_expires` DATETIME(3) NULL,
    ADD COLUMN `password_reset_otp` VARCHAR(191) NULL;
