---
id: "UNIT-FN-22"
titre: "Exigence de test — emits blueprint parameter names in function signatures and nested return expressions after rename"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — emits blueprint parameter names in function signatures and nested return expressions after rename

## Contexte

Garantir que les paramètres des fonctions conservent leur nom blueprint lisible dans le C++ généré.

## Objectifs

Contrôler : emits blueprint parameter names in function signatures and nested return expressions after rename.

## Description

### Exigence vérifiable

Les références de paramètres restent liées par ID dans le programme mais le C++ généré doit utiliser le nom déclaré pour la signature et les expressions. Les noms sont valides pour C++/Arduino, et un renommage doit se refléter automatiquement sans casser le lien.

### Implémentation du test

- Fichier de test : [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- Nom / identification : `emits blueprint parameter names in function signatures and nested return expressions after rename`
- Classification : Vitest / unité
- Préconditions : fonctions utilisateur avec déclarations Param et références.
- Résultat attendu : les assertions du scénario sont satisfaites.

### Traçabilité

Voir [SPEC-43](../specifications/43-param.md), [SPEC-44](../specifications/44-param-en-valeur.md) et [ADR-0017](../adr/0017-fonctions-et-parametres.md).

## Contraintes et limites

Validation sur le C++ généré, sans exécution sur une carte physique.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts) · [Index des exigences](README.md)
