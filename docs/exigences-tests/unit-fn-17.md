---
id: "UNIT-FN-17"
titre: "Exigence de test — accepts parameter references from palette and existing blocks in return values"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — accepts parameter references from palette and existing blocks in return values

## Contexte

Contrôle de non-régression du bloc Param, de ses types Arduino, de l'utilisation en valeur et du bloc Return.

## Objectifs

Valider : accepts parameter references from palette and existing blocks in return values.

## Description

### Exigence vérifiable

Le scénario « accepts parameter references from palette and existing blocks in return values » doit respecter le contrat Param en définition/utilisation implicites et/ou l'absence de retour C++ redondant.

### Implémentation du test

- Fichier de test : [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- Nom / identification : `accepts parameter references from palette and existing blocks in return values`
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
