---
id: "SPEC-89"
titre: "Navigation — chaque onglet du dashboard est une page distincte, connexion déjà connecté redirige selon l’arrivée"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# Navigation dashboard par pages et connexion déjà connecté

## Contexte

Demandes Nicolas du 2026-12-19 : « Dans le dashboard chaque onglet
correspond à une page distincts ce qui permet de retomber dessus
quand je rafraîchis ! Quand je vais sur la page de connexion alors
que je suis deja connecté, si on viens d'ouvrir le site on redirige
sur la home et sinon sur la page vers où l'utilisateur vas ! »

Avant : les onglets du dashboard client ([SPEC-75](75-dashboard-client.md))
étaient un état local, seules quelques arrivées utilisaient
`?onglet=…` (projets, profil, abonnement, classe, projets-classe) ;
rafraîchir revenait à la Vue d'ensemble et l'historique ne traversait
pas les onglets. La page de connexion ([SPEC-74](74-comptes-cognito-mfa.md))
affichait le formulaire même avec une session active.

## Objectifs

- Chaque onglet du dashboard a sa propre URL, le rafraîchissement
  retombe sur le même onglet, la navigation avant/arrière du
  navigateur traverse les onglets visités.
- Les liens existants et les anciennes URL `?onglet=…` sont migrés
  sans casser les redirections connues (dont « Créer un projet »).
- Page de connexion visitée alors que déjà connecté : home si le
  site vient d'être ouvert sur cette page, sinon la page de
  destination de l'utilisateur. Même logique pour l'inscription.

## Description

### Pages des onglets du dashboard

| Onglet | URL canonique |
| --- | --- |
| Vue d'ensemble | `/dashboard/vue-ensemble` |
| Mes projets | `/dashboard/projets` |
| Ma classe | `/dashboard/classe` |
| Projets par classe | `/dashboard/projets-classe` |
| Mon profil | `/dashboard/profil` |
| Mon abonnement | `/dashboard/abonnement` |
| Factures | `/dashboard/factures` |
| Sécurité | `/dashboard/securite` |
| Préférences | `/dashboard/preferences` |
| Aide / Support | `/dashboard/aide` |

```mermaid
flowchart LR
  LINK["Lien d’onglet<br/>sidebar NuxtLink"] -->|push| URL["/dashboard/&lt;onglet&gt;<br/>page distincte"]
  URL -->|watch route| TAB["Onglet affiché<br/>suit l’URL"]
  REFRESH["Rafraîchissement"] --> URL
  BACK["Avant / arrière"] --> URL
  LEGACY["/dashboard?onglet=projets<br/>/dashboard, slug inconnu"] -->|replace| URL
```

- Source de vérité unique : `shared/saas/dashboardTabs.ts` (clés,
  slugs, libellés, migration des anciennes URL). La route est
  `app/pages/dashboard/[onglet].vue`, le contenu est rendu par la page
  parente `app/pages/dashboard.vue` selon le segment d'URL ; le titre
  de page suit l'onglet.
- La sidebar utilise de vrais liens (`NuxtLink`, `aria-current="page"`
  sur l'onglet courant) : clic, ouverture dans un nouvel onglet,
  copier le lien et historique fonctionnent comme des pages.
- Les actions internes qui changeaient d'onglet (« + Nouveau
  projet », « Gérer » sécurité, « Voir les offres », « Gérer ma
  classe », recherche paramètres / aide, import terminé) naviguent
  vers la page de l'onglet en `push` ; le repli « classe réservée à
  Classe & Pro » navigue en `replace` vers Mon abonnement pour ne pas
  piéger le bouton arrière.
- Canonicalisation en `replace` (pas d'entrée d'historique en plus) :
  `/dashboard`, `/dashboard/<slug inconnu>` et
  `/dashboard?onglet=…` deviennent la page canonique de l'onglet,
  autres paramètres (`plan`, `periode`) et ancre préservés.
