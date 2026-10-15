---
id: "TEST-U228"
titre: "Exigence de test — component: integer editor exposes byte boundaries and clamps input on change"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-16"
---

# Exigence de test — component: integer editor exposes byte boundaries and clamps input on change

## Contexte

ArduinoBlock Studio doit afficher un contrôle de saisie correspondant au type de valeur dans les variables, constantes, comparaisons, paramètres et retours.

## Objectifs

Le contrôle byte affiche min=0/max=255/step=1 et borne la saisie.

## Description

### Exigence vérifiable

**TEST-U228** doit satisfaire le résultat attendu, sans changer le design de l'application ni perdre les valeurs persistées. Les types des références sont résolus à partir de leurs déclarations, et les champs non typés restent numériques.

### Scénario de test

- Fichier de test : [`tests/components/valueEditors.test.ts`](../../tests/components/valueEditors.test.ts)
- Nom / identification : `component: integer editor exposes byte boundaries and clamps input on change`
- Préconditions : stores et workspace isolés ou navigateur Chromium initialisé selon la suite.
- Résultat attendu : Le contrôle byte affiche min=0/max=255/step=1 et borne la saisie.

### Traçabilité

Le scénario est associé à [SPEC-47](../specifications/47-editeurs-valeurs-types.md) et reste exécuté dans la CI avant publication.

## Contraintes et limites

Les valeurs bool sont enregistrées sous forme numérique 0/1 ; les caractères sous forme de codes ASCII imprimables. Les bornes numériques suivent une référence Arduino AVR, sans préjuger d'une cible différente.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/47-editeurs-valeurs-types.md) · [Test](../../tests/components/valueEditors.test.ts) · [Registre](README.md)
