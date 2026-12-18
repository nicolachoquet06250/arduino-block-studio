---
id: "TECH-SAAS-ENV"
titre: "Variables d'environnement SaaS — Cognito, MySQL, Stripe, Abby, déploiement"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Variables d'environnement SaaS — Cognito, MySQL, déploiement

## Contexte

Consigne de Nicolas (2026-12-16) : **toute** la configuration SaaS passe par
des variables d'environnement, aucun identifiant en dur dans le code. Le compte
AWS et le user pool Cognito existent déjà ; la base MySQL Alwaysdata reste à
créer. Sans les variables, home/éditeur/docs/health fonctionnent et les routes
auth/dashboard répondent 503 proprement (jamais de faux auth silencieux).

## Objectifs

Lister chaque variable, où l'obtenir et où la renseigner. Depuis le
2026-12-17 (consigne de Nicolas), **la source de vérité est les secrets
GitHub Actions** : le pipeline génère le fichier `.env` à partir
d'un secret par variable, le transfère par scp à côté de `.output/`, et le
plugin Nitro `server/plugins/runtime-env.ts` le charge au démarrage du
serveur construit, avant toute requête.

> **Ne plus poser les variables dans le champ « Environnement » Alwaysdata**
> ni dans un `.env` manuel : elles seraient écrasées ou ignorées. Le serveur
> Nuxt construit ne lit pas `.env` tout seul ; seul `.env`, généré
> par le pipeline et chargé explicitement par le plugin, fait foi. Rotation
> d'un secret : changer sa valeur dans GitHub Actions puis relancer le
> pipeline (push sur la branche ou « Re-run jobs »). Secret absent =
> variable omise, avertissement dans le log du pipeline, dégradation propre
> des routes concernées (503 explicite), déploiement non bloqué.

## Description

### Secrets GitHub Actions runtime (préfixe NUXT_ lu par Nuxt)

À renseigner dans GitHub → Settings → Secrets and variables → Actions →
onglet Secrets, **un secret par variable, même nom que la variable**
(sauf `NUXT_DATABASE_URL`, alimentée par le secret existant `DATABASE_URL`).
Le pipeline génère `.env`, le transfère avec `.output/` et redémarre
le site : aucune action dans l'admin Alwaysdata. Permissions : le fichier
est en **644 dans le runner** éphémère — en 600, le tar de scp-action,
exécuté sous un autre utilisateur, échoue (`tar: can't open '.env':
Permission denied`, constaté le 2026-12-17) — puis l'étape ssh-action
applique **chmod 600 sur le serveur** juste après le transfert.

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
`SAAS_DEPLOY_ENABLED=true`. À ajouter : `DATABASE_URL` (migrations
bloquantes + `NUXT_DATABASE_URL` générée) et un secret par variable runtime
des tableaux ci-dessous (`NUXT_COGNITO_*`, `NUXT_AWS_*`,
`NUXT_SAAS_OWNER_EMAIL`, `NUXT_PUBLIC_APP_ORIGIN`, `NUXT_STRIPE_*`,
`NUXT_ABBY_*`). `NUXT_AUTH_DEV_MODE` n'est jamais généré en production.
Le workflow à jour est préparé dans `ci/saas-nuxt4.yml` : Nicolas le copie
dans `.github/workflows/saas-nuxt4.yml` (permission `workflows` absente
côté Muse).

### Environnement staging (tag `staging`, ADR-0034)

Depuis le 2026-12-18, le pipeline route par tag : commit tagué
`staging` → staging, commit sans tag → production, autre tag → aucun
déploiement (mécanique et procédure : `ci/README.md`). Le staging a ses
propres secrets, préfixés `STAGING_`, sans aucun repli sur la production
(un secret staging indispensable absent fait échouer le déploiement
staging en le nommant) :

- **Indispensables** : `STAGING_SSH_HOST`, `STAGING_SSH_PORT`,
  `STAGING_SSH_USER`, `STAGING_SSH_PASSWORD`, `STAGING_SSH_TARGET_DIR`,
  `STAGING_ALWAYSDATA_API_TOKEN`, `STAGING_ALWAYSDATA_SITE_ID`,
  `STAGING_DATABASE_URL` (base MySQL staging distincte),
  `STAGING_NUXT_PUBLIC_APP_ORIGIN` (origine staging ; en staging,
  l'origine de production n'est jamais utilisée par défaut).
