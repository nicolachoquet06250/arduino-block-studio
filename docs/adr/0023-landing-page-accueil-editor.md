---
id: "ADR-0023"
titre: "ADR-0023 — Landing page en racine, éditeur sur /editor, routage par pathname"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-11"
---

# ADR-0023 — Landing page en racine, éditeur sur /editor, routage par pathname

## Contexte

La racine du site servait directement l'éditeur. Pour présenter et commercialiser
ArduinoBlock Studio, la page d'accueil doit devenir une landing page, et l'éditeur doit
déménager sur une route dédiée, sans routeur client, sans réécriture serveur (GitHub
Pages ne permet pas de réécrire les URL) et sans casser `/docs`, le déploiement ni les
tests existants.

## Objectifs

Choisir le découpage des routes et le mécanisme de routage qui servent la landing en
racine et l'éditeur sur `/editor`, en gardant le site 100 % statique.

## Description

### Décision constatée

- Routage par `pathname` dans `app/app.vue`, en suivant le pattern `/docs` déjà en place,
  sans vue-router :
  - racine (base seule, avec ou sans slash final) → `LandingPage.vue` en lazy ;
  - `base + 'editor'` et `base + 'editor/'` → l'éditeur actuel (`App`) ;
  - `base + 'docs'` → `DocsPage.vue`, inchangé ;
  - tout autre chemin → landing page (retombée SPA).
- La landing est chargée en lazy comme la documentation : le bundle initial de l'éditeur
  ne grossit pas et l'éditeur ne charge pas la landing.
- `editorHref` (`app/services/docsCatalog.ts`) devient `base + 'editor/'` : les liens de
  retour vers l'éditeur depuis la documentation suivent le déménagement sans autre
  modification. Les appels à l'action de la landing sont des liens `<a href>` vers
  cette même URL.
- Le plugin Vite `staticDocsRoutes` émet en plus `dist/editor/index.html` (copie du
  gabarit avec les métadonnées de l'éditeur) pour que `/editor/` fonctionne en accès
  direct et après actualisation sur GitHub Pages ; `dist/index.html` porte désormais
  les métadonnées de la landing. `dist/404.html` reste la retombée SPA.
- Le déploiement ne change pas : le job `publish-build` publie le contenu de `dist/` sur
  `gh-pages`. `scripts/verify-pages-bundle.mjs` exige désormais `editor/index.html`,
  et le workflow vérifie `dist/index.html` et `dist/editor/index.html`.
- Les specs E2E existantes naviguent vers `editor/` au lieu de `/`, et la spec
  `E2E-DOCS-01` vérifie les métadonnées de l'éditeur sur `editor/`.

### Conséquences

- L'URL de l'éditeur change : `…/arduino-block-studio/editor` au lieu de la racine.
  Les anciens liens et favoris vers la racine atterrissent sur la landing, qui renvoie
  vers l'éditeur en un clic ; aucun contenu n'est perdu.
- La racine sert la landing : les robots d'indexation et les partages sociaux voient
  le titre et la description de la landing, l'éditeur garde ses propres métadonnées
  sur `/editor/`.
- Le manifeste PWA (`start_url: "./"`, `scope: "./"`) pointe toujours sur la racine,
  donc sur la landing : cohérent avec une page d'accueil.
- Un chemin inconnu affiche la landing au lieu de l'éditeur : c'est la retombée SPA
  choisie, documentée dans SPEC-68.

### Autres options

- Routeur client (vue-router) : écarté, le projet route déjà par `pathname` sans
  dépendance supplémentaire et les trois routes n'ont pas besoin de navigation
  programmatique partagée.
- Landing sur `/landing` et éditeur en racine : écarté par l'utilisateur — la landing
  doit être la page d'accueil, l'éditeur déménage.
- Redirection `/` → `/landing` côté Pages : impossible sans réécriture serveur sur
  GitHub Pages ; le fichier `404.html` ne peut pas servir de redirection propre.

## Contraintes et limites

Cette décision suppose que le build émet bien `dist/editor/index.html` (vérifié par
`verify-pages-bundle.mjs` et le workflow) et que GitHub Pages sert les `index.html`
des sous-dossiers. La capture de l'éditeur affichée sur la landing est un actif
statique à maintenir à jour. Les tarifs de la landing sont des propositions, sans
système de paiement derrière.

## Validation

`npm run test:requirements:check`, `npm run typecheck`, `npm run test:components`,
`npm run test:coverage`, `npm run build`, tests E2E (dont `landing.spec.ts` et
`docs.spec.ts`), et vérification des fichiers `dist/index.html` et
`dist/editor/index.html` après build.

## Références

[SPEC-68](../specifications/68-landing-page.md) · [`main.ts`](../../app/app.vue) · [`vite.config.ts`](../../vite.config.ts) · [`socialMetadata.ts`](../../shared/services/socialMetadata.ts) · [`verify-pages-bundle.mjs`](../../scripts/verify-pages-bundle.mjs) · [Workflow](../../.github/workflows/coverage.yml) · [ADR-0011](0011-branche-build-github-pages.md)
