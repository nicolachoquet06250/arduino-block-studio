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
La maquette validée reprend le thème sombre de l'application et n'utilise que des visuels
réels : le logo officiel et une capture de l'éditeur.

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
- La page reprend fidèlement la maquette validée : navigation avec le logo, hero
  « Programmez un Arduino sans écrire une ligne de code. », bandeau de chiffres
  (70+ blocs, 0 installation, ~1 s de compilation, Uno R3), trois étapes
  (assembler, compiler, téléverser), trois cartes fonctionnalités (éditeur par blocs,
  simulateur, matériel), une section dédiée à l'éditeur de câblage (entre les
  fonctionnalités et les tarifs : c'est une fonctionnalité du produit, présentée avant
  l'offre commerciale), trois offres tarifaires (Découverte 0 €, Maker 9 €/mois,
  Classe & Pro 19 €/mois — tarifs proposés, non contractuels), appel final et pied de page.
- Les boutons « Essayer gratuitement » (navigation, hero, appel final) et
  « Lancer l'éditeur » sont de vrais liens `<a href>` vers `base + 'editor/'`.
  Le lien « Voir le simulateur » pointe aussi vers l'éditeur, où vit le simulateur.
- Le logo affiché est le fichier existant `public/brand/logo-complet.webp`, présenté dans
  un badge clair comme sur la maquette. La capture du hero est une vraie capture de
  l'application, copiée sous `public/landing/editor-screenshot.png` et légendée
  « Capture réelle de l'application ». Aucune image générée par IA n'est utilisée.
- Le style reprend le thème sombre de l'application (fond bleu nuit, accents turquoise
  `#14b8a6` et ambre `#f59e0b`, grille pointillée discrète), en CSS Module du composant,
  sans Tailwind. L'aperçu du hero est rétrécissable : entre 1101 et 1503 px, il absorbe
  la place manquante au lieu de déborder horizontalement (revue Codex PR #106). Sur écran
  étroit (≤ 1100 px), le hero s'empile et la navigation textuelle se masque. En mobile
  (≤ 640 px), les boutons d'action sont réduits à des zones tactiles d'environ 44 px de
  haut au lieu des grands boutons desktop. Le texte de la fausse barre d'adresse du
  cadre navigateur du hero reste sur une seule ligne, croppé en ellipsis quand le cadre
  rétrécit. La liste de confiance sous « Voir le simulateur » affiche : sans
  installation, Arduino Uno R3, compilation et installation du programme.
- La section éditeur de câblage décrit la fonctionnalité telle qu'elle existe :
  commutateur Blocs / Câblage en haut au centre de l'éditeur, carte Arduino Uno R3 et
  composants reliés par des fils colorés, catalogue de huit types de périphériques
  (LED + résistance 220 Ω, bouton poussoir, servomoteur, buzzer, potentiomètre,
  capteur ultrasonique HC-SR04, matrice LED MAX7219, afficheur LCD I²C), bouton
  « Récupérer depuis les blocs » qui génère le schéma depuis le programme, inspecteur
  pour renommer/déplacer/rebrancher, vérification (broches partagées, D0/D1 USB,
  incompatibilités blocs/câblage) et export SVG. Elle précise honnêtement que le
  schéma est logique uniquement. Sa capture est une vraie capture de l'application
  (`public/landing/wiring-screenshot.png`, légendée « Capture réelle de
  l'application »), dans le même cadre navigateur que le hero (barre d'adresse sur une
  ligne, croppée en ellipsis), et son bouton « Essayer l'éditeur de câblage » renvoie
  vers `base + 'editor/?mode=wiring'` : à l'arrivée, l'éditeur sélectionne d'emblée le
  mode câblage (commutateur en position Câblage, vue câblage affichée), sans clic
  supplémentaire. Le paramètre `mode` reprend le nom interne du mode (`'blocks'` /
  `'wiring'` dans `App.vue`) ; sans paramètre ou avec une valeur inconnue, l'éditeur
  s'ouvre en mode Blocs comme avant, et les autres boutons de la landing gardent leur
  lien `base + 'editor/'` sans paramètre. En écran étroit, la section s'empile comme
  le hero.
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
