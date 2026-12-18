ALTER TABLE `promo_codes` ADD `assigned_user_id` bigint;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD `cancelled_at` datetime;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD `stripe_active` boolean;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD `stripe_synced_at` datetime;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD `stripe_sync_error` text;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD CONSTRAINT `promo_codes_assigned_user_id_users_id_fk` FOREIGN KEY (`assigned_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_promo_assigned` ON `promo_codes` (`assigned_user_id`);