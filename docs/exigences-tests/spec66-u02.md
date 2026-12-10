---
id: "SPEC66-U02"
titre: "Exigence de test — ino import: pin and serial calls map to block fields"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: pin and serial calls map to block fields

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : correspondance des appels Arduino courants.

## Objectifs

Vérifier « ino import: pin and serial calls map to block fields » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: pin and serial calls map to block fields`
- Identifiant : `SPEC66-U02`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch contenant `pinMode`, `digitalWrite`, `analogWrite`, `delay`, `Serial.begin`, `Serial.println`
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Seules les formes de la table de correspondance de [SPEC-66](../specifications/66-import-ino.md) sont traduites.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