- Liens migrés vers les URL canoniques : vignette profil (home et
  shell), « Créer un projet » de la home connectée
  (`/dashboard/projets`), tarifs (`/dashboard/abonnement?plan=…`),
  éditeur (`/dashboard/projets-classe`, `/dashboard/vue-ensemble`),
  pages de paiement, destination post-connexion par défaut
  (`/dashboard/vue-ensemble`) et présélection de plan
  (`/dashboard/abonnement?plan=…&periode=…`).
- Une destination `?redirect=` ancienne (`/dashboard?onglet=profil`)
  est migrée en `/dashboard/profil` par `safeAuthRedirect`, anti
  open-redirect inchangé.
- Jamais de cartes imbriquées : la navigation ne change ni les
  conteneurs plats d'onglet ni les cartes feuilles existantes.

### Connexion (et inscription) déjà connecté

À l'ouverture de `/connexion` ou `/inscription`, la session est
vérifiée (`/api/auth/session`, `app/composables/useConnectedAuthRedirect.ts`).
Session absente ou expirée : le formulaire s'affiche, inchangé.
Session active : redirection en `replace` selon
`connectedAuthRedirect` (`shared/saas/authRedirect.ts`), par ordre de
priorité :

1. **Destination explicite** `?redirect=` interne validée : c'est la
   page vers laquelle l'utilisateur allait, elle prime toujours
   (ancienne URL `?onglet=` migrée, destination externe rejetée).
2. **Présélection de plan** (`?plan=maker|classe_pro`) : page
   `/dashboard/abonnement?plan=…&periode=…`.
3. **Arrivée depuis une autre page du site** (navigation interne :
   page précédente Vue Router en navigation SPA, ou referrer de même
   origine en chargement complet par un vrai lien) : retour à cette
   page, l'utilisateur ne perd pas sa place.
4. **Ouverture directe du site sur la page de connexion** (aucune
   page interne précédente : saisie directe, lien externe, nouvel
   onglet) : redirection vers la home `/`.

L'inscription suit exactement la même logique : déjà connecté, pas
de formulaire de création de compte.

## Contraintes et limites

- La détection « vient d'ouvrir le site » repose sur l'absence de
  page interne précédente (historique SPA et referrer de même
  origine). Un referrer masqué par le navigateur sur une navigation
  interne par lien complet fait retomber sur la home plutôt que sur
  la page précédente ; la destination explicite, elle, est toujours
  respectée.
- Le formulaire peut être visible un instant pendant la vérification
  de session ; la redirection suit immédiatement.
- Après une déconnexion, la navigation va vers
  `/connexion?deconnecte=1` : le formulaire s'affiche normalement,
  sans rebond vers la page précédente même si la session traîne
  encore côté navigateur.
- Aucun déploiement dans ce lot : pipelines manuels de Nicolas.

## Validation

- Unitaires : `UNIT-SAAS-NAV-01` à `04` (URL distinctes, migration,
  priorités de redirection connecté, origine referrer) et
  `UNIT-SAAS-37` à `39` mis à jour.
- Composants : `COMP-SAAS-NAV-01` à `03` (connexion/inscription déjà
  connecté, sidebar en liens), tarifs et landing mis à jour.
- E2E : `E2E-SAAS-49` (chaque onglet : lien, URL, refresh,
  aria-current, avant/arrière, anciennes URL) et `E2E-SAAS-50`
  (connexion/inscription déjà connecté : direct, interne,
  destination, externe rejetée), sélecteurs d'onglets en liens et URL
  canoniques dans les parcours existants.
- Validations complètes typecheck, unitaires, composants, build, e2e
  et CI de la PR #112 ; captures jointes au rapport de livraison.

## Références

[SPEC-74](74-comptes-cognito-mfa.md) · [SPEC-75](75-dashboard-client.md) ·
[Index de la documentation](../README.md)
