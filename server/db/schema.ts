// Schéma Drizzle MySQL — modèle cible ADR-0026 (12 tables).
// Aucun identifiant en dur : la connexion vient de DATABASE_URL.
import { bigint, boolean, datetime, int, json, mysqlTable, text, varchar } from 'drizzle-orm/mysql-core'

const id = () => bigint('id', { mode: 'number' }).autoincrement().primaryKey()
const createdAt = () => datetime('created_at').notNull().$defaultFn(() => new Date())
const updatedAt = () => datetime('updated_at').notNull().$defaultFn(() => new Date()).$onUpdateFn(() => new Date())

export const users = mysqlTable('users', {
  id: id(),
  cognitoSub: varchar('cognito_sub', { length: 64 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  displayName: varchar('display_name', { length: 120 }).notNull().default(''),
  billingName: varchar('billing_name', { length: 190 }),
  billingAddress: text('billing_address'),
  billingVatNumber: varchar('billing_vat_number', { length: 64 }),
  abbyContactId: varchar('abby_contact_id', { length: 64 }),
  stripeCustomerId: varchar('stripe_customer_id', { length: 64 }),
  themePreference: varchar('theme_preference', { length: 16 }).notNull().default('systeme'),
  status: varchar('status', { length: 16 }).notNull().default('actif'),
  createdAt: createdAt(), updatedAt: updatedAt(), deletedAt: datetime('deleted_at'),
})
export const plans = mysqlTable('plans', {
  id: id(), code: varchar('code', { length: 32 }).notNull().unique(),
  name: varchar('name', { length: 80 }).notNull(),
  priceMonthlyCents: int('price_monthly_cents').notNull().default(0),
  priceYearlyCents: int('price_yearly_cents').notNull().default(0),
  stripeProductId: varchar('stripe_product_id', { length: 64 }),
  stripePriceMonthlyId: varchar('stripe_price_monthly_id', { length: 64 }),
  stripePriceYearlyId: varchar('stripe_price_yearly_id', { length: 64 }),
  maxCloudProjects: int('max_cloud_projects'), maxHistoryVersions: int('max_history_versions'),
  sharingEnabled: boolean('sharing_enabled').notNull().default(false),
  classesEnabled: boolean('classes_enabled').notNull().default(false),
  prioritySupport: boolean('priority_support').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
export const classes = mysqlTable('classes', {
  id: id(), ownerUserId: bigint('owner_user_id', { mode: 'number' }).notNull(),
  name: varchar('name', { length: 120 }).notNull(),
  joinCode: varchar('join_code', { length: 16 }).notNull().unique(),
  createdAt: createdAt(), updatedAt: updatedAt(), deletedAt: datetime('deleted_at'),
})
export const projects = mysqlTable('projects', {
  id: id(), ownerUserId: bigint('owner_user_id', { mode: 'number' }).notNull(),
  name: varchar('name', { length: 160 }).notNull(), description: text('description'),
  visibility: varchar('visibility', { length: 24 }).notNull().default('prive'),
  classId: bigint('class_id', { mode: 'number' }), blocks: json('blocks'),
  createdAt: createdAt(), updatedAt: updatedAt(), deletedAt: datetime('deleted_at'),
})
export const projectVersions = mysqlTable('project_versions', {
  id: id(), projectId: bigint('project_id', { mode: 'number' }).notNull(),
  authorUserId: bigint('author_user_id', { mode: 'number' }).notNull(),
  versionNumber: int('version_number').notNull(), blocks: json('blocks'),
  label: varchar('label', { length: 160 }), createdAt: createdAt(),
})
export const subscriptions = mysqlTable('subscriptions', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull(),
  planId: bigint('plan_id', { mode: 'number' }).notNull(),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 64 }).unique(),
  status: varchar('status', { length: 32 }).notNull().default('actif'),
  billingPeriod: varchar('billing_period', { length: 16 }).notNull().default('mensuel'),
  trialEndsAt: datetime('trial_ends_at'), currentPeriodStart: datetime('current_period_start'),
  currentPeriodEnd: datetime('current_period_end'), cancelAt: datetime('cancel_at'),
  canceledAt: datetime('canceled_at'), createdAt: createdAt(), updatedAt: updatedAt(),
})
export const invoices = mysqlTable('invoices', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull(),
  subscriptionId: bigint('subscription_id', { mode: 'number' }),
  stripeInvoiceId: varchar('stripe_invoice_id', { length: 64 }).unique(),
  abbyInvoiceId: varchar('abby_invoice_id', { length: 64 }).unique(),
  kind: varchar('kind', { length: 16 }).notNull().default('facture'),
  creditForInvoiceId: bigint('credit_for_invoice_id', { mode: 'number' }),
  status: varchar('status', { length: 24 }).notNull().default('en_attente'),
  amountCents: int('amount_cents').notNull().default(0),
  currency: varchar('currency', { length: 8 }).notNull().default('EUR'),
  vatCode: varchar('vat_code', { length: 32 }), pdfUrl: varchar('pdf_url', { length: 512 }),
  stripeChargeId: varchar('stripe_charge_id', { length: 64 }),
  stripeRefundId: varchar('stripe_refund_id', { length: 64 }).unique(),
  abbyAttempts: int('abby_attempts').notNull().default(0),
  abbyLastError: text('abby_last_error'), nextRetryAt: datetime('next_retry_at'),
  issuedAt: datetime('issued_at'), paidAt: datetime('paid_at'),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
export const promoCodes = mysqlTable('promo_codes', {
  id: id(), code: varchar('code', { length: 64 }).notNull().unique(),
  stripePromotionCodeId: varchar('stripe_promotion_code_id', { length: 64 }),
  stripeCouponId: varchar('stripe_coupon_id', { length: 64 }),
  percentOff: int('percent_off'), amountOffCents: int('amount_off_cents'),
  planId: bigint('plan_id', { mode: 'number' }), maxRedemptions: int('max_redemptions'),
  timesRedeemed: int('times_redeemed').notNull().default(0), expiresAt: datetime('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  createdByUserId: bigint('created_by_user_id', { mode: 'number' }).notNull(),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
export const featureFlags = mysqlTable('feature_flags', {
  id: id(), key: varchar('key', { length: 96 }).notNull().unique(),
  description: varchar('description', { length: 255 }).notNull().default(''),
  enabledGlobally: boolean('enabled_globally').notNull().default(false),
  enabledForPlans: varchar('enabled_for_plans', { length: 255 }),
  updatedByUserId: bigint('updated_by_user_id', { mode: 'number' }),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
export const classMembers = mysqlTable('class_members', {
  id: id(), classId: bigint('class_id', { mode: 'number' }).notNull(),
  userId: bigint('user_id', { mode: 'number' }).notNull(),
  role: varchar('role', { length: 16 }).notNull().default('eleve'),
  status: varchar('status', { length: 16 }).notNull().default('invite'),
  joinedAt: datetime('joined_at'), createdAt: createdAt(), updatedAt: updatedAt(),
})
export const superAdmins = mysqlTable('super_admins', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull().unique(),
  role: varchar('role', { length: 24 }).notNull(),
  isOwner: boolean('is_owner').notNull().default(false),
  designatedByUserId: bigint('designated_by_user_id', { mode: 'number' }),
  designatedAt: datetime('designated_at').notNull().$defaultFn(() => new Date()),
  revokedAt: datetime('revoked_at'), createdAt: createdAt(), updatedAt: updatedAt(),
})
export const auditLog = mysqlTable('audit_log', {
  id: id(), actorUserId: bigint('actor_user_id', { mode: 'number' }).notNull(),
  actorRole: varchar('actor_role', { length: 24 }).notNull(),
  action: varchar('action', { length: 96 }).notNull(),
  targetType: varchar('target_type', { length: 48 }), targetId: varchar('target_id', { length: 64 }),
  detail: json('detail'), createdAt: createdAt(),
})
export const schema = { users, plans, classes, projects, projectVersions, subscriptions, invoices, promoCodes, featureFlags, classMembers, superAdmins, auditLog }
