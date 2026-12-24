---
id: "AGENT-ROOT"
titre: "Consignes canoniques des agents — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Consignes canoniques des agents — ArduinoBlock Studio

## Contexte

Instructions projet communes à tous les agents de développement et orchestrateurs compatibles AGENTS.md.

## Objectifs

Délivrer des changements sûrs, typés, testés et cohérents avec la conception de l’application et sa documentation.

## Description

### Socle technique réel

- Nuxt 4 full-stack (branche `feat/saas-nuxt4`) : Vue 3.5 Composition API / `<script setup lang="ts">`, TypeScript strict, Pinia 3 **setup stores** (plugin manuel `app/plugins/pinia.ts`). Structure : `app/` (pages, composants, stores, composables, services client, assets), `shared/` (types et données partagés client/serveur, alias `#shared`), `server/` (API Nitro). Alias Nuxt `~/` = `app/`, plus d'alias `@` → `src/` (supprimé).
- CSS Modules des composants (`<style module>`) et module partagé `app/assets/css/blockColors.module.css`, plus `app/assets/css/global.css`. Ne pas ajouter Tailwind, PostCSS ou de styles utilitaires parallèles.
- Tests : Vitest 3.2.4, jsdom et `@vue/test-utils` ; couverture `@vitest/coverage-v8` **3.2.4**. Suites séparées : `tests/unit/`, `tests/components/`, `tests/e2e/` (Playwright), chaque cas relié à `docs/exigences-tests/`.
- Landing en SSR (`app/pages/index.vue`), éditeur (`app/pages/editor.vue`) et documentation (`app/pages/docs/[[...slug]].vue`) en client-only (WASM, Web Serial, catalogue Markdown) avec splash `app/spa-loading-template.html` ; API Nitro sous `server/` (`/api/health`). Lots SaaS suivants : Cognito, Stripe/Abby, MySQL/Drizzle (SPEC-73 à 78).

### Carte des responsabilités

| Besoin | Source de vérité |
|---|---|
| Schéma et types des blocs | `shared/types/blocks.ts` |
| Définition des blocs, catégories et sous-actions | `shared/data/blocks.ts` |
| 5 projets exemples | `shared/data/examples.ts` |
| Motifs et grille LED 8×8 | `shared/data/matrixPatterns.ts` |
| Création, ordre, champs et imbrication | `app/stores/workspace.ts` |
| UI, onglets, modale, notifications | `app/stores/ui.ts` |
| État et interprétation pédagogique des périphériques | `app/stores/simulator.ts` |
| Traduction en sketch Arduino C++ | `app/services/arduinoCode.ts` |
| Onglets de fonctions et signatures synchronisées | `app/components/WorkspaceCanvas.vue`, `app/stores/workspace.ts` |
| Paramètres, appels et return en simulation | `app/composables/useSimulationClock.ts`, `app/stores/simulator.ts` |
| Expressions arithmétiques typées + − × ÷ % | `app/services/operations.ts`, `app/components/ExpressionValue.vue` |
| Drag-and-drop HTML5 | `app/composables/useBlockDnD.ts` |
| Horloge de simulation | `app/composables/useSimulationClock.ts` |
| Copie et téléchargement `.ino` | `app/composables/useCodeExport.ts` |
| UI Vue / styles locaux | `app/components/*.vue` |
| Contrats fonctionnels et ADR | `docs/specifications/`, `docs/adr/` |

### Invariants non négociables

