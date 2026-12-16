---
id: "ADR-0024"
titre: "ADR-0024 — Nuxt 4 full-stack pour le SaaS, sur branche parallèle"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0024 — Nuxt 4 full-stack pour le SaaS, sur branche parallèle

## Contexte

ArduinoBlock Studio est une application Vue 3 + Vite 100 % front-end, déployée en
statique sur GitHub Pages ([ADR-0001](0001-application-vue-vite-typescript.md),
[ADR-0011](0011-branche-build-github-pages.md),
[ADR-0023](0023-landing-page-accueil-editor.md)). Le SaaS décidé par Nicolas le
2026-12-16 ([SPEC-73](../specifications/73-saas-vue-ensemble-plans.md)) exige un
serveur : vérification des droits, base MySQL, webhooks Stripe signés, appels
Cognito et Abby avec des secrets qui ne doivent jamais atteindre le navigateur.

## Objectifs

Choisir le socle full-stack de la branche SaaS sans casser le produit actuel, en
réutilisant Vue, Pinia et les tests existants, et en gardant l'éditeur, la
compilation WASM et Web Serial côté navigateur.

## Description

### Décision constatée

- Travail sur la branche parallèle **`feat/saas-nuxt4`** ; **`main` est gelée**
  pendant le chantier et rien n'est publié sur `gh-pages` depuis cette branche.
- Conversion à **Nuxt 4 + Pinia + Vitest + Playwright** : Nuxt sert la home, le
  dashboard client, l'administration et les routes serveur ; Pinia reste le gestionnaire
  d'état ([ADR-0002](0002-pinia-setup-stores.md)) ; Vitest et Playwright restent les
  outils de test ([ADR-0008](0008-tests-vitest-jsdom.md),
  [ADR-0013](0013-playwright-et-traçabilite.md)).
- **L'éditeur reste client-only** : blocs, génération C++, compilation AVR
  WebAssembly et téléversement Web Serial s'exécutent dans le navigateur, comme
  aujourd'hui ; le serveur ne compile pas et ne parle pas à la carte Arduino.
- Les droits (plan, rôles, propriété des projets) sont **vérifiés côté serveur**
  dans les routes Nuxt ; le navigateur n'est jamais la source de vérité.
- Lot 1 = branche + specs/ADR (SPEC-73 à SPEC-78, ADR-0024 à ADR-0029) + squelette
  Nuxt 4 seulement. Cognito, Stripe, Abby, MySQL et le déploiement réels sont des
  lots ultérieurs.
- La home réellement en ligne est la source de vérité visuelle (hero « Vos idées
  prennent vie sur Arduino. », sélecteur de thème, navigation
  Fonctionnalités/Documentation, bandeau « Éditeur gratuit / Offres à venir ») ;
  visuels exacts du produit uniquement, aucun visuel générique.

### Conséquences

- À terme, sur cette branche, Nuxt 4 full-stack **remplace** le couple Vue/Vite
  statique et le routage par `pathname` de
  [ADR-0023](0023-landing-page-accueil-editor.md) ; `main` et GitHub Pages
  continuent de servir le produit actuel tant que Nicolas n'a pas décidé la
  bascule.
- Un serveur Node devient nécessaire en production : site Alwaysdata dédié
  ([ADR-0028](0028-deploiement-alwaysdata-output-racine.md)).
- Les invariants du produit (arbre de blocs, génération pure, simulateur
  pédagogique) restent inchangés ; la conversion ne doit pas les réécrire.
- Le squelette du lot 1 ne prouve ni les comptes, ni les paiements, ni le
  déploiement : ces lots auront leurs propres validations.

### Autres options

- Garder Vue/Vite statique et ajouter un backend séparé (API autonome) : écarté —
  deux déploiements, CORS et partage de types à maintenir, alors que Nuxt couvre
  pages et routes serveur dans le même projet Vue.
- Rester en statique avec des services tiers seuls (Cognito hébergé, liens de
  paiement) : écarté — impossible de vérifier les droits, de stocker les projets
  cloud et de traiter les webhooks signés sans serveur à nous.
- Réécrire dans un autre framework : écarté — le produit, les blocs et les tests
  sont en Vue/Pinia ; la conversion Nuxt les réutilise.

## Contraintes et limites

Cette ADR vaut pour la branche `feat/saas-nuxt4` ; elle ne modifie ni `main` ni le
déploiement GitHub Pages actuel. Les versions exactes de Nuxt/Pinia/Vitest/
Playwright seront celles du squelette du lot 1 et de son lockfile, pas celles
supposées ici.

## Validation

Lot 1 : squelette Nuxt 4. Adaptation complète (2026-12-16) : migration réelle en `app/`/`shared/`/`server/`, pages natives, alias `~/` et `#shared`, suppression de l'ancien socle Vite ; typecheck, tests unitaires/composants et e2e smoke+landing+docs+loading verts, home conforme à la home en ligne. Lots ultérieurs : chaque capacité serveur
(comptes, données, paiements, déploiement) validée par ses propres tests Vitest et
Playwright avant annonce.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-68 — Landing page](../specifications/68-landing-page.md) ·
[ADR-0001 — Vue/Vite/TypeScript](0001-application-vue-vite-typescript.md) ·
[ADR-0002 — Stores Pinia](0002-pinia-setup-stores.md) ·
[ADR-0023 — Landing en racine, éditeur sur /editor](0023-landing-page-accueil-editor.md) ·
[ADR-0028 — Déploiement Alwaysdata](0028-deploiement-alwaysdata-output-racine.md)
