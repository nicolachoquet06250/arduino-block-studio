---
id: "SPEC-73"
titre: "SaaS ArduinoBlock Studio — vue d'ensemble, plans et cœur gratuit"
type: "specification"
statut: "proposé"
mise_a_jour: "2026-12-17"
---

# SaaS ArduinoBlock Studio — vue d'ensemble, plans et cœur gratuit

## Contexte

ArduinoBlock Studio est aujourd'hui une application 100 % front-end (Vue 3 + Vite,
déployée en statique sur GitHub Pages, voir [SPEC-68](68-landing-page.md) et
[ADR-0023](../adr/0023-landing-page-accueil-editor.md)). Nicolas a décidé le
2026-12-16 de la monétiser en SaaS par abonnement. Le travail se fait sur la branche
parallèle `feat/saas-nuxt4` ; `main` est gelée pendant ce chantier et rien n'est
publié sur `gh-pages` depuis cette branche.

Le lot 1 comprend uniquement : la branche, les présentes spécifications et ADR
(SPEC-73 à SPEC-78, ADR-0024 à ADR-0029) et le squelette Nuxt 4. Tout le reste —
comptes Cognito réels, base MySQL, Stripe, Abby, déploiement Alwaysdata — est
**proposé / à implémenter dans des lots ultérieurs** et n'existe pas encore.

La home réellement en ligne (hero « Vos idées prennent vie sur Arduino. », sélecteur
de thème, navigation Fonctionnalités/Documentation, bandeau « Éditeur gratuit /
Offres à venir ») est la source de vérité visuelle. Toute maquette ou page SaaS
réutilise les visuels exacts du produit (logo réel, rendu réel des blocs, captures
réelles) ; aucun visuel générique de type SaaS n'est admis.

## Objectifs

- Définir le périmètre du SaaS : ce qui reste gratuit, ce qui devient payant.
- Fixer les plans proposés dans les maquettes et leurs limites, à valider avant
  toute mise en vente réelle.
- Donner l'architecture cible commune aux specs SPEC-74 à SPEC-78 et aux ADR
  ADR-0024 à ADR-0029, pour que chaque lot ultérieur s'y rattache sans réinterpréter
  les décisions de Nicolas du 2026-12-16.

## Description

### Comportement

- **Cœur gratuit, sans compte requis** : l'éditeur de blocs, la génération du sketch
  C++, la compilation AVR en WebAssembly dans le navigateur et le téléversement
  Web Serial vers la carte restent gratuits. Ce cœur s'exécute côté navigateur
  (client-only), comme aujourd'hui.
- **Payant** : les services qui exigent un serveur et un compte — sauvegarde cloud
  des projets, historique des versions, partage, classes (espace enseignant/élèves),
  support prioritaire.
- La home publique présente les offres et renvoie vers l'inscription et l'éditeur ;
  elle ne lie **jamais** vers l'administration super admin (voir
  [SPEC-76](76-administration-super-admin.md) et
  [ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md)).
- Chaque inscrit dispose d'un dashboard client limité à ses propres données
  ([SPEC-75](75-dashboard-client.md)), strictement distinct de l'administration
  super admin ([SPEC-76](76-administration-super-admin.md)).
- Les comptes sont gérés par Amazon Cognito en région eu-west-3 (Paris), avec une
  interface maison dans le thème du produit ([SPEC-74](74-comptes-cognito-mfa.md),
  [ADR-0025](../adr/0025-cognito-eu-west-3-mfa-groupes.md)).
- Les abonnements sont encaissés par Stripe Billing, d'abord en mode test ; les
  factures légales sont émises via l'API REST Abby
  ([SPEC-77](77-abonnements-stripe-facturation-abby.md),
  [ADR-0027](../adr/0027-stripe-billing-facturation-abby.md)).
- Les données applicatives vivent dans MySQL hébergé chez Alwaysdata, accédé via
  Drizzle ([ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)) ; l'application
  Nuxt 4 full-stack est déployée sur un site Node Alwaysdata dédié
  ([SPEC-78](78-deploiement-alwaysdata.md),
  [ADR-0028](../adr/0028-deploiement-alwaysdata-output-racine.md)).

### Compte propriétaire (décision Nicolas, 2026-12-17)

