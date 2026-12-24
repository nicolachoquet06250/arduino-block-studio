// Schéma Drizzle MySQL — modèle cible ADR-0026 + sessions de classe ADR-0037
// (15 tables, clés étrangères et index).
// Suppressions applicatives en soft-delete ; les FK protègent l'intégrité en base :
// cascade pour les données possédées, restrict pour l'historique légal/audit,
// set null pour les liens optionnels (voir ADR-0026).
// Aucun identifiant en dur : la connexion vient de DATABASE_URL.
import { bigint, boolean, customType, datetime, index, int, json, mediumtext, mysqlTable, text, uniqueIndex, varchar, type AnyMySqlColumn } from 'drizzle-orm/mysql-core'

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
  billingAddressLine2: varchar('billing_address_line2', { length: 190 }),
  billingPostalCode: varchar('billing_postal_code', { length: 20 }),
  billingCity: varchar('billing_city', { length: 100 }),
  billingState: varchar('billing_state', { length: 100 }),
  billingCountry: varchar('billing_country', { length: 2 }).notNull().default('FR'),
  stripeAddressFields: varchar('stripe_address_fields', { length: 100 }),
  billingVatNumber: varchar('billing_vat_number', { length: 64 }),
  abbyContactId: varchar('abby_contact_id', { length: 64 }),
  abbyVatHash: varchar('abby_vat_hash', { length: 64 }),
  stripeCustomerDraft: text('stripe_customer_draft'),
  stripeBillingRevision: varchar('stripe_billing_revision', { length: 36 }),
  stripeTaxIds: json('stripe_tax_ids').$type<string[]>(),
  stripeAddressManaged: boolean('stripe_address_managed').notNull().default(false),
  stripeCustomerId: varchar('stripe_customer_id', { length: 64 }),
  themePreference: varchar('theme_preference', { length: 16 }).notNull().default('systeme'),
  // Suffixe personnalisé du titre (SPEC-91, Classe & Pro /
  // propriétaire) : NULL = aucun suffixe, header sans tiret.
  titleSuffix: varchar('title_suffix', { length: 40 }),
  // Essai gratuit unique (2026-12-18) : consommé dès l'activation d'un
  // essai de plan payant, jamais restitué (annulation/changement/retour).
  trialConsumedAt: datetime('trial_consumed_at'),
  trialPlanCode: varchar('trial_plan_code', { length: 32 }),
  status: varchar('status', { length: 16 }).notNull().default('actif'),
  // Modération avancée (2026-12-19, SPEC-76) : motif et échéance de la
  // suspension en cours ; suspended_until NULL = sans date de fin.
  // L'historique complet vit dans audit_log (user.suspend/user.reactivate).
  suspensionReason: varchar('suspension_reason', { length: 500 }),
  suspendedAt: datetime('suspended_at'),
  suspendedUntil: datetime('suspended_until'),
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
  id: id(), ownerUserId: bigint('owner_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  name: varchar('name', { length: 120 }).notNull(),
  // Code historique d'invitation (lot 2), conservé pour compatibilité ;
  // la jonction élève passe par les sessions ci-dessous (SPEC-81),
  // jamais par ce code permanent.
  joinCode: varchar('join_code', { length: 32 }).notNull().unique(),
  createdAt: createdAt(), updatedAt: updatedAt(), deletedAt: datetime('deleted_at'),
}, t => [index('idx_classes_owner').on(t.ownerUserId)])
// Session à plusieurs d'une classe (SPEC-81 / ADR-0037) : code secret
// temporaire généré par l'enseignant, stocké uniquement en empreinte
// SHA-256 (code_hash), affiché une fois, expirable, désactivable et
// remplaçable par rotation. code_last4 aide l'enseignant à identifier
// le code en cours sans pouvoir le reconstruire.
export const classSessions = mysqlTable('class_sessions', {
  id: id(), classId: bigint('class_id', { mode: 'number' }).notNull().references(() => classes.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  createdByUserId: bigint('created_by_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  codeHash: varchar('code_hash', { length: 64 }).notNull().unique(),
  codeLast4: varchar('code_last4', { length: 4 }).notNull(),
  status: varchar('status', { length: 16 }).notNull().default('active'),
  expiresAt: datetime('expires_at').notNull(),
  activatedAt: datetime('activated_at'), deactivatedAt: datetime('deactivated_at'),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index('idx_class_sessions_class_status').on(t.classId, t.status)])
// Participation d'un élève à une session : aucune donnée collectée
// au-delà du compte existant, des dates de jonction/départ et des
// projets créés pendant la session (point mineurs, SPEC-81).
export const classSessionParticipants = mysqlTable('class_session_participants', {
  id: id(), sessionId: bigint('session_id', { mode: 'number' }).notNull().references(() => classSessions.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  classId: bigint('class_id', { mode: 'number' }).notNull().references(() => classes.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  joinedAt: datetime('joined_at').notNull().$defaultFn(() => new Date()),
  leftAt: datetime('left_at'),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [uniqueIndex('uq_class_session_participants_session_user').on(t.sessionId, t.userId), index('idx_class_session_participants_user_left').on(t.userId, t.leftAt), index('idx_class_session_participants_class').on(t.classId)])
export const projects = mysqlTable('projects', {
  id: id(), ownerUserId: bigint('owner_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  name: varchar('name', { length: 160 }).notNull(), description: text('description'),
  visibility: varchar('visibility', { length: 24 }).notNull().default('prive'),
  classId: bigint('class_id', { mode: 'number' }).references(() => classes.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  classSessionId: bigint('class_session_id', { mode: 'number' }).references(() => classSessions.id, { onDelete: 'set null', onUpdate: 'cascade' }), blocks: json('blocks'),
  createdAt: createdAt(), updatedAt: updatedAt(), deletedAt: datetime('deleted_at'),
}, t => [index('idx_projects_owner').on(t.ownerUserId), index('idx_projects_class').on(t.classId), index('idx_projects_class_session').on(t.classSessionId)])
export const projectVersions = mysqlTable('project_versions', {
  id: id(), projectId: bigint('project_id', { mode: 'number' }).notNull().references(() => projects.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  authorUserId: bigint('author_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  versionNumber: int('version_number').notNull(), blocks: json('blocks'),
  label: varchar('label', { length: 160 }), createdAt: createdAt(),
}, t => [index('idx_versions_project').on(t.projectId), index('idx_versions_author').on(t.authorUserId), uniqueIndex('uq_versions_project_number').on(t.projectId, t.versionNumber)])
export const subscriptions = mysqlTable('subscriptions', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  planId: bigint('plan_id', { mode: 'number' }).notNull().references(() => plans.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 64 }).unique(),
  status: varchar('status', { length: 32 }).notNull().default('actif'),
  billingPeriod: varchar('billing_period', { length: 16 }).notNull().default('mensuel'),
  trialEndsAt: datetime('trial_ends_at'), currentPeriodStart: datetime('current_period_start'),
  currentPeriodEnd: datetime('current_period_end'), cancelAt: datetime('cancel_at'),
  canceledAt: datetime('canceled_at'), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index('idx_subscriptions_user_status').on(t.userId, t.status), index('idx_subscriptions_plan').on(t.planId)])
export const invoices = mysqlTable('invoices', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  subscriptionId: bigint('subscription_id', { mode: 'number' }).references(() => subscriptions.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  stripeInvoiceId: varchar('stripe_invoice_id', { length: 64 }).unique(),
  grossCents: int('gross_cents'), discountLabel: varchar('discount_label', { length: 50 }),
  invoiceLabel: varchar('invoice_label', { length: 190 }), abbyDraftId: varchar('abby_draft_id', { length: 64 }).unique(),
  abbyInvoiceId: varchar('abby_invoice_id', { length: 64 }).unique(),
  kind: varchar('kind', { length: 16 }).notNull().default('facture'),
  creditForInvoiceId: bigint('credit_for_invoice_id', { mode: 'number' }).references((): AnyMySqlColumn => invoices.id, { onDelete: 'set null', onUpdate: 'cascade' }),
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
}, t => [index('idx_invoices_user_status').on(t.userId, t.status), index('idx_invoices_subscription').on(t.subscriptionId), index('idx_invoices_credit_for').on(t.creditForInvoiceId), index('idx_invoices_next_retry').on(t.nextRetryAt)])
export const promoCodes = mysqlTable('promo_codes', {
  id: id(), code: varchar('code', { length: 64 }).notNull().unique(),
  stripePromotionCodeId: varchar('stripe_promotion_code_id', { length: 64 }),
  stripeCouponId: varchar('stripe_coupon_id', { length: 64 }),
  percentOff: int('percent_off'), amountOffCents: int('amount_off_cents'),
  planId: bigint('plan_id', { mode: 'number' }).references(() => plans.id, { onDelete: 'set null', onUpdate: 'cascade' }), maxRedemptions: int('max_redemptions'),
  timesRedeemed: int('times_redeemed').notNull().default(0), expiresAt: datetime('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  // Code assigné à une seule personne (null = global), annulation
  // manuelle définitive, état de synchronisation Stripe constaté.
  assignedUserId: bigint('assigned_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  cancelledAt: datetime('cancelled_at'),
  stripeActive: boolean('stripe_active'),
  stripeSyncedAt: datetime('stripe_synced_at'),
  stripeSyncError: text('stripe_sync_error'),
  createdByUserId: bigint('created_by_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index('idx_promo_plan').on(t.planId), index('idx_promo_created_by').on(t.createdByUserId), index('idx_promo_assigned').on(t.assignedUserId)])
export const featureFlags = mysqlTable('feature_flags', {
  id: id(), key: varchar('key', { length: 96 }).notNull().unique(),
  description: varchar('description', { length: 255 }).notNull().default(''),
  enabledGlobally: boolean('enabled_globally').notNull().default(false),
  enabledForPlans: varchar('enabled_for_plans', { length: 255 }),
  updatedByUserId: bigint('updated_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
export const classMembers = mysqlTable('class_members', {
  id: id(), classId: bigint('class_id', { mode: 'number' }).notNull().references(() => classes.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  role: varchar('role', { length: 16 }).notNull().default('eleve'),
  status: varchar('status', { length: 16 }).notNull().default('invite'),
  joinedAt: datetime('joined_at'), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [uniqueIndex('uq_class_members_class_user').on(t.classId, t.userId), index('idx_class_members_user').on(t.userId)])
export const superAdmins = mysqlTable('super_admins', {
  id: id(), userId: bigint('user_id', { mode: 'number' }).notNull().unique().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  role: varchar('role', { length: 24 }).notNull(),
  isOwner: boolean('is_owner').notNull().default(false),
  designatedByUserId: bigint('designated_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  designatedAt: datetime('designated_at').notNull().$defaultFn(() => new Date()),
  revokedAt: datetime('revoked_at'), createdAt: createdAt(), updatedAt: updatedAt(),
})
export const auditLog = mysqlTable('audit_log', {
  id: id(), actorUserId: bigint('actor_user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  actorRole: varchar('actor_role', { length: 24 }).notNull(),
  action: varchar('action', { length: 96 }).notNull(),
  targetType: varchar('target_type', { length: 48 }), targetId: varchar('target_id', { length: 64 }),
  detail: json('detail'), createdAt: createdAt(),
}, t => [index('idx_audit_actor_created').on(t.actorUserId, t.createdAt), index('idx_audit_target').on(t.targetType, t.targetId)])
// Réglages plateforme paramétrés par le propriétaire (ADR-0031) : ligne
// unique id=1. trial_days NULL = jamais paramétré, repli environnement.
export const platformSettings = mysqlTable('platform_settings', {
  id: id(),
  trialDays: int('trial_days'),
  updatedByUserId: bigint('updated_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
// Pages légales éditables (SPEC-84) : brouillon et version publiée en
// markdown, une ligne par page (mentions-legales / cgv / confidentialite).
// Le client ne voit que published_markdown ; version incrémentée à chaque
// publication, audit dans audit_log (legal.draft.save / legal.publish).
export const legalPages = mysqlTable('legal_pages', {
  id: id(),
  slug: varchar('slug', { length: 48 }).notNull().unique(),
  title: varchar('title', { length: 160 }).notNull(),
  subtitle: varchar('subtitle', { length: 300 }).notNull().default(''),
  draftTitle: varchar('draft_title', { length: 160 }).notNull(),
  draftSubtitle: varchar('draft_subtitle', { length: 300 }).notNull().default(''),
  draftMarkdown: mediumtext('draft_markdown').notNull(),
  publishedMarkdown: mediumtext('published_markdown').notNull(),
  version: int('version').notNull().default(1),
  publishedAt: datetime('published_at'),
  updatedByUserId: bigint('updated_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  createdAt: createdAt(), updatedAt: updatedAt(),
})
// Images locales des pages légales (SPEC-84) : octets en base (mediumblob,
// 16 Mio max, limite applicative 5 Mio), servies par /api/legal-images/:id
// uniquement si référencées par une page publiée (ou aperçu propriétaire).
// SVG refusé à l'upload (risque script) : PNG/JPEG/GIF/WebP vérifiés par
// signature binaire, jamais par le seul type déclaré.
const mediumblob = customType<{ data: Buffer, driverData: Buffer }>({
  dataType: () => 'mediumblob',
})
export const legalPageImages = mysqlTable('legal_page_images', {
  id: id(),
  filename: varchar('filename', { length: 190 }).notNull(),
  mimeType: varchar('mime_type', { length: 64 }).notNull(),
  sizeBytes: int('size_bytes').notNull(),
  altText: varchar('alt_text', { length: 300 }).notNull().default(''),
  data: mediumblob('data').notNull(),
  uploadedByUserId: bigint('uploaded_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  createdAt: createdAt(),
}, t => [index('idx_legal_images_created').on(t.createdAt)])
// Historique immuable des versions publiées (SPEC-84) : une ligne par
// publication, jamais modifiée ni supprimée ; restauration = recharge en
// brouillon puis republication explicite (nouvelle version).
export const legalPageVersions = mysqlTable('legal_page_versions', {
  id: id(),
  slug: varchar('slug', { length: 48 }).notNull(),
  version: int('version').notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  subtitle: varchar('subtitle', { length: 300 }).notNull().default(''),
  markdown: mediumtext('markdown').notNull(),
  publishedAt: datetime('published_at').notNull().$defaultFn(() => new Date()),
  publishedByUserId: bigint('published_by_user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
  createdAt: createdAt(),
}, t => [uniqueIndex('uq_legal_versions_slug_version').on(t.slug, t.version), index('idx_legal_versions_slug').on(t.slug, t.version)])
// Acceptation des CGV à la souscription (SPEC-84) : preuve de la version
// exacte acceptée, horodatée, liée à la session Checkout (null pour un
// changement de plan sur abonnement en cours, sans session Checkout).
export const legalAcceptances = mysqlTable('legal_acceptances', {
  id: id(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
  slug: varchar('slug', { length: 48 }).notNull().default('cgv'),
  legalVersion: int('legal_version').notNull(),
  planCode: varchar('plan_code', { length: 32 }),
  billingPeriod: varchar('billing_period', { length: 16 }),
  checkoutSessionId: varchar('checkout_session_id', { length: 128 }),
  acceptedAt: datetime('accepted_at').notNull().$defaultFn(() => new Date()),
  createdAt: createdAt(),
}, t => [index('idx_legal_acceptances_user').on(t.userId, t.acceptedAt), index('idx_legal_acceptances_version').on(t.slug, t.legalVersion)])
export const schema = { users, plans, classes, classSessions, classSessionParticipants, projects, projectVersions, subscriptions, invoices, promoCodes, featureFlags, classMembers, superAdmins, auditLog, platformSettings, legalPages, legalPageImages, legalPageVersions, legalAcceptances }
