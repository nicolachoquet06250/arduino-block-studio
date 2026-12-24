ALTER TABLE `users` ADD `suspension_reason` varchar(500);--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_until` datetime;