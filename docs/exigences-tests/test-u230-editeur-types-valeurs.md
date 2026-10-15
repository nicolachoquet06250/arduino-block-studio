---
id: "TEST-U230"
titre: "Exigence de test — component: bool comparison switches only the opposite scalar operand and supports else-if"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-16"
---

# Exigence de test — component: bool comparison switches only the opposite scalar operand and supports else-if

## Contexte

ArduinoBlock Studio doit afficher un contrôle de saisie correspondant au type de valeur dans les variables, constantes, comparaisons, paramètres et retours.

## Objectifs

Dans Si et Sinon Si, l'opérande non référencé devient un switch lorsque l'autre est bool.

## Description

### Exigence vérifiable

**TEST-U230** doit satisfaire le résultat attendu, sans changer le design de l'application ni perdre les valeurs persistées. Les types des références sont résolus à partir de leurs déclarations, et les champs non typés restent numériques.

### Scénario de test

- Fichier de test : [`tests/components/valueEditors.test.ts`](../../tests/components/valueEditors.test.ts)
- Nom / identification : `component: bool comparison switches only the opposite scalar operand and supports else-if`
- Préconditions : stores et workspace isolés ou navigateur Chromium initialisé selon la suite.
- Résultat attendu : Dans Si et Sinon Si, l'opérande non référencé devient un switch lorsque l'autre est bool.

### Traçabilité

Le scénario est associé à [SPEC-47](../specifications/47-editeurs-valeurs-types.md) et reste exécuté dans la CI avant publication.

## Contraintes et limites

Les valeurs bool sont enregistrées sous forme numérique 0/1 ; les caractères sous forme de codes ASCII imprimables. Les bornes numériques suivent une référence Arduino AVR, sans préjuger d'une cible différente.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/47-editeurs-valeurs-types.md) · [Test](../../tests/components/valueEditors.test.ts) · [Registre](README.md)