- **Runtime** (dégradation propre si absents, comme en production) :
  `STAGING_NUXT_COGNITO_REGION`, `STAGING_NUXT_COGNITO_USER_POOL_ID`,
  `STAGING_NUXT_COGNITO_CLIENT_ID`, `STAGING_NUXT_COGNITO_CLIENT_SECRET`,
  `STAGING_NUXT_SAAS_OWNER_EMAIL`, `STAGING_NUXT_STRIPE_SECRET_KEY`
  (clé test uniquement), `STAGING_NUXT_STRIPE_WEBHOOK_SECRET` (webhook
  sur l'origine staging), `STAGING_NUXT_STRIPE_PRICE_MAKER_MONTHLY`,
  `STAGING_NUXT_STRIPE_PRICE_MAKER_YEARLY`,
  `STAGING_NUXT_STRIPE_PRICE_CLASSE_MONTHLY`,
  `STAGING_NUXT_STRIPE_PRICE_CLASSE_YEARLY`,
  `STAGING_NUXT_STRIPE_TRIAL_DAYS`, `STAGING_NUXT_ABBY_API_KEY`,
  `STAGING_NUXT_ABBY_VAT_CODE`, `STAGING_NUXT_ABBY_BASE_URL`.
  `STAGING_NUXT_AWS_*` sont mappés par parité mais inutilisés par le
  code : ne pas les créer.
- **Variable d'activation** : `SAAS_STAGING_DEPLOY_ENABLED=true`,
  seulement quand le site staging Alwaysdata, sa base et les secrets
  existent (production : `SAAS_DEPLOY_ENABLED`, inchangée).
- Sous-domaine staging suggéré, à choisir par Nicolas :
  `arduino-block-studio-staging.nicolas-choquet.fr` (la valeur de
  `STAGING_NUXT_PUBLIC_APP_ORIGIN` doit correspondre au choix réel).
- Isolation recommandée : base distincte (obligatoire), pool Cognito
  distinct si possible, Stripe mode test + webhook séparé, Abby de test
  ou absent. Les migrations ne s'appliquent qu'à la base de
  l'environnement cible.

### Procédure base MySQL Alwaysdata + migrations Drizzle

1. Admin Alwaysdata → **Bases de données → MySQL → Ajouter une base** : noter
   nom de la base, utilisateur et mot de passe ; l'hôte est indiqué dans
   l'admin (souvent `mysql-<compte>.alwaysdata.net`, port 3306).
2. Composer `NUXT_DATABASE_URL=mysql://<utilisateur>:<motdepasse>@<hote>:3306/<base>`
   et la poser en secret GitHub `DATABASE_URL` (le pipeline en génère `NUXT_DATABASE_URL`).
3. Appliquer les migrations générées par drizzle-kit
   (`server/db/migrations/`, versionnées) : `npm run db:migrate`
   (localement avec la variable, ou via le job CI préparé dans
   `ci/migrations-alwaysdata.yml`). Échec = déploiement bloqué.
4. Toute évolution du schéma : modifier `server/db/schema.ts` puis
   `npm run db:generate` (drizzle-kit) et committer la migration produite.
   Jamais de SQL écrit à la main à la place.

### Lot 3 — Stripe Billing (mode test) et Abby

Même règle : secrets GitHub Actions, fichier `.env` généré par le
pipeline et chargé au démarrage. Sans ces variables, le paiement répond 503 proprement
et le site reste inchangé ; en mode dev local, des doubles simulent le
paiement et la facture (aucun faux paiement silencieux en production).

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `NUXT_STRIPE_SECRET_KEY` | Clé secrète Stripe **mode test** (`sk_test_…`) | Dashboard Stripe → basculer en mode test → Développeurs → Clés API |
| `NUXT_STRIPE_WEBHOOK_SECRET` | Secret de signature du webhook (`whsec_…`) | Dashboard Stripe (mode test) → Développeurs → Webhooks → ajouter l'endpoint ci-dessous |
| `NUXT_STRIPE_PRICE_MAKER_MONTHLY` | Price ID Maker mensuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_MAKER_YEARLY` | Price ID Maker annuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_CLASSE_MONTHLY` | Price ID Classe & Pro mensuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_CLASSE_YEARLY` | Price ID Classe & Pro annuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_TRIAL_DAYS` | Jours d'essai Checkout — **secours initial** (défaut 14) tant que le propriétaire n'a rien enregistré dans Administration → Paramètres plateforme ; ensuite la base fait foi (ADR-0031) | Décision Nicolas |
| `NUXT_ABBY_API_KEY` | Clé API Abby (Bearer) | Abby → Paramètres → Intégrations ; accès selon l'offre (402 sinon) |
| `NUXT_ABBY_VAT_CODE` | Code TVA des lignes de facture selon le régime | Régime fiscal de Nicolas, à confirmer |
| `NUXT_ABBY_BASE_URL` | Base API Abby, défaut `https://api.abby.fr` | Documentation Abby |

**Prix Stripe et essai (ADR-0033, essai ADR-0031)** : depuis le
2026-12-18, les prix des plans payants se sélectionnent dans
l'administration (propriétaire uniquement) parmi les prix actifs
récurrents listés depuis l'API Stripe (dropdown par plan et période,
lien vers le dashboard Stripe test/live pour créer/modifier les prix) ;
l'ID choisi et son montant TTC sont persistés en base et journalisés,
le Checkout facture cet ID. Les jours d'essai restent paramétrables
dans Administration → Paramètres plateforme. Priorité : base >
environnement (Price IDs ci-dessus, secours initial) > valeurs
proposées. Stripe non configuré/injoignable : derniers prix connus
conservés publiquement, message clair en administration.

**Webhook Stripe à déclarer** (mode test) :
`https://arduino-block-studio.nicolas-choquet.fr/api/stripe/webhook`
Événements : `checkout.session.completed`, `customer.subscription.created`,
`customer.subscription.updated`, `customer.subscription.deleted`,
`invoice.paid`, `invoice.payment_failed`, `charge.refunded`.
Désactiver les factures Stripe comme documents légaux : Abby émet la facture.

**Procédure de test réel** : poser les secrets GitHub, relancer le pipeline, créer un compte,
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