1. `Block` est un **arbre ordonné** `{ id, key, parentId, fields, children }` ; les sous-blocs sont permis dans les conteneurs Setup, Loop, Si, Sinon Si et Sinon ; seuls Setup et Loop restent exclusivement à la racine. Sinon Si et Sinon forment des chaînes contiguës `if → elseif* → else?`, avec autant de `elseif` consécutifs que nécessaire et sans bloc ordinaire intercalé. En mode Utilisation, les blocs Variable/Constante et les références de champs proposent un `select` limité aux symboles déjà initialisés du même type. Préserver `parentId` et l’ordre des enfants. Prévenir les déplacements circulaires.
2. Les valeurs de champs viennent de `blockDefinitions`. Les tableaux (grille 64 pixels) doivent être copiés, jamais partagés entre instances ou exemples.
3. En cas de nouveau bloc, aligner **types + définitions + saisie UI + code Arduino + simulateur si pertinent + tests + spec**. Ne pas déclarer une fonctionnalité matériellement simulée si elle n'existe que dans le générateur.
4. `generateArduinoCode(blocks)` est une fonction pure. Préserver `setup()` / `loop()`, les `#include` conditionnels Servo/LedControl, les noms C++ sûrs, l’échappement des chaînes et la traduction `{A0}`. Ne jamais injecter des entrées texte telles quelles en C++.
5. Le simulateur est **pédagogique** : timers JavaScript et interprétation des blocs. Ne pas le qualifier d’émulateur matériel ou de véritable exécution du code `.ino`.
6. Préserver la maquette validée : palette et familles de couleurs, espacements internes/externes, onglets et structure en trois zones. Modifier uniquement le CSS Module du bon composant et garder les tests de style.
7. Aucune modification de `node_modules/`, `.output/`, `.nuxt/`, `coverage/`, ni de retour au HTML `legacy/` : ce dernier n’existe pas sur `main`.
8. **Jamais de cartes imbriquées** (règle Nicolas, 2026-12-18, indispensable) : une carte (fond + bordure + coins arrondis) ne contient jamais une autre carte. Les conteneurs d'onglet/section sont plats (fond de page, titre, séparateurs) ; seules les cartes feuilles portent fond et bordure. Vaut aussi quand une maquette montre le contraire.
9. Toute documentation Markdown suit le frontmatter et les six sections de `docs/TEMPLATE.md`. Un fichier `docs/specifications/*.md` = une fonctionnalité ; justifier les décisions structurantes dans `docs/adr/`.

### Procédure GitHub obligatoire pour toute évolution

1. Créer une branche dédiée à la fonctionnalité ou au correctif (jamais développer directement sur `main`).
2. **Ouvrir immédiatement une Pull Request vers `main` après la création de la branche**, idéalement en brouillon pendant le développement.
3. Modifier le code, les tests pertinents et les exigences de test associées. Corriger toute erreur jusqu'à ce que les pipelines soient verts.
4. Auditer et synchroniser la documentation. Pour chaque nouveau bloc, créer sa fiche dans `docs/blocks/` et capturer des screenshots réels pour la palette et chaque mode. Pour un bloc existant, actualiser sa fiche et ses captures si nécessaire.
5. Attendre la fin de **tous** les pipelines obligatoires sur la PR et s'assurer qu'ils sont réussis.
6. Seulement lorsque tout est vert, retirer le mode brouillon puis fusionner la PR sur `main`. En cas d'erreur, corriger dans la branche et revérifier.

### Méthode de réalisation

1. Lire les specs concernées et les ADR existantes **avant** de coder. Repérer tests et appels pour mesurer l’impact.
2. Privilégier le changement minimal et cohérent dans les modules existants. Pas de duplication d’état Pinia dans un composant, pas d’effet de bord dans le générateur.
3. Ajouter ou actualiser les tests Vitest pertinents, y compris les échecs, le rendu et les cas limites. Après `mount()` et mutation de store, attendre `nextTick()` avant de vérifier le DOM.
4. Valider si l’environnement le permet, dans cet ordre : `npm install`, `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:e2e`, `npm run test:requirements:check`, `npm test`, `npm run test:coverage`, `npm run build`, `npm run agents:check`.
5. Vérifier le workflow `.github/workflows/coverage.yml` ; signaler toute commande impossible et **ne jamais inventer un succès CI ni un taux de couverture**.
6. Indiquer les fichiers changés, les critères vérifiés et les risques restants. Ne pas pousser sur `main` sauf autorisation explicite de l’utilisateur ou mandat continu confirmé.

### Orientation agents / skills

- Choisir l’agent par responsabilité : voir `docs/agents/ROUTING.md`.
- Appliquer les procédures reproductibles via `.agents/skills/*/SKILL.md`.
- Les adaptateurs outil doivent **compléter** ce fichier ; si divergence, ce référentiel commun et les contrats du code prévalent.


## Contraintes et limites

Les adaptateurs natifs ne remplacent pas les vérifications humaines ; compatibilité variable selon les versions des outils. Aucun outil externe obligatoire ni service MCP n’est supposé connecté.

## Validation

À chaque modification : vérifier les dépendances croisées, les tests impactés et les commandes standard ; `npm run agents:check` vérifie la structure des règles.

## Références

`README.md` · `docs/TEMPLATE.md` · `docs/README.md` · `docs/agents/ROUTING.md` · `nuxt.config.ts` · `vitest.config.ts`
