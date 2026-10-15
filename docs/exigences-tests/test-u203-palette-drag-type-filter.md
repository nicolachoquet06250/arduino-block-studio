---
id: "TEST-U203"
titre: "Exigence de test — palette drop chooses same-type declaration but never substitutes an incompatible dragged block"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-15"
---

# Exigence de test — palette drop chooses same-type declaration but never substitutes an incompatible dragged block

## Contexte

L'éditeur ArduinoBlock Studio doit assurer la compatibilité exacte des types déclarés pour les variables, constantes, paramètres, retours et expressions de fonctions.

## Objectifs

Le dépôt depuis la palette choisit une déclaration compatible, mais un bloc explicitement glissé incompatible est refusé sans substitution.

## Description

### Exigence vérifiable

Le scénario **TEST-U203** vérifie que l'invariant associé est maintenu par le modèle, l'interface et/ou la génération C++. Aucun transtypage implicite entre les onze types Arduino n'est autorisé pour les références de symboles, paramètres et fonctions.

### Implémentation du test

- Fichier de test : [`tests/unit/valueTypes.test.ts`](../../tests/unit/valueTypes.test.ts)
- Nom / identification : `palette drop chooses same-type declaration but never substitutes an incompatible dragged block`
- Classification : test unitaire / Vitest
- Préconditions : workspace et stores isolés ; déclarations et valeurs de type explicite selon le scénario.
- Résultat attendu : Le dépôt depuis la palette choisit une déclaration compatible, mais un bloc explicitement glissé incompatible est refusé sans substitution.

### Traçabilité

Le scénario est relié à [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md) et doit être exécuté en CI avant la publication de `dist/`.

## Contraintes et limites

Un littéral saisi sans bloc source est interprété dans le contexte de sa destination ; cette règle n'autorise pas la conversion de références de types différents. Les E2E Chromium ne remplacent pas un essai sur carte Arduino.

## Validation

Exécuter `npm run test:unit`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/46-validation-stricte-types-valeurs.md) · [Test lié](../../tests/unit/valueTypes.test.ts) · [Registre](README.md)
