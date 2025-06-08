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
    `cretedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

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
    `cretedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Bottle_barcode_key`(`barcode`),
    UNIQUE INDEX `Bottle_QRCode_key`(`QRCode`),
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
    `url_db` VARCHAR(191) NULL,
    `db_name` VARCHAR(191) NULL,
    `db_user` VARCHAR(191) NULL,
    `db_status` ENUM('ACTIVE', 'SUSPENDED', 'ARCHIVED', 'PENDING') NULL DEFAULT 'ACTIVE',
    `last_bottle_sync` DATETIME(3) NULL,
    `id_super` INTEGER NOT NULL,
    `cretedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Client_email_key`(`email`),
    UNIQUE INDEX `Client_whatsapp_key`(`whatsapp`),
    UNIQUE INDEX `Client_username_key`(`username`),
    UNIQUE INDEX `Client_license_key`(`license`),
    UNIQUE INDEX `Client_url_db_key`(`url_db`),
    UNIQUE INDEX `Client_db_name_key`(`db_name`),
    UNIQUE INDEX `Client_db_user_key`(`db_user`),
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
ALTER TABLE `Client` ADD CONSTRAINT `Client_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
