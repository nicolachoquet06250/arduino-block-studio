---
id: "TEST-U231"
titre: "Exigence de test — component: comparison editors follow function bool return and change dynamically to decimal or char"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-16"
---

# Exigence de test — component: comparison editors follow function bool return and change dynamically to decimal or char

## Contexte

ArduinoBlock Studio doit afficher un contrôle de saisie correspondant au type de valeur dans les variables, constantes, comparaisons, paramètres et retours.

## Objectifs

Une comparaison adapte dynamiquement le contrôle au retour bool, à un double ou à un char.

## Description

### Exigence vérifiable

**TEST-U231** doit satisfaire le résultat attendu, sans changer le design de l'application ni perdre les valeurs persistées. Les types des références sont résolus à partir de leurs déclarations, et les champs non typés restent numériques.

### Scénario de test

- Fichier de test : [`tests/components/valueEditors.test.ts`](../../tests/components/valueEditors.test.ts)
- Nom / identification : `component: comparison editors follow function bool return and change dynamically to decimal or char`
- Préconditions : stores et workspace isolés ou navigateur Chromium initialisé selon la suite.
- Résultat attendu : Une comparaison adapte dynamiquement le contrôle au retour bool, à un double ou à un char.

### Traçabilité

Le scénario est associé à [SPEC-47](../specifications/47-editeurs-valeurs-types.md) et reste exécuté dans la CI avant publication.

## Contraintes et limites

Les valeurs bool sont enregistrées sous forme numérique 0/1 ; les caractères sous forme de codes ASCII imprimables. Les bornes numériques suivent une référence Arduino AVR, sans préjuger d'une cible différente.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/47-editeurs-valeurs-types.md) · [Test](../../tests/components/valueEditors.test.ts) · [Registre](README.md)
