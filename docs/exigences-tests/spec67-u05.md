---
id: "SPEC67-U05"
titre: "Exigence de test — hex import: oversized embedded model refuses compilation"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: oversized embedded model refuses compilation

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : budget flash ATmega328P (32 Ko) avec modèle embarqué.

## Objectifs

Vérifier « hex import: oversized embedded model refuses compilation » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: oversized embedded model refuses compilation`
- Identifiant : `SPEC67-U05`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; projet dont le modèle embarqué ferait dépasser le budget flash (`verifyFirmware`, `fitsTarget`)
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le refus est explicite ; le modèle n'est jamais tronqué et aucune compilation partielle n'est produite.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
