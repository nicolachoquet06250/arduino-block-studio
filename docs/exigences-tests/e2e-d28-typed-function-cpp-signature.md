---
id: "E2E-D28"
titre: "Exigence de test — function return type selector changes the generated C++ signature"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-15"
---

# Exigence de test — function return type selector changes the generated C++ signature

## Contexte

L'éditeur ArduinoBlock Studio doit assurer la compatibilité exacte des types déclarés pour les variables, constantes, paramètres, retours et expressions de fonctions.

## Objectifs

La sélection du type de retour modifie immédiatement la signature C++ affichée dans l'éditeur.

## Description

### Exigence vérifiable

Le scénario **E2E-D28** vérifie que l'invariant associé est maintenu par le modèle, l'interface et/ou la génération C++. Aucun transtypage implicite entre les onze types Arduino n'est autorisé pour les références de symboles, paramètres et fonctions.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `function return type selector changes the generated C++ signature`
- Classification : E2E Playwright desktop
- Préconditions : workspace et stores isolés ; déclarations et valeurs de type explicite selon le scénario.
- Résultat attendu : La sélection du type de retour modifie immédiatement la signature C++ affichée dans l'éditeur.

### Traçabilité

Le scénario est relié à [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md) et doit être exécuté en CI avant la publication de `dist/`.

## Contraintes et limites

Un littéral saisi sans bloc source est interprété dans le contexte de sa destination ; cette règle n'autorise pas la conversion de références de types différents. Les E2E Chromium ne remplacent pas un essai sur carte Arduino.

## Validation

Exécuter `npm run test:e2e:desktop`, puis `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/46-validation-stricte-types-valeurs.md) · [Test lié](../../tests/e2e/desktop.spec.ts) · [Registre](README.md)
