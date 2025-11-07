/*
  Warnings:

  - A unique constraint covering the columns `[stripe_customer_id]` on the table `Client` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[stripe_subscription_id]` on the table `Client` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `Client` ADD COLUMN `stripe_customer_id` VARCHAR(191) NULL,
    ADD COLUMN `stripe_subscription_id` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Client_stripe_customer_id_key` ON `Client`(`stripe_customer_id`);

-- CreateIndex
CREATE UNIQUE INDEX `Client_stripe_subscription_id_key` ON `Client`(`stripe_subscription_id`);
