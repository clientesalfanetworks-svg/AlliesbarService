/*
  Warnings:

  - You are about to drop the column `id_type_user` on the `User` table. All the data in the column will be lost.
  - Added the required column `id_user` to the `TypeUser` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `User` DROP FOREIGN KEY `User_id_type_user_fkey`;

-- DropIndex
DROP INDEX `User_id_type_user_fkey` ON `User`;

-- AlterTable
ALTER TABLE `TypeUser` ADD COLUMN `id_user` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `User` DROP COLUMN `id_type_user`;

-- CreateTable
CREATE TABLE `Super` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `code_country` VARCHAR(191) NOT NULL,
    `whatsapp_personal` VARCHAR(191) NOT NULL,
    `email_personal` VARCHAR(191) NOT NULL,
    `byometric_key` VARCHAR(191) NOT NULL,
    `whatsapp_attention_client` VARCHAR(191) NOT NULL,
    `email_contact` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Super_username_key`(`username`),
    UNIQUE INDEX `Super_whatsapp_personal_key`(`whatsapp_personal`),
    UNIQUE INDEX `Super_email_personal_key`(`email_personal`),
    UNIQUE INDEX `Super_byometric_key_key`(`byometric_key`),
    UNIQUE INDEX `Super_whatsapp_attention_client_key`(`whatsapp_attention_client`),
    UNIQUE INDEX `Super_email_contact_key`(`email_contact`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Bottle` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `type` ENUM('DARK_BEER', 'RED_WINE', 'TAMARIND_VODKA') NOT NULL,
    `category` ENUM('WHISKEY', 'TEQUILA', 'VODKA') NOT NULL,
    `brand` VARCHAR(191) NOT NULL,
    `color` ENUM('BLACK', 'WHITHE') NOT NULL,
    `milliliters` DOUBLE NOT NULL,
    `height` INTEGER NOT NULL,
    `countryOfOrigin` VARCHAR(191) NOT NULL,
    `manufacture` VARCHAR(191) NOT NULL,
    `barcode` VARCHAR(191) NOT NULL,
    `QRCode` VARCHAR(191) NOT NULL,
    `productionDate` DATETIME(3) NOT NULL,
    `photo` VARCHAR(191) NOT NULL,
    `cost` INTEGER NOT NULL,
    `container` VARCHAR(191) NOT NULL,
    `retailPrice` INTEGER NOT NULL,
    `id_user` INTEGER NOT NULL,

    UNIQUE INDEX `Bottle_barcode_key`(`barcode`),
    UNIQUE INDEX `Bottle_QRCode_key`(`QRCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BottleLabel` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `client` VARCHAR(191) NOT NULL,
    `QR` VARCHAR(191) NOT NULL,
    `id_bottle` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Inventory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_bottle` INTEGER NOT NULL,
    `lastUseML` DOUBLE NOT NULL,
    `remainingML` DOUBLE NOT NULL,
    `status` ENUM('NEW', 'IN_USE', 'BROKEN', 'COURTESY', 'FINISHED') NOT NULL,
    `id_user` INTEGER NOT NULL,
    `sale_price` INTEGER NOT NULL,
    `discharge_date` DATE NOT NULL,
    `discharge_time` VARCHAR(191) NOT NULL,
    `QRCode` VARCHAR(191) NOT NULL,
    `reading_type` VARCHAR(191) NOT NULL,
    `barcode` VARCHAR(191) NOT NULL,
    `photo` VARCHAR(191) NOT NULL,
    `cost` DOUBLE NOT NULL,
    `current_cost` DOUBLE NOT NULL,
    `id_station` INTEGER NOT NULL,

    UNIQUE INDEX `Inventory_QRCode_key`(`QRCode`),
    UNIQUE INDEX `Inventory_barcode_key`(`barcode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryLabel` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `client` VARCHAR(191) NOT NULL,
    `QR` VARCHAR(191) NOT NULL,
    `id_inventory` INTEGER NOT NULL,
    `id_client` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TypeStation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `type` VARCHAR(191) NOT NULL,
    `id_user` INTEGER NOT NULL,
    `shedule` VARCHAR(191) NOT NULL,
    `days_attention` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Client` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `country_code` VARCHAR(191) NOT NULL,
    `whatsapp` VARCHAR(191) NOT NULL,
    `address` VARCHAR(191) NOT NULL,
    `logo` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `license` VARCHAR(191) NOT NULL,
    `validity_date` DATE NOT NULL,
    `validity_time` VARCHAR(191) NOT NULL,
    `method_payment` VARCHAR(191) NOT NULL,
    `date_payment` DATE NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `url_db` VARCHAR(191) NOT NULL,
    `id_super` INTEGER NOT NULL,

    UNIQUE INDEX `Client_email_key`(`email`),
    UNIQUE INDEX `Client_whatsapp_key`(`whatsapp`),
    UNIQUE INDEX `Client_username_key`(`username`),
    UNIQUE INDEX `Client_license_key`(`license`),
    UNIQUE INDEX `Client_url_db_key`(`url_db`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Event` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `type` VARCHAR(191) NOT NULL,
    `number_people` INTEGER NOT NULL,
    `location` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `time` VARCHAR(191) NOT NULL,
    `status` ENUM('OPEN', 'CLOSED') NOT NULL,
    `id_user` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BottlesStations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bottle_quantity` INTEGER NOT NULL,
    `id_inventory` INTEGER NOT NULL,
    `id_event` INTEGER NOT NULL,
    `date` DATE NOT NULL,
    `id_station` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Low` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATE NOT NULL,
    `time` VARCHAR(191) NOT NULL,
    `id_inventory` INTEGER NOT NULL,
    `id_user` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Customer` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Sale` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_station` INTEGER NOT NULL,
    `id_customer` INTEGER NOT NULL,
    `id_user` INTEGER NOT NULL,
    `total` DOUBLE NOT NULL,
    `payment_method` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `time` VARCHAR(191) NOT NULL,
    `id_configuration` INTEGER NOT NULL,
    `id_inventory` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SaleDetail` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_sale` INTEGER NOT NULL,
    `id_drink` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `cost` DOUBLE NOT NULL,
    `total` DOUBLE NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Drink` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `alcohol_type` VARCHAR(191) NOT NULL,
    `alcohol_milliliters` DOUBLE NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `cost` DOUBLE NOT NULL,
    `photo` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'SUSPENDED') NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Cut` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATE NOT NULL,
    `time` VARCHAR(191) NOT NULL,
    `id_sale` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Configuration` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beverage_tax` VARCHAR(191) NOT NULL,
    `stock` INTEGER NOT NULL,
    `name_label` VARCHAR(191) NOT NULL,
    `message_sale` VARCHAR(191) NOT NULL,
    `id_user` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Count` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_botella` INTEGER NOT NULL,
    `number_bottles` INTEGER NOT NULL,
    `update_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` ENUM('IN_STOCK', 'LOW', 'EMPTY') NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Activity` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `concept` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `id_client` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `message` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` ENUM('UNREAD', 'READ') NOT NULL,
    `id_super` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TypeUser` ADD CONSTRAINT `TypeUser_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Bottle` ADD CONSTRAINT `Bottle_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BottleLabel` ADD CONSTRAINT `BottleLabel_id_bottle_fkey` FOREIGN KEY (`id_bottle`) REFERENCES `Bottle`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Inventory` ADD CONSTRAINT `Inventory_id_bottle_fkey` FOREIGN KEY (`id_bottle`) REFERENCES `Bottle`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Inventory` ADD CONSTRAINT `Inventory_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Inventory` ADD CONSTRAINT `Inventory_id_station_fkey` FOREIGN KEY (`id_station`) REFERENCES `TypeStation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryLabel` ADD CONSTRAINT `InventoryLabel_id_inventory_fkey` FOREIGN KEY (`id_inventory`) REFERENCES `Inventory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryLabel` ADD CONSTRAINT `InventoryLabel_id_client_fkey` FOREIGN KEY (`id_client`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TypeStation` ADD CONSTRAINT `TypeStation_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Client` ADD CONSTRAINT `Client_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Event` ADD CONSTRAINT `Event_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BottlesStations` ADD CONSTRAINT `BottlesStations_id_inventory_fkey` FOREIGN KEY (`id_inventory`) REFERENCES `Inventory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BottlesStations` ADD CONSTRAINT `BottlesStations_id_event_fkey` FOREIGN KEY (`id_event`) REFERENCES `Event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BottlesStations` ADD CONSTRAINT `BottlesStations_id_station_fkey` FOREIGN KEY (`id_station`) REFERENCES `TypeStation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Low` ADD CONSTRAINT `Low_id_inventory_fkey` FOREIGN KEY (`id_inventory`) REFERENCES `Inventory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Low` ADD CONSTRAINT `Low_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_id_station_fkey` FOREIGN KEY (`id_station`) REFERENCES `TypeStation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_id_customer_fkey` FOREIGN KEY (`id_customer`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_id_inventory_fkey` FOREIGN KEY (`id_inventory`) REFERENCES `Inventory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_id_configuration_fkey` FOREIGN KEY (`id_configuration`) REFERENCES `Configuration`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SaleDetail` ADD CONSTRAINT `SaleDetail_id_sale_fkey` FOREIGN KEY (`id_sale`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SaleDetail` ADD CONSTRAINT `SaleDetail_id_drink_fkey` FOREIGN KEY (`id_drink`) REFERENCES `Drink`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Cut` ADD CONSTRAINT `Cut_id_sale_fkey` FOREIGN KEY (`id_sale`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Configuration` ADD CONSTRAINT `Configuration_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Count` ADD CONSTRAINT `Count_id_botella_fkey` FOREIGN KEY (`id_botella`) REFERENCES `Bottle`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Activity` ADD CONSTRAINT `Activity_id_client_fkey` FOREIGN KEY (`id_client`) REFERENCES `Client`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
