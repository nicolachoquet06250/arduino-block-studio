---
id: ADR-0008
titre: "ADR-0008 — Vitest, jsdom et Vue Test Utils"
type: adr
statut: adopté
mise_a_jour: "2026-12-23"
---

# ADR-0008 — Vitest, jsdom et Vue Test Utils

## Contexte

La logique Pinia et les interactions SFC nécessitent des tests isolés.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Configurer Vitest 3 avec jsdom, @vue/test-utils et `@vitest/coverage-v8` de la **même version que Vitest**. Mesurer sur demande avec `npm run test:coverage`, inclure les sources `.ts` et `.vue` non testées (`all: true`) et produire les rapports texte, HTML, LCOV et JSON résumé dans `coverage/`.

### Conséquences

Les tests montent des composants et manipulent les stores ; contrôle statique des CSS Modules. Les fichiers non testés restent visibles dans le bilan de couverture. Le rapport généré est local et ignoré par Git ; un échec de test rend la commande en échec.

### Autres options

Aucune validation visuelle pixel à pixel n’est automatisée. Les seuils de couverture ne sont pas fixés tant que le premier rapport V8 n’a pas été exécuté et examiné ; les fichiers de démarrage et les types sont exclus.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Exécuter `npm run test:unit`, `npm run test:components`, `npm test`, `npm run typecheck` et `npm run test:coverage` ; contrôler la génération de `coverage/index.html`, `coverage/lcov.info` et `coverage/coverage-summary.json`.

## Références

[vitest.config.ts](../../vitest.config.ts) · [Tests](../../tests/)
