---
id: "UNIT-WIRING-06"
titre: "Exigence de test — détecte un composant manquant et une broche incorrecte"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — détecte un composant manquant et une broche incorrecte

## Contexte

Le code généré doit correspondre aux broches du circuit enregistré dans le projet.

## Objectifs

Détecter un périphérique absent et des connexions incompatibles avant téléversement.

## Description

### Exigence vérifiable

**UNIT-WIRING-06** contrôle la validation statique du câblage des blocs.

### Scénario de test

- Fichier de test : [`tests/unit/wiringValidation.test.ts`](../../tests/unit/wiringValidation.test.ts)
- Nom / identification : `détecte un composant manquant et une broche incorrecte`
- Préconditions : exemple Blink et composants LED.
- Résultat attendu : erreur sans LED, erreur sur D5 et aucune erreur sur D13.

## Contraintes et limites

La validation est statique et pédagogique ; elle ne simule pas les phénomènes électriques physiques.

## Validation

`npm run test:requirements:check` et `npm run test:unit`.

## Références

[Éditeur de câblage](../specifications/64-editeur-cablage.md) · [Test](../../tests/unit/wiringValidation.test.ts)
