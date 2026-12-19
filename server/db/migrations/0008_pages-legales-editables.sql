CREATE TABLE `legal_page_images` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`filename` varchar(190) NOT NULL,
	`mime_type` varchar(64) NOT NULL,
	`size_bytes` int NOT NULL,
	`alt_text` varchar(300) NOT NULL DEFAULT '',
	`data` mediumblob NOT NULL,
	`uploaded_by_user_id` bigint,
	`created_at` datetime NOT NULL,
	CONSTRAINT `legal_page_images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `legal_pages` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`slug` varchar(48) NOT NULL,
	`title` varchar(160) NOT NULL,
	`subtitle` varchar(300) NOT NULL DEFAULT '',
	`draft_title` varchar(160) NOT NULL,
	`draft_subtitle` varchar(300) NOT NULL DEFAULT '',
	`draft_markdown` mediumtext NOT NULL,
	`published_markdown` mediumtext NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`published_at` datetime,
	`updated_by_user_id` bigint,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `legal_pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `legal_pages_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `legal_page_images` ADD CONSTRAINT `legal_page_images_uploaded_by_user_id_users_id_fk` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `legal_pages` ADD CONSTRAINT `legal_pages_updated_by_user_id_users_id_fk` FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_legal_images_created` ON `legal_page_images` (`created_at`);