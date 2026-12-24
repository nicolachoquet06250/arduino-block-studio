CREATE TABLE `legal_acceptances` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`slug` varchar(48) NOT NULL DEFAULT 'cgv',
	`legal_version` int NOT NULL,
	`plan_code` varchar(32),
	`billing_period` varchar(16),
	`checkout_session_id` varchar(128),
	`accepted_at` datetime NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `legal_acceptances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `legal_page_versions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`slug` varchar(48) NOT NULL,
	`version` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`subtitle` varchar(300) NOT NULL DEFAULT '',
	`markdown` mediumtext NOT NULL,
	`published_at` datetime NOT NULL,
	`published_by_user_id` bigint,
	`created_at` datetime NOT NULL,
	CONSTRAINT `legal_page_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_legal_versions_slug_version` UNIQUE(`slug`,`version`)
);
--> statement-breakpoint
ALTER TABLE `legal_acceptances` ADD CONSTRAINT `legal_acceptances_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `legal_page_versions` ADD CONSTRAINT `legal_page_versions_published_by_user_id_users_id_fk` FOREIGN KEY (`published_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_legal_acceptances_user` ON `legal_acceptances` (`user_id`,`accepted_at`);--> statement-breakpoint
CREATE INDEX `idx_legal_acceptances_version` ON `legal_acceptances` (`slug`,`legal_version`);--> statement-breakpoint
CREATE INDEX `idx_legal_versions_slug` ON `legal_page_versions` (`slug`,`version`);