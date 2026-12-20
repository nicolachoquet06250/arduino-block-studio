---
id: "SPEC-68"
titre: "Landing page commerciale, page d'accueil du site"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-20"
---

# Landing page commerciale, page d'accueil du site

## Contexte

ArduinoBlock Studio n'avait pas de page d'accueil : la racine du site ouvrait directement
l'éditeur. Pour commercialiser la plateforme sous forme de SaaS, il faut une page qui
présente le produit, ses fonctionnalités et ses offres, et qui renvoie vers l'éditeur.
Les maquettes validées déclinent la même page en clair et en sombre, sur ordinateur, tablette et mobile.

## Objectifs

Servir la landing page sur la racine du site, déplacer l'éditeur sur `/editor`, et faire
pointer tous les appels à l'action vers l'éditeur, sans alourdir le bundle initial de
l'éditeur et sans casser les routes `/docs` ni le déploiement GitHub Pages.

## Description

### Comportement

- La racine du site (base seule, avec ou sans slash final) sert `LandingPage.vue`, chargée
  en lazy comme `DocsPage.vue` ; le bundle initial de l'éditeur ne grossit pas.
- `base + 'editor'` et `base + 'editor/'` servent l'éditeur actuel (`App`) ; `base + 'docs'`
  sert la documentation, inchangé ; tout autre chemin retombe sur la landing page.
- Le hero « Vos idées prennent vie sur Arduino. » présente les blocs, la simulation et
  la programmation de la carte. Il combine une capture réelle de l’éditeur et une
  illustration décorative de carte Arduino et de LED.
- « Fonctionnalités » pointe vers la section « Des blocs au circuit » de la même page.
  « Documentation » ouvre `/docs/`. Aucune mention « sans compte » sur la home
  (demande Nicolas 2026-12-17, hero et FAQ tarifs compris).
