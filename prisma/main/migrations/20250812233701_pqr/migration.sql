-- CreateTable
CREATE TABLE `PQR` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `upc` VARCHAR(191) NOT NULL,
    `bottle_name` VARCHAR(191) NOT NULL,
    `bottle_brand` VARCHAR(191) NOT NULL,
    `bottle_type` VARCHAR(191) NOT NULL,
    `bottle_category` VARCHAR(191) NOT NULL,
    `bottle_volume_ml` DOUBLE NOT NULL,
    `bottle_height_cm` INTEGER NULL,
    `bottle_color` VARCHAR(191) NOT NULL,
    `bottle_country` VARCHAR(191) NOT NULL,
    `bottle_manufacture` VARCHAR(191) NOT NULL,
    `bottle_retail_price` DOUBLE NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `response` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `id_super` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PQR` ADD CONSTRAINT `PQR_id_super_fkey` FOREIGN KEY (`id_super`) REFERENCES `Super`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
