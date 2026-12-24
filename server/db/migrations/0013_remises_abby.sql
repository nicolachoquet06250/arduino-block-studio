ALTER TABLE `invoices` ADD `gross_cents` int;--> statement-breakpoint
ALTER TABLE `invoices` ADD `discount_label` varchar(50);--> statement-breakpoint
ALTER TABLE `invoices` ADD `invoice_label` varchar(190);--> statement-breakpoint
ALTER TABLE `invoices` ADD `abby_draft_id` varchar(64);--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_abby_draft_id_unique` UNIQUE(`abby_draft_id`);