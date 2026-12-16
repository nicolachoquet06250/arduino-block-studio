---
id: "TECH-SAAS-ENV"
titre: "Variables d'environnement SaaS — Cognito, MySQL, Stripe, Abby, déploiement"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-17"
---

# Variables d'environnement SaaS — Cognito, MySQL, déploiement

## Contexte

Consigne de Nicolas (2026-12-16) : **toute** la configuration SaaS passe par
des variables d'environnement, aucun identifiant en dur dans le code. Le compte
AWS et le user pool Cognito existent déjà ; la base MySQL Alwaysdata reste à
créer. Sans les variables, home/éditeur/docs/health fonctionnent et les routes
auth/dashboard répondent 503 proprement (jamais de faux auth silencieux).

## Objectifs

Lister chaque variable, où l'obtenir et où la renseigner : runtime Alwaysdata
(champ « Environnement » du site Node dans l'admin Alwaysdata, puis restart)
et secrets GitHub Actions pour les migrations/déploiement.

> **Piège à éviter** : ne pas poser les variables runtime dans un fichier
> `.env` à côté de `.output/` sur le serveur. En production, le serveur Nuxt
> construit (`.output/server/index.mjs`) ne lit pas les fichiers `.env`
> (Nuxt ne les charge qu'en développement et au build) : les variables
> seraient ignorées en silence et les routes auth/dashboard resteraient en
> 503. Le fichier `.env` est réservé au développement local.

## Description

### Runtime Alwaysdata (préfixe NUXT_ lu par Nuxt)

À renseigner dans le champ « Environnement » du site Node (admin Alwaysdata →
Sites → votre site → Environnement), une variable par ligne, puis
**redémarrer le site** pour les appliquer.

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `NUXT_COGNITO_REGION` | Région du pool, `eu-west-3` | Console AWS → Cognito (région en haut à droite) |
| `NUXT_COGNITO_USER_POOL_ID` | Identifiant du user pool (non secret) | Console AWS → Cognito → User pools → votre pool → « User pool ID » (format `eu-west-3_xxxxxxxxx`) |
| `NUXT_COGNITO_CLIENT_ID` | Client applicatif (non secret) | Même pool → App integration → App clients → Client ID ; activer le flux `USER_PASSWORD_AUTH` |
| `NUXT_COGNITO_CLIENT_SECRET` | Secret du client, seulement s'il en a un | Même écran ; laisser vide si le client n'a pas de secret (recommandé pour ce flux) |
| `NUXT_DATABASE_URL` | Connexion MySQL `mysql://utilisateur:motdepasse@hote:3306/base` | Admin Alwaysdata → Bases de données → MySQL (voir procédure ci-dessous) |
| `NUXT_SAAS_OWNER_EMAIL` | Email du propriétaire super admin (Nicolas), désigné automatiquement à sa première connexion | Votre email d'inscription |
| `NUXT_PUBLIC_APP_ORIGIN` | Origine publique `https://arduino-block-studio.nicolas-choquet.fr` | Domaine du site |
| `NUXT_AUTH_DEV_MODE` | `true` = mode développement local (comptes démo, base mémoire). **Ne jamais poser en production** | Local uniquement |

Groupes Cognito à créer dans le pool (console AWS → pool → Groups) :
`super-admin`, `support`, `finance`. MFA du pool : TOTP (software token)
optionnel au niveau du pool ; l'application l'impose aux administrateurs.

### Secrets GitHub Actions (Settings → Secrets and variables → Actions)

Déjà posés : `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PASSWORD`,
`SSH_TARGET_DIR`, `ALWAYSDATA_API_TOKEN`, `ALWAYSDATA_SITE_ID` et la variable
`SAAS_DEPLOY_ENABLED=true`. À ajouter pour les migrations bloquantes :
`DATABASE_URL` (même valeur que `NUXT_DATABASE_URL`), puis intégrer
`ci/migrations-alwaysdata.yml` dans le workflow.

### Procédure base MySQL Alwaysdata + migrations Drizzle

1. Admin Alwaysdata → **Bases de données → MySQL → Ajouter une base** : noter
   nom de la base, utilisateur et mot de passe ; l'hôte est indiqué dans
   l'admin (souvent `mysql-<compte>.alwaysdata.net`, port 3306).
2. Composer `NUXT_DATABASE_URL=mysql://<utilisateur>:<motdepasse>@<hote>:3306/<base>`
   et la poser sur le site Alwaysdata + secret GitHub `DATABASE_URL`.
3. Appliquer les migrations générées par drizzle-kit
   (`server/db/migrations/`, versionnées) : `npm run db:migrate`
   (localement avec la variable, ou via le job CI préparé dans
   `ci/migrations-alwaysdata.yml`). Échec = déploiement bloqué.
4. Toute évolution du schéma : modifier `server/db/schema.ts` puis
   `npm run db:generate` (drizzle-kit) et committer la migration produite.
   Jamais de SQL écrit à la main à la place.

### Lot 3 — Stripe Billing (mode test) et Abby

Même règle : champ « Environnement » Alwaysdata + restart, jamais de fichier
`.env` en production. Sans ces variables, le paiement répond 503 proprement
et le site reste inchangé ; en mode dev local, des doubles simulent le
paiement et la facture (aucun faux paiement silencieux en production).

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `NUXT_STRIPE_SECRET_KEY` | Clé secrète Stripe **mode test** (`sk_test_…`) | Dashboard Stripe → basculer en mode test → Développeurs → Clés API |
| `NUXT_STRIPE_WEBHOOK_SECRET` | Secret de signature du webhook (`whsec_…`) | Dashboard Stripe (mode test) → Développeurs → Webhooks → ajouter l'endpoint ci-dessous |
| `NUXT_STRIPE_PRICE_MAKER_MONTHLY` | Price ID Maker mensuel (9 € proposé) | Dashboard Stripe → Produits → créer Maker + prix récurrent mensuel |
| `NUXT_STRIPE_PRICE_MAKER_YEARLY` | Price ID Maker annuel (86,40 € proposé) | Même produit, prix récurrent annuel |
| `NUXT_STRIPE_PRICE_CLASSE_MONTHLY` | Price ID Classe & Pro mensuel (19 € proposé) | Produit Classe & Pro, prix mensuel |
| `NUXT_STRIPE_PRICE_CLASSE_YEARLY` | Price ID Classe & Pro annuel (182,40 € proposé) | Même produit, prix annuel |
| `NUXT_STRIPE_TRIAL_DAYS` | Jours d'essai Checkout (défaut 14, `0` = aucun) | Décision Nicolas |
| `NUXT_ABBY_API_KEY` | Clé API Abby (Bearer) | Abby → Paramètres → Intégrations ; accès selon l'offre (402 sinon) |
| `NUXT_ABBY_VAT_CODE` | Code TVA des lignes de facture selon le régime | Régime fiscal de Nicolas, à confirmer |
| `NUXT_ABBY_BASE_URL` | Base API Abby, défaut `https://api.abby.fr` | Documentation Abby |

**Webhook Stripe à déclarer** (mode test) :
`https://arduino-block-studio.nicolas-choquet.fr/api/stripe/webhook`
Événements : `checkout.session.completed`, `customer.subscription.created`,
`customer.subscription.updated`, `customer.subscription.deleted`,
`invoice.paid`, `invoice.payment_failed`, `charge.refunded`.
Désactiver les factures Stripe comme documents légaux : Abby émet la facture.

**Procédure de test réel** : poser les variables, restart, créer un compte,
dashboard → Mon abonnement → Passer à Maker, payer avec la carte de test
Stripe `4242 4242 4242 4242` (date future, CVC libre), vérifier le retour
`/paiement/succes`, le plan Maker dans le dashboard, la facture Abby par
email et son PDF dans l'onglet Factures, puis annuler via le portail Stripe
et rembourser depuis le dashboard Stripe pour contrôler l'avoir Abby.
Essais Abby avec une entreprise Abby en mode test (pas de clé test séparée).

### Mode développement local

`NUXT_AUTH_DEV_MODE=true npm run dev` (ou preview) : comptes de démonstration
`marie@exemple.fr` / mot de passe de démonstration « Maker » suivi de ! et de l’année (cliente Maker), `nicolas@exemple.fr` /
mot de passe de démonstration « Owner » suivi de ! et de l’année (propriétaire, TOTP actif, code `123456`), `support@exemple.fr` /
mot de passe de démonstration « Support » suivi de ! et de l’année, `finance@exemple.fr` / mot de passe de démonstration « Finance » suivi de ! et de l’année. Code de confirmation
et TOTP de démonstration : `123456`. Données en mémoire, perdues au redémarrage.

## Contraintes et limites

Aucune valeur secrète dans le dépôt ni dans le chat. Le client Cognito doit
autoriser `USER_PASSWORD_AUTH` ; sans les clés AWS d'administration, la
désignation d'un admin en base doit être accompagnée de l'ajout manuel au
groupe Cognito correspondant (l'application le signale).

## Validation

`GET /api/auth/status` indique `cognitoConfigured`, la région et le mode de
stockage sans exposer de secret. Tests e2e du lot 2 en mode dev.

## Références

[SPEC-74](../specifications/74-comptes-cognito-mfa.md) ·
[SPEC-78](../specifications/78-deploiement-alwaysdata.md) ·
[ADR-0025](../adr/0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)
