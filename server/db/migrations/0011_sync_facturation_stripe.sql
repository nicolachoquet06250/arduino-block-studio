ALTER TABLE `users` ADD `stripe_customer_draft` text;--> statement-breakpoint
ALTER TABLE `users` ADD `stripe_billing_revision` varchar(36);--> statement-breakpoint
ALTER TABLE `users` ADD `stripe_tax_ids` json;--> statement-breakpoint
ALTER TABLE `users` ADD `stripe_address_managed` boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `users` SET `stripe_billing_revision` = UUID(), `stripe_address_managed` = COALESCE(TRIM(`billing_address`), '') NOT IN ('', 'null')
WHERE `billing_name` IS NOT NULL OR `billing_address` IS NOT NULL OR `billing_vat_number` IS NOT NULL;