Le propriétaire, reconnu par `NUXT_SAAS_OWNER_EMAIL`, ne paie pas son propre
service : à chaque connexion, il reçoit automatiquement le plan le plus élevé
(Classe & Pro) en **abonnement interne gratuit** (`billingPeriod: interne`,
aucun identifiant Stripe, aucune facture Abby), de façon idempotente. Aucune
limite de plan ne lui est appliquée côté serveur (projets cloud, classes,
partage, historique), même si les plafonds du plan sont modifiés en base ; le
dashboard affiche « propriétaire, abonnement interne gratuit, sans limites »
sans bouton de paiement ni portail Stripe, et les routes checkout/portail lui
sont refusées. L'abonnement interne est exclu du MRR et des compteurs
d'abonnements payants de l'administration. Si le propriétaire avait déjà un
abonnement Stripe réel, celui-ci n'est **pas écrasé** : il reste la source de
vérité tant qu'il existe, les limites restant contournées pour le
propriétaire. Les super admins désignés non propriétaires ne bénéficient pas
de ce plan interne. La reconnaissance propriétaire repose sur la ligne
`super_admins` non révoquée (`role = 'proprietaire'` ou `is_owner` vrai,
indépendamment du type renvoyé par le driver MySQL) ou sur l'email
propriétaire normalisé ; tous les endpoints qui exposent le plan
(`/api/auth/session`, `/api/me/overview`, `/api/me/subscription`) appliquent
le même override Classe & Pro, donc le sous-titre du dashboard affiche
« Plan Classe & Pro · propriétaire ». Un identifiant Stripe résiduel sur un
abonnement Découverte ou annulé ne bloque pas la bascule interne ; seul un
plan payant Stripe actif du propriétaire est préservé. L'écran
« Mon abonnement » garde en état propriétaire l'apparence du visuel de
référence (toggle Mensuel/Annuel, trois cartes d'offres avec Classe & Pro
mise en avant « Plan actuel — propriétaire », note et lien), sans bouton
payer ni portail Stripe.

### Architecture cible (proposée, lots ultérieurs)

```mermaid
flowchart TB
    subgraph Navigateur
        HOME["Home publique<br/>(visuels exacts du produit)"]
        EDITOR["Éditeur de blocs client-only<br/>compilation WASM + Web Serial"]
        DASH["Dashboard client<br/>(ses propres données)"]
        ADMIN["Administration super admin<br/>(jamais liée depuis la home)"]
    end
    subgraph Serveur["Nuxt 4 full-stack (Alwaysdata, site Node dédié)"]
        API["Routes serveur Nuxt<br/>vérification des droits côté serveur"]
    end
    COGNITO["Amazon Cognito eu-west-3<br/>identité, MFA TOTP, groupes"]
    MYSQL[("MySQL Alwaysdata<br/>via Drizzle")]
    STRIPE["Stripe Billing (mode test d'abord)<br/>Checkout hébergé, portail client, webhooks signés"]
    ABBY["API REST Abby<br/>factures légales, avoirs, PDF"]

    HOME --> EDITOR
    HOME --> DASH
    DASH --> API
    ADMIN --> API
    EDITOR --> API
    API --> COGNITO
    API --> MYSQL
    API --> STRIPE
    STRIPE -->|"webhook invoice.paid signé"| API
    API --> ABBY
```

### Données et règles métier

Plans des maquettes (proposés, aucun paiement réel au lot 1) :

| Plan | Mensuel | Annuel (−20 %) | Public visé |
|---|---|---|---|
| Découverte | 0 € | 0 € | Découverte, usage occasionnel |
| Maker | 9 €/mois | 7,20 €/mois facturé annuellement | Maker régulier |
| Classe & Pro | 19 €/mois | 15,20 €/mois facturé annuellement | Enseignants, classes, pros |

- Un essai gratuit de 14 jours des plans payants est **envisagé** (à confirmer
  avant implémentation, notamment carte requise ou non à l'inscription à l'essai).
- Répartition gratuit/payant proposée, à valider par Nicolas avant le lot
  abonnements :

| Capacité | Découverte | Maker | Classe & Pro |
|---|---|---|---|
| Éditeur, compilation WASM, téléversement Web Serial | Oui | Oui | Oui |
| Projets cloud | Limité (plafond à fixer) | Étendu | Étendu |
| Historique des versions | Non ou très limité | Oui | Oui |
| Partage de projets | Non ou lecture seule | Oui | Oui |
| Ma classe (élèves, devoirs) | Non | Non | Oui |
| Support | Communautaire | Prioritaire | Prioritaire |

  Les plafonds chiffrés (nombre de projets, profondeur d'historique, taille des
  classes) ne sont pas encore arrêtés : ils seront fixés dans le lot abonnements et
  reportés ici ; aucun chiffre des maquettes n'est contractuel.
- Le plan effectif d'un utilisateur est déterminé côté serveur à partir de son
  abonnement en base (voir le modèle de données complet dans
  [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)), jamais à partir d'une
  valeur envoyée par le navigateur.
- En cas d'expiration ou d'annulation d'un abonnement payant, l'utilisateur retombe
  sur Découverte : le cœur gratuit reste accessible et ses projets cloud ne sont pas
  supprimés d'office (règles de rétention à préciser dans le lot abonnements).

### Erreurs et cas limites

- Un visiteur déconnecté ouvre systématiquement l'éditeur en mode démo
  (blocs, câblage, simulateur ; compilation, téléversement, cloud et import
  .ino/.hex désactivés, demande Nicolas 2026-12-17, [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md)).
  Connecté, les droits suivent le plan réel : Découverte compile/téléverse
  avec cloud limité, Maker ajoute cloud illimité, import .ino/.hex et
  partage, Classe & Pro ajoute les classes, propriétaire illimité.
