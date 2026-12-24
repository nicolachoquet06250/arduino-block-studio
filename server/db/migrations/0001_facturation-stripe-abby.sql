ALTER TABLE `invoices` ADD `stripe_charge_id` varchar(64);--> statement-breakpoint
ALTER TABLE `invoices` ADD `stripe_refund_id` varchar(64);--> statement-breakpoint
ALTER TABLE `invoices` ADD `abby_attempts` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `invoices` ADD `abby_last_error` text;--> statement-breakpoint
ALTER TABLE `invoices` ADD `next_retry_at` datetime;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_stripe_refund_id_unique` UNIQUE(`stripe_refund_id`);