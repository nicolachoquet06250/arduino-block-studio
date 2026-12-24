ALTER TABLE `users` ADD `billing_address_line2` varchar(190);--> statement-breakpoint
ALTER TABLE `users` ADD `billing_postal_code` varchar(20);--> statement-breakpoint
ALTER TABLE `users` ADD `billing_city` varchar(100);--> statement-breakpoint
ALTER TABLE `users` ADD `billing_state` varchar(100);--> statement-breakpoint
ALTER TABLE `users` ADD `billing_country` varchar(2);--> statement-breakpoint
ALTER TABLE `users` ADD `stripe_address_fields` varchar(100);