- « Essayer gratuitement » d'en-tête : déconnecté, il pointe vers `/connexion` ;
  connecté, il se transforme en vignette profil/déconnexion identique aux autres
  pages (display name vers Mon profil, icône SVG déconnexion à droite).
  La largeur de la vignette est adaptative (demande Nicolas 2026-12-20) :
  elle prend la place disponible dans l'en-tête sans jamais la dépasser
  (plafond desktop 280 px), le pseudo passe en ellipsis à l'intérieur
  (titre = pseudo entier) et la déconnexion reste toujours visible et
  cliquable ; aucun dépassement horizontal, même à 320 px avec un pseudo
  très long.
  Le bouton « Essayer gratuitement » dans la page ouvre la démo de l'éditeur
  `/editor/?demo=1` (blocs et câblage utilisables, compilation et
  téléversement désactivés, aucun cloud). Connecté (demande Nicolas
  2026-12-18, « Mais pas en mode déconnecté »), ce bouton devient
  « Créer un projet » et mène au formulaire de création existant du
  dashboard, `/dashboard?onglet=projets` (onglet Mes projets, même flux
  que « + Nouveau projet » de la Vue d'ensemble), et le lien hero
  « Voir le câblage » disparaît. L'état connecté vient de
  `/api/auth/session` après montage, comme la vignette d'en-tête et le
  plan actuel des tarifs : rendu SSR déconnecté, bascule client sans
  erreur d'hydratation. Les boutons sont compacts, avec
  une zone interactive d’au moins 44 px de haut.
- La section « Visualisez vos branchements » montre la capture réelle du câblage, en relief
  avec une légère inclinaison inverse à celle du hero. Les deux liens de câblage
  (« Voir le câblage » déconnecté uniquement, « Ouvrir l’éditeur de
  câblage » dans les deux modes — non mentionné par Nicolas, conservé
  tel quel) ouvrent
  `/editor/?demo=1&mode=wiring`, entrée directe dans la partie câblage de la démo.
  Déconnecté, tout accès éditeur est la démo ; connecté, les droits du plan
  s'appliquent ([ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md)). La disposition sur tablette
  et mobile est verticale ; sur mobile, un menu repliable donne accès aux mêmes liens.
- Le sélecteur de thème a trois crans illustrés en SVG : Clair (soleil) à gauche,
  Système (écran, choix par défaut) au centre et Sombre (lune) à droite. Les trois
  options sont nommées pour les lecteurs d’écran et utilisables au clavier ou au toucher.
  Le carré glisse vers le nouveau cran en 180 ms, sans retarder le thème appliqué.
  Avec `prefers-reduced-motion: reduce`, le carré se repositionne immédiatement.
  En mode Système, le thème suit `prefers-color-scheme` en direct sans déplacer le carré.
  En mobile (≤ 800 px, demande Nicolas 2026-12-20), le sélecteur quitte
  l'en-tête pour le menu burger (ligne « Thème » plate, séparateur, pas de
  carte imbriquée) ; en desktop il reste dans l'en-tête, inchangé. Les
  deux instances partagent le même modèle et restent synchronisées, une
  seule est visible (l'autre en `display: none`, hors arbre
  d'accessibilité). Clair et Sombre sont mémorisés localement pour la landing uniquement.
  Revenir à Système supprime cette préférence. Si le navigateur refuse le stockage,
  le choix fonctionne pour la visite en cours. Aucun compte n’est requis.
- Le bandeau « Éditeur gratuit … Abonnements » entre la section
  branchements et les tarifs est supprimé (demande Nicolas
  2026-12-18) ; la section prix elle-même est inchangée.
- Les liens internes qui supposaient que la racine était l'éditeur sont mis à jour :
  `editorHref` (`app/services/docsCatalog.ts`) vaut désormais `base + 'editor/'`, donc
  les liens « Éditeur » de `DocsPage.vue` renvoient vers `/editor`. Le bouton
  « Éditeur 2D complet » du panneau VR vise aussi `/editor/` à côté de la base VR
  (`vr/app/editorUrl.ts`, `VITE_EDITOR_URL` prioritaire si définie).
- Les métadonnées sociales suivent le déménagement : la racine porte les métadonnées de
  la landing (`landingSocialMetadata`), `/editor/` celles de l'éditeur
  (`editorSocialMetadata`, URL canonique `…/arduino-block-studio/editor/`).

### Données et règles métier

- Les tarifs affichés sont des propositions commerciales ; ils ne déclenchent aucun
  paiement et ne sont reliés à aucun système d'abonnement.
- Les captures `public/landing/editor-screenshot.png` et
  `public/landing/wiring-screenshot.png` sont des actifs statiques versionnés ;
  toute évolution visible de l'éditeur qui rendrait une capture trompeuse doit
  s'accompagner de sa mise à jour.

### Erreurs et cas limites

- Un chemin inconnu sert la landing page (retombée SPA via `dist/404.html`, comme avant
  pour l'éditeur) ; la page 404 conserve ses métadonnées `noindex`.
- Si la capture ou le logo est absent du build, la page reste lisible : les images
  portent un texte alternatif et le contenu textuel ne dépend pas d'elles.

## Contraintes et limites

Le routage reste par `pathname` dans `app/app.vue`, sans vue-router, en suivant le
pattern `/docs`. Le plugin Vite `staticDocsRoutes` émet en plus `dist/editor/index.html`
pour que `/editor/` fonctionne en accès direct sur GitHub Pages. La branche `gh-pages`
publie `dist/` tel que construit ; aucune réécriture serveur n'est disponible.

## Validation

Tests composants (`tests/components/landingPage.test.ts`) : titre, logo, capture, et
surtout les `href` des appels à l'action vers `/editor`. Test E2E
(`tests/e2e/landing.spec.ts`) : métadonnées Open Graph de la racine et de `/editor/`,
rendu de la landing, clic vers l'éditeur. Les specs E2E existantes naviguent désormais
vers `editor/` au lieu de `/`. Commandes : `test:requirements:check`, `typecheck`,
`test:components`, `test:coverage`, `build` et E2E.

## Références

[`LandingPage.vue`](../../app/pages/index.vue) · [`main.ts`](../../app/app.vue) · [`docsCatalog.ts`](../../app/services/docsCatalog.ts) · [`socialMetadata.ts`](../../shared/services/socialMetadata.ts) · [`vite.config.ts`](../../vite.config.ts) · [ADR-0023](../adr/0023-landing-page-accueil-editor.md) · [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts) · [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
