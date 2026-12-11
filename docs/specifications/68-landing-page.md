---
id: "SPEC-68"
titre: "Landing page commerciale, page d'accueil du site"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-11"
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
  « Documentation » ouvre `/docs/`. « Essayer gratuitement » et « Éditeur gratuit »
  ouvrent `/editor/`. Les boutons « Essayer gratuitement » sont compacts, avec
  une zone interactive d’au moins 44 px de haut.
- La section « Visualisez vos branchements » montre la capture réelle du câblage, en relief
  avec une légère inclinaison inverse à celle du hero. Les deux liens de câblage ouvrent
  `/editor/?mode=wiring` directement dans le mode correspondant. La disposition sur tablette
  et mobile est verticale ; sur mobile, un menu repliable donne accès aux mêmes liens.
- Le sélecteur de thème a trois crans illustrés en SVG : Clair (soleil) à gauche,
  Système (écran, choix par défaut) au centre et Sombre (lune) à droite. Les trois
  options sont nommées pour les lecteurs d’écran et utilisables au clavier ou au toucher.
  Le carré glisse vers le nouveau cran en 180 ms, sans retarder le thème appliqué.
  Avec `prefers-reduced-motion: reduce`, le carré se repositionne immédiatement.
  En mode Système, le thème suit `prefers-color-scheme` en direct sans déplacer le carré.
  Clair et Sombre sont mémorisés localement pour la landing uniquement.
  Revenir à Système supprime cette préférence. Si le navigateur refuse le stockage,
  le choix fonctionne pour la visite en cours. Aucun compte n’est requis.
- La dernière section distingue l’éditeur gratuit des « Offres à venir ». Elle ne présente
  ni tarif contractuel, ni abonnement disponible, ni bouton de paiement.
- Les liens internes qui supposaient que la racine était l'éditeur sont mis à jour :
  `editorHref` (`src/services/docsCatalog.ts`) vaut désormais `base + 'editor/'`, donc
  les liens « Éditeur » de `DocsPage.vue` renvoient vers `/editor`. Le bouton
  « Éditeur 2D complet » du panneau VR vise aussi `/editor/` à côté de la base VR
  (`vr/src/editorUrl.ts`, `VITE_EDITOR_URL` prioritaire si définie).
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

Le routage reste par `pathname` dans `src/main.ts`, sans vue-router, en suivant le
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

[`LandingPage.vue`](../../src/components/LandingPage.vue) · [`main.ts`](../../src/main.ts) · [`docsCatalog.ts`](../../src/services/docsCatalog.ts) · [`socialMetadata.ts`](../../src/services/socialMetadata.ts) · [`vite.config.ts`](../../vite.config.ts) · [ADR-0023](../adr/0023-landing-page-accueil-editor.md) · [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts) · [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
