---
id: "UNIT-FN-16"
titre: "Exigence de test — uses implicit definition mode for direct parameter blocks and use mode in nested functions"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — uses implicit definition mode for direct parameter blocks and use mode in nested functions

## Contexte

Contrôle de non-régression du bloc Param, de ses types Arduino, de l'utilisation en valeur et du bloc Return.

## Objectifs

Valider : uses implicit definition mode for direct parameter blocks and use mode in nested functions.

## Description

### Exigence vérifiable

Le scénario « uses implicit definition mode for direct parameter blocks and use mode in nested functions » doit respecter le contrat Param en définition/utilisation implicites et/ou l'absence de retour C++ redondant.

### Implémentation du test

- Fichier de test : [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- Nom / identification : `uses implicit definition mode for direct parameter blocks and use mode in nested functions`
- Classification : Vitest / unité
- Préconditions : workspace initialisé et fonctions créées selon le scénario.
- Résultat attendu : toutes les assertions réussissent.

### Traçabilité

Une exigence, un test et son code associé. Voir [SPEC-42](../specifications/42-return.md), [SPEC-43](../specifications/43-param.md) et [SPEC-44](../specifications/44-param-en-valeur.md).

## Contraintes et limites

Les tests vérifient la génération C++ et le simulateur pédagogique, sans compiler sur une carte Arduino physique.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts) · [Index des exigences](README.md)
