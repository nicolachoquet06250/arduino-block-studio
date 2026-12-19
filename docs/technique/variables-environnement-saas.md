---
id: "TECH-SAAS-ENV"
titre: "Variables d'environnement SaaS — Cognito, MySQL, Stripe, Abby, déploiement"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-19"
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

À renseigner dans l'**environnement GitHub** cible (Settings →
Environments → `production` ou `staging` → Environment secrets),
**un secret par variable, même nom que la variable**
(secret d'environnement du même nom, liste exacte ci-dessous).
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
| `NUXT_COGNITO_CLIENT_ID` | Client applicatif (non secret) | Même pool → Applications → Clients d'application → identifiant du client ; flux du client à activer : `ALLOW_USER_PASSWORD_AUTH` (connexion) **et** `ALLOW_REFRESH_TOKEN_AUTH` (rafraîchissement de session) — sans le premier, Cognito rejette la connexion en `InvalidParameterException: USER_PASSWORD_AUTH flow not enabled for this client` (incident staging 2026-12-18) |
| `NUXT_COGNITO_CLIENT_SECRET` | Secret du client, seulement s'il en a un | Même écran ; laisser vide si le client n'a pas de secret (recommandé pour ce flux) |
| `NUXT_DATABASE_URL` | Connexion MySQL `mysql://utilisateur:motdepasse@hote:3306/base` | Admin Alwaysdata → Bases de données → MySQL (voir procédure ci-dessous) |
| `NUXT_SAAS_OWNER_EMAIL` | Email du propriétaire super admin (Nicolas), désigné automatiquement à sa première connexion | Votre email d'inscription |
| `NUXT_PUBLIC_APP_ORIGIN` | Origine publique `https://arduino-block-studio.nicolas-choquet.fr` | Domaine du site |
| `NUXT_AUTH_DEV_MODE` | `true` = mode développement local (comptes démo, base mémoire). **Ne jamais poser en production** | Local uniquement |

Groupes Cognito à créer dans le pool (console AWS → pool → Groups) :
`super-admin`, `support`, `finance`. MFA du pool : TOTP (software token)
optionnel au niveau du pool ; l'application l'impose aux administrateurs.
Réglages pool/client requis par le code (`server/utils/cognito.ts`) :
inscription libre activée, connexion par email, vérification email par
**code** (pas lien), récupération de compte par email, politique mot de
passe alignée sur l'écran (8 caractères, majuscule, minuscule, chiffre),
attributs `email` et `name` lisibles/inscriptibles par le client, MFA
**optionnel** (pas obligatoire : l'enrôlement TOTP se fait connecté, le
défi `MFA_SETUP` à la connexion n'est pas géré) avec TOTP activé et sans
MFA SMS, rotation du jeton de rafraîchissement désactivée (l'application
conserve le jeton initial), aucun flux OAuth/Hosted UI requis.

### Secrets GitHub : environnements `staging` et `production`

Depuis le 2026-12-18, les secrets vivent dans les **environnements
GitHub** `staging` et `production` créés par Nicolas (Settings →
Environments → environnement → Environment secrets), **mêmes noms dans
chaque environnement**, valeurs propres à chacun. Les éventuels secrets
de dépôt homonymes doivent être **supprimés** : GitHub fait retomber un
secret absent de l'environnement sur le secret de dépôt homonyme, ce
qui réintroduirait un repli staging → production.

**Liste exacte à poser par Nicolas dans chaque environnement** (le
workflow n'en référence aucun autre, vérifié par test unitaire ;
`NUXT_GEMINI_API_KEY` ajouté le 2026-12-19, `NUXT_AWS_ACCESS_KEY_ID` /
`NUXT_AWS_SECRET_ACCESS_KEY` ajoutés le 2026-12-19 SPEC-86, à créer
dans les deux environnements) :

`ALWAYSDATA_API_TOKEN`, `ALWAYSDATA_SITE_ID`, `NUXT_ABBY_API_KEY`,
`NUXT_ABBY_BASE_URL`, `NUXT_ABBY_VAT_CODE`, `NUXT_COGNITO_CLIENT_ID`,
`NUXT_AWS_ACCESS_KEY_ID`, `NUXT_AWS_SECRET_ACCESS_KEY`,
`NUXT_COGNITO_CLIENT_SECRET`, `NUXT_COGNITO_REGION`,
`NUXT_COGNITO_USER_POOL_ID`, `NUXT_DATABASE_URL`,
`NUXT_GEMINI_API_KEY`, `NUXT_PUBLIC_APP_ORIGIN`, `NUXT_SAAS_OWNER_EMAIL`,
`NUXT_STRIPE_SECRET_KEY`, `NUXT_STRIPE_TRIAL_DAYS`,
`NUXT_STRIPE_WEBHOOK_SECRET`, `SSH_HOST`, `SSH_PASSWORD`, `SSH_PORT`,
`SSH_TARGET_DIR`, `SSH_USER`.

Variable d'environnement (les deux environnements) :
`SAAS_DEPLOY_ENABLED=true`, lue par une étape gate dans les jobs
migrate/deploy de l'environnement cible.

- **Indispensables** (absents = déploiement de l'environnement cible en
  échec nommé, avant transfert) : `SSH_HOST`, `SSH_USER`,
  `SSH_PASSWORD`, `SSH_TARGET_DIR`, `ALWAYSDATA_API_TOKEN`,
  `ALWAYSDATA_SITE_ID`, `NUXT_DATABASE_URL` (migrations + runtime),
  `NUXT_PUBLIC_APP_ORIGIN`.
- Les autres secrets posés alimentent le `.env` runtime ; absents,
  routes concernées en dégradation propre.
- Aucun Price ID Stripe en secret : prix sélectionnés en administration
  et persistés en base (ADR-0033). `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` (SPEC-86, synchronisation rôle ↔ groupe Cognito, IAM limité aux groupes du pool).
  `NUXT_AUTH_DEV_MODE` n'est jamais généré hors local.

Les workflows à jour sont préparés dans `ci/` (`ci/saas-nuxt4.yml`
automatique checks-only, `ci/deploy-staging.yml` et
`ci/deploy-production.yml` manuels) : Nicolas les copie dans
`.github/workflows/` (permission `workflows` absente côté Muse).
Procédure exacte et ordre des opérations : `ci/README.md`.

### Staging et production : deux pipelines manuels (ADR-0034 amendé)

Depuis le 2026-12-18, les déploiements sont deux pipelines **manuels**
(décision Nicolas) : « Déployer staging » utilisant l'environnement
GitHub `staging`, « Déployer production » utilisant l'environnement
`production` (onglet Actions → Run workflow, branche `feat/saas-nuxt4`).
Le pipeline automatique sur push/PR ne fait que les checks et les e2e,
sans environnement ni secret ; le routage par tag est abandonné
(mécanique et procédure : `ci/README.md`). Dans chaque pipeline manuel,
les jobs migrate/deploy déclarent l'environnement et lisent ses secrets
homonymes ; migrations sur la base de l'environnement cible uniquement,
aucun repli d'un secret absent sur l'autre environnement (échec nommé),
sous réserve de la suppression des secrets de dépôt homonymes (voir
ci-dessus).

- Valeurs staging propres : site Alwaysdata, dossier, base MySQL et
  origine publique distincts de la production. Sous-domaine staging
  suggéré, à choisir par Nicolas :
  `arduino-block-studio-staging.nicolas-choquet.fr` (la valeur de
  `NUXT_PUBLIC_APP_ORIGIN` dans l'environnement `staging` doit
  correspondre au choix réel ; en staging, l'origine de production
  n'est jamais utilisée par défaut).
- `NUXT_STRIPE_SECRET_KEY` staging : **clé test uniquement**, webhook
  Stripe pointant sur l'origine staging. Abby de test ou absent. Pool
  Cognito distinct si possible (sinon comptes partagés).
- Pas de variable d'activation staging séparée :
  `SAAS_DEPLOY_ENABLED=true` dans chaque environnement, lue par
  l'étape gate du pipeline manuel correspondant.

### Procédure base MySQL Alwaysdata + migrations Drizzle

1. Admin Alwaysdata → **Bases de données → MySQL → Ajouter une base** : noter
   nom de la base, utilisateur et mot de passe ; l'hôte est indiqué dans
   l'admin (souvent `mysql-<compte>.alwaysdata.net`, port 3306).
2. Composer `mysql://<utilisateur>:<motdepasse>@<hote>:3306/<base>`
   et la poser en secret `NUXT_DATABASE_URL` dans l'environnement
   GitHub cible (migrations et runtime).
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
| `NUXT_STRIPE_PRICE_MAKER_MONTHLY` | **Non posé en secret d'environnement** (prix en base, ADR-0033) ; variable lue seulement si présente dans l'environnement du serveur. Price ID Maker mensuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_MAKER_YEARLY` | **Non posé en secret d'environnement** (prix en base, ADR-0033) ; variable lue seulement si présente dans l'environnement du serveur. Price ID Maker annuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_CLASSE_MONTHLY` | **Non posé en secret d'environnement** (prix en base, ADR-0033) ; variable lue seulement si présente dans l'environnement du serveur. Price ID Classe & Pro mensuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
| `NUXT_STRIPE_PRICE_CLASSE_YEARLY` | **Non posé en secret d'environnement** (prix en base, ADR-0033) ; variable lue seulement si présente dans l'environnement du serveur. Price ID Classe & Pro annuel — **secours initial** tant que le propriétaire n'a rien sélectionné dans Administration → Plans & prix (dropdowns depuis l'API Stripe, ADR-0033) ; ensuite la base fait foi. Sert aussi au mapping webhook des anciens abonnements | Dashboard Stripe → Produits |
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

**Procédure de test réel** : poser les secrets dans l'environnement GitHub cible, lancer le pipeline manuel de cet environnement, créer un compte,
dashboard → Mon abonnement → Passer à Maker, payer avec la carte de test
Stripe `4242 4242 4242 4242` (date future, CVC libre), vérifier le retour
`/paiement/succes`, le plan Maker dans le dashboard, la facture Abby par
email et son PDF dans l'onglet Factures, puis annuler via le portail Stripe
et rembourser depuis le dashboard Stripe pour contrôler l'avoir Abby.
Essais Abby avec une entreprise Abby en mode test (pas de clé test séparée).

### Canal vocal de classe (SPEC-82 / ADR-0039)

Voix WebRTC en maillage, signalisation par le serveur de l'app,
strictement optionnel, aucun enregistrement. Sans aucune variable :
STUN public par défaut, voix directe entre navigateurs (même réseau
et NAT favorables). Le **relais TURN** (vrai serveur relais de voix,
NAT symétrique / réseaux d'école filtrés) demande un serveur coturn
hébergé par Nicolas (VPS ou service managé, UDP/TCP 3478, TLS 5349)
puis ces variables en secrets d'environnement GitHub, à mapper aussi
dans les workflows de déploiement (copie par Nicolas) :

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `NUXT_VOICE_STUN_URLS` | Serveurs STUN séparés par des virgules ; défaut `stun:stun.l.google.com:19302` ; `none` = aucun STUN externe (réseau local uniquement) | STUN auto-hébergé ou choix explicite |
| `NUXT_VOICE_TURN_URLS` | URL du relais TURN, ex. `turn:turn.exemple.fr:3478,turns:turn.exemple.fr:5349` | Serveur coturn hébergé par Nicolas |
| `NUXT_VOICE_TURN_USERNAME` | Utilisateur TURN (remis uniquement aux participants autorisés à la jonction) | Configuration coturn |
| `NUXT_VOICE_TURN_CREDENTIAL` | Mot de passe TURN associé (secret) | Configuration coturn |

TURN incomplet = ignoré proprement, la fenêtre vocale indique
« relais non configuré ». Ces quatre clés sont dans la liste blanche
runtime (`server/utils/runtimeEnv.ts` et
`scripts/generate-runtime-env.mjs`) ; tant que les workflows ne les
mappent pas depuis les secrets, elles sont simplement absentes du
`.env` généré et le vocal fonctionne en direct STUN.


### IA Gemini (SPEC-85)

Même règle : secret GitHub d'environnement, `.env` généré par le
pipeline, clé côté serveur uniquement (jamais exposée au navigateur,
jamais journalisée). Sans cette variable, la recherche Gemini répond
503 proprement et l'interface retombe sur l'IA locale si prête, sinon
les mots-clés ; le déploiement n'est pas bloqué.

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `NUXT_GEMINI_API_KEY` | Clé API Gemini (Google AI Studio), modèle `gemini-3.5-flash-lite` en dur dans le code, API Interactions en streaming | Google AI Studio → API keys ; **à créer en secret d'environnement GitHub du même nom dans `staging` et dans `production`** (même clé ou deux clés distinctes), puis copier les workflows `ci/deploy-*.yml` à jour dans `.github/workflows/` et relancer le pipeline manuel de l'environnement |
| `NUXT_AWS_ACCESS_KEY_ID` | Clé d'accès de l'utilisateur IAM admin Cognito (SPEC-86 : groupes de rôles, API signée SigV4 côté serveur) | Console AWS → IAM → utilisateur dédié par environnement, politique minimale `cognito-idp:CreateGroup`/`AdminAddUserToGroup`/`AdminRemoveUserFromGroup` sur l'ARN du pool de l'environnement, région = préfixe de l'identifiant du pool (production `eu-north-1`, SPEC-86) ; **secret d'environnement GitHub du même nom dans `staging` et `production`** |
| `NUXT_AWS_SECRET_ACCESS_KEY` | Secret de la même clé IAM, jamais journalisé ni exposé au navigateur | Même utilisateur IAM ; sans ces deux variables, désignation/révocation de rôle répondent 503 explicite, déploiement non bloqué |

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
