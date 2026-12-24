ALTER TABLE `class_members` ADD CONSTRAINT `uq_class_members_class_user` UNIQUE(`class_id`,`user_id`);--> statement-breakpoint
ALTER TABLE `project_versions` ADD CONSTRAINT `uq_versions_project_number` UNIQUE(`project_id`,`version_number`);--> statement-breakpoint
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_actor_user_id_users_id_fk` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_members` ADD CONSTRAINT `class_members_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_members` ADD CONSTRAINT `class_members_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_owner_user_id_users_id_fk` FOREIGN KEY (`owner_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `feature_flags` ADD CONSTRAINT `feature_flags_updated_by_user_id_users_id_fk` FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_subscription_id_subscriptions_id_fk` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_credit_for_invoice_id_invoices_id_fk` FOREIGN KEY (`credit_for_invoice_id`) REFERENCES `invoices`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `project_versions` ADD CONSTRAINT `project_versions_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `project_versions` ADD CONSTRAINT `project_versions_author_user_id_users_id_fk` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_owner_user_id_users_id_fk` FOREIGN KEY (`owner_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD CONSTRAINT `promo_codes_plan_id_plans_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD CONSTRAINT `promo_codes_created_by_user_id_users_id_fk` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_plan_id_plans_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `super_admins` ADD CONSTRAINT `super_admins_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `super_admins` ADD CONSTRAINT `super_admins_designated_by_user_id_users_id_fk` FOREIGN KEY (`designated_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_audit_actor_created` ON `audit_log` (`actor_user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_audit_target` ON `audit_log` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `idx_class_members_user` ON `class_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_classes_owner` ON `classes` (`owner_user_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_user_status` ON `invoices` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_invoices_subscription` ON `invoices` (`subscription_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_credit_for` ON `invoices` (`credit_for_invoice_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_next_retry` ON `invoices` (`next_retry_at`);--> statement-breakpoint
CREATE INDEX `idx_versions_project` ON `project_versions` (`project_id`);--> statement-breakpoint
CREATE INDEX `idx_versions_author` ON `project_versions` (`author_user_id`);--> statement-breakpoint
CREATE INDEX `idx_projects_owner` ON `projects` (`owner_user_id`);--> statement-breakpoint
CREATE INDEX `idx_projects_class` ON `projects` (`class_id`);--> statement-breakpoint
CREATE INDEX `idx_promo_plan` ON `promo_codes` (`plan_id`);--> statement-breakpoint
CREATE INDEX `idx_promo_created_by` ON `promo_codes` (`created_by_user_id`);--> statement-breakpoint
CREATE INDEX `idx_subscriptions_user_status` ON `subscriptions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_subscriptions_plan` ON `subscriptions` (`plan_id`);