- Si un service payant (Cognito, MySQL, Stripe, Abby) est indisponible, la home et
  l'éditeur démo doivent rester utilisables ; seuls les écrans de compte sont
  dégradés, avec un message explicite. Session injoignable : démo fermée par
  défaut jusqu'à preuve de connexion.
- Les prix affichés tant que Stripe est en mode test ne déclenchent aucun paiement
  réel et doivent être présentés comme des offres à venir, comme le bandeau actuel
  « Éditeur gratuit / Offres à venir ».

### Prix TTC et essai paramétrés par le propriétaire (2026-12-17, ADR-0031)

Les prix TTC des plans payants et le nombre de jours d'essai se règlent dans
l'administration (propriétaire uniquement) et sont persistés en base
(`plans`, `platform_settings`). Priorité : base > variables d'environnement
> valeurs proposées ci-dessus, qui ne sont plus que le secours initial.
Home, `/abonnements`, dashboard et Checkout Stripe lisent le même réglage
(`/api/pricing`, prix Stripe dynamique TTC) ; un abonnement en cours
conserve son prix jusqu'à un changement d'offre ou une nouvelle
souscription. Détail : [ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md).

### Home/tarifs connectée, essai unique, comparatif fusionné (2026-12-18, ADR-0035)

Nav connectée sans lien « Mon espace » (vignette pseudo, home,
`/abonnements`, dashboard/admin) ; bouton du plan en cours désactivé
dans les cartes prix (« Plan actuel », propriétaire inclus) ; essai
gratuit unique par compte, consommé dès l'activation et jamais
redonné au changement de plan payant, à l'annulation anticipée ou au
retour après annulation ; comparatif détaillé fusionné dans les
cartes, fonctionnalités dérivées des plafonds/droits réels exposés
par `/api/pricing` (Découverte : 3 projets cloud, historique
5 versions ; Maker : historique illimité, support prioritaire).

## Contraintes et limites

- Lot 1 = branche `feat/saas-nuxt4` + specs/ADR + squelette Nuxt 4. **Adaptation complète réalisée ensuite (2026-12-16)** : code migré en structure Nuxt 4 idiomatique (`app/` pages/composants/stores/composables/services/assets, `shared/` types+données, `server/` API), ancien socle Vite (`src/`, `index.html`, `vite.config.ts`) supprimé, landing/éditeur/docs en pages Nuxt natives. Limite connue : éditeur et docs client-only, donc métadonnées Open Graph par page posées côté client (`useSeoMeta`) et non dans le HTML serveur — portage serveur à prévoir.
  Cognito, Stripe, Abby, base de données et déploiement réels sont des lots
  ultérieurs ; rien dans cette spec ne doit être lu comme déjà implémenté.
- `main` est gelée pendant le chantier ; la branche SaaS ne publie rien sur
  `gh-pages`.
- Conversion cible : Nuxt 4 + Pinia + Vitest + Playwright
  ([ADR-0024](../adr/0024-nuxt4-full-stack-saas.md)).
- Le domaine public du SaaS (site Alwaysdata dédié) est **à choisir** ; tout nom de
  domaine cité dans les maquettes ou exemples n'est qu'un exemple.

## Validation

Au lot 1, validation documentaire : cohérence croisée SPEC-73 à SPEC-78 et
ADR-0024 à ADR-0029, frontmatter et sections conformes à
[../TEMPLATE.md](../TEMPLATE.md), index [../README.md](../README.md) à jour.
Aux lots ultérieurs : tests Vitest et Playwright couvrant le cœur gratuit sans
compte, les plafonds par plan et la retombée Découverte après annulation, avant
toute annonce de disponibilité.

## Références

[SPEC-68 — Landing page](68-landing-page.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[SPEC-78 — Déploiement Alwaysdata](78-deploiement-alwaysdata.md) ·
[ADR-0024 — Nuxt 4 full-stack](../adr/0024-nuxt4-full-stack-saas.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](../adr/0029-separation-dashboard-client-super-admin.md)


### Maquettes implémentées (2026-12-17)

À la demande de Nicolas (« maintenant implémente toutes les maquettes à
l'identique »), les quatre onglets de la maquette SaaS sont implémentés sur la
branche : home avec section prix et bascule mensuel/annuel −20 %
(`app/components/landing/PricingSection.vue`, partagée avec la page
`/abonnements`), FAQ prix (comparatif fusionné dans les cartes le 2026-12-18, ADR-0035), plan présélectionné à
travers inscription/confirmation/connexion jusqu'à « Mon abonnement » du
dashboard client, dashboard et administration super admin alignés sur la
maquette (sidebar groupée 228 px, palette slate, cartes radius 12) branchés
sur les vraies données. Le redesign des blocs n'est **pas implémenté** : il
reste en attente du choix de Nicolas entre A (Studio Pro), B (Puzzle) et
C (Circuit PCB), et l'éditeur de code graphique conserve son rendu d'origine
jusqu'à cette décision. Les données d'exemple de la maquette ne sont jamais
affichées : seuls les chiffres réels de l'API le sont.
