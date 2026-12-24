CREATE TABLE `class_session_participants` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`session_id` bigint NOT NULL,
	`class_id` bigint NOT NULL,
	`user_id` bigint NOT NULL,
	`joined_at` datetime NOT NULL,
	`left_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `class_session_participants_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_class_session_participants_session_user` UNIQUE(`session_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `class_sessions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`class_id` bigint NOT NULL,
	`created_by_user_id` bigint NOT NULL,
	`code_hash` varchar(64) NOT NULL,
	`code_last4` varchar(4) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'active',
	`expires_at` datetime NOT NULL,
	`activated_at` datetime,
	`deactivated_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `class_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `class_sessions_code_hash_unique` UNIQUE(`code_hash`)
);
--> statement-breakpoint
ALTER TABLE `classes` MODIFY COLUMN `join_code` varchar(32) NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `class_session_id` bigint;--> statement-breakpoint
ALTER TABLE `class_session_participants` ADD CONSTRAINT `class_session_participants_session_id_class_sessions_id_fk` FOREIGN KEY (`session_id`) REFERENCES `class_sessions`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_session_participants` ADD CONSTRAINT `class_session_participants_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_session_participants` ADD CONSTRAINT `class_session_participants_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_sessions` ADD CONSTRAINT `class_sessions_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_sessions` ADD CONSTRAINT `class_sessions_created_by_user_id_users_id_fk` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_class_session_participants_user_left` ON `class_session_participants` (`user_id`,`left_at`);--> statement-breakpoint
CREATE INDEX `idx_class_session_participants_class` ON `class_session_participants` (`class_id`);--> statement-breakpoint
CREATE INDEX `idx_class_sessions_class_status` ON `class_sessions` (`class_id`,`status`);--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_class_session_id_class_sessions_id_fk` FOREIGN KEY (`class_session_id`) REFERENCES `class_sessions`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_projects_class_session` ON `projects` (`class_session_id`);