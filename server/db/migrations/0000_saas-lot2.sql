CREATE TABLE `audit_log` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`actor_user_id` bigint NOT NULL,
	`actor_role` varchar(24) NOT NULL,
	`action` varchar(96) NOT NULL,
	`target_type` varchar(48),
	`target_id` varchar(64),
	`detail` json,
	`created_at` datetime NOT NULL,
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `class_members` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`class_id` bigint NOT NULL,
	`user_id` bigint NOT NULL,
	`role` varchar(16) NOT NULL DEFAULT 'eleve',
	`status` varchar(16) NOT NULL DEFAULT 'invite',
	`joined_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `class_members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `classes` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`owner_user_id` bigint NOT NULL,
	`name` varchar(120) NOT NULL,
	`join_code` varchar(16) NOT NULL,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	`deleted_at` datetime,
	CONSTRAINT `classes_id` PRIMARY KEY(`id`),
	CONSTRAINT `classes_join_code_unique` UNIQUE(`join_code`)
);
--> statement-breakpoint
CREATE TABLE `feature_flags` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`key` varchar(96) NOT NULL,
	`description` varchar(255) NOT NULL DEFAULT '',
	`enabled_globally` boolean NOT NULL DEFAULT false,
	`enabled_for_plans` varchar(255),
	`updated_by_user_id` bigint,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `feature_flags_id` PRIMARY KEY(`id`),
	CONSTRAINT `feature_flags_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`subscription_id` bigint,
	`stripe_invoice_id` varchar(64),
	`abby_invoice_id` varchar(64),
	`kind` varchar(16) NOT NULL DEFAULT 'facture',
	`credit_for_invoice_id` bigint,
	`status` varchar(24) NOT NULL DEFAULT 'en_attente',
	`amount_cents` int NOT NULL DEFAULT 0,
	`currency` varchar(8) NOT NULL DEFAULT 'EUR',
	`vat_code` varchar(32),
	`pdf_url` varchar(512),
	`issued_at` datetime,
	`paid_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `invoices_stripe_invoice_id_unique` UNIQUE(`stripe_invoice_id`),
	CONSTRAINT `invoices_abby_invoice_id_unique` UNIQUE(`abby_invoice_id`)
);
--> statement-breakpoint
CREATE TABLE `plans` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`code` varchar(32) NOT NULL,
	`name` varchar(80) NOT NULL,
	`price_monthly_cents` int NOT NULL DEFAULT 0,
	`price_yearly_cents` int NOT NULL DEFAULT 0,
	`stripe_product_id` varchar(64),
	`stripe_price_monthly_id` varchar(64),
	`stripe_price_yearly_id` varchar(64),
	`max_cloud_projects` int,
	`max_history_versions` int,
	`sharing_enabled` boolean NOT NULL DEFAULT false,
	`classes_enabled` boolean NOT NULL DEFAULT false,
	`priority_support` boolean NOT NULL DEFAULT false,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `plans_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `project_versions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`project_id` bigint NOT NULL,
	`author_user_id` bigint NOT NULL,
	`version_number` int NOT NULL,
	`blocks` json,
	`label` varchar(160),
	`created_at` datetime NOT NULL,
	CONSTRAINT `project_versions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`owner_user_id` bigint NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` text,
	`visibility` varchar(24) NOT NULL DEFAULT 'prive',
	`class_id` bigint,
	`blocks` json,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	`deleted_at` datetime,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `promo_codes` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`code` varchar(64) NOT NULL,
	`stripe_promotion_code_id` varchar(64),
	`stripe_coupon_id` varchar(64),
	`percent_off` int,
	`amount_off_cents` int,
	`plan_id` bigint,
	`max_redemptions` int,
	`times_redeemed` int NOT NULL DEFAULT 0,
	`expires_at` datetime,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_by_user_id` bigint NOT NULL,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `promo_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `promo_codes_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`plan_id` bigint NOT NULL,
	`stripe_subscription_id` varchar(64),
	`status` varchar(32) NOT NULL DEFAULT 'actif',
	`billing_period` varchar(16) NOT NULL DEFAULT 'mensuel',
	`trial_ends_at` datetime,
	`current_period_start` datetime,
	`current_period_end` datetime,
	`cancel_at` datetime,
	`canceled_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `subscriptions_stripe_subscription_id_unique` UNIQUE(`stripe_subscription_id`)
);
--> statement-breakpoint
CREATE TABLE `super_admins` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`role` varchar(24) NOT NULL,
	`is_owner` boolean NOT NULL DEFAULT false,
	`designated_by_user_id` bigint,
	`designated_at` datetime NOT NULL,
	`revoked_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `super_admins_id` PRIMARY KEY(`id`),
	CONSTRAINT `super_admins_user_id_unique` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`cognito_sub` varchar(64) NOT NULL,
	`email` varchar(255) NOT NULL,
	`display_name` varchar(120) NOT NULL DEFAULT '',
	`billing_name` varchar(190),
	`billing_address` text,
	`billing_vat_number` varchar(64),
	`abby_contact_id` varchar(64),
	`stripe_customer_id` varchar(64),
	`theme_preference` varchar(16) NOT NULL DEFAULT 'systeme',
	`status` varchar(16) NOT NULL DEFAULT 'actif',
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	`deleted_at` datetime,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_cognito_sub_unique` UNIQUE(`cognito_sub`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
