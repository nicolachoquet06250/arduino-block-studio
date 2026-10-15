---
id: "TEST-U227"
titre: "Exigence de test — component: switching symbol data type updates the value control without replacing styling"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-16"
---

# Exigence de test — component: switching symbol data type updates the value control without replacing styling

## Contexte

ArduinoBlock Studio doit afficher un contrôle de saisie correspondant au type de valeur dans les variables, constantes, comparaisons, paramètres et retours.

## Objectifs

Le changement de type rafraîchit le contrôle sans modification de présentation.

## Description

### Exigence vérifiable

**TEST-U227** doit satisfaire le résultat attendu, sans changer le design de l'application ni perdre les valeurs persistées. Les types des références sont résolus à partir de leurs déclarations, et les champs non typés restent numériques.

### Scénario de test

- Fichier de test : [`tests/components/valueEditors.test.ts`](../../tests/components/valueEditors.test.ts)
- Nom / identification : `component: switching symbol data type updates the value control without replacing styling`
- Préconditions : stores et workspace isolés ou navigateur Chromium initialisé selon la suite.
- Résultat attendu : Le changement de type rafraîchit le contrôle sans modification de présentation.

### Traçabilité

Le scénario est associé à [SPEC-47](../specifications/47-editeurs-valeurs-types.md) et reste exécuté dans la CI avant publication.

## Contraintes et limites

Les valeurs bool sont enregistrées sous forme numérique 0/1 ; les caractères sous forme de codes ASCII imprimables. Les bornes numériques suivent une référence Arduino AVR, sans préjuger d'une cible différente.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/47-editeurs-valeurs-types.md) · [Test](../../tests/components/valueEditors.test.ts) · [Registre](README.md)
