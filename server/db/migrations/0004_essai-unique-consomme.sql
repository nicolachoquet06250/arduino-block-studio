ALTER TABLE `users` ADD `trial_consumed_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `trial_plan_code` varchar(32);--> statement-breakpoint
-- Backfill essai unique : tout compte ayant déjà eu un abonnement payant
-- en essai (statut essai ou trial_ends_at renseigné) a consommé son essai.
UPDATE `users` u
JOIN (
  SELECT s.`user_id` AS user_id, MIN(s.`created_at`) AS consumed_at,
    SUBSTRING_INDEX(GROUP_CONCAT(p.`code` ORDER BY s.`created_at` ASC), ',', 1) AS plan_code
  FROM `subscriptions` s
  JOIN `plans` p ON p.`id` = s.`plan_id`
  WHERE p.`code` IN ('maker', 'classe_pro')
    AND s.`billing_period` <> 'interne'
    AND (s.`status` = 'essai' OR s.`trial_ends_at` IS NOT NULL)
  GROUP BY s.`user_id`
) t ON t.user_id = u.`id`
SET u.`trial_consumed_at` = t.consumed_at, u.`trial_plan_code` = t.plan_code
WHERE u.`trial_consumed_at` IS NULL;
