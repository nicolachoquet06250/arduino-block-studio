---
id: "SPEC66-U01"
titre: "Exigence de test — ino import: generated blink sketch round-trips without loss"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: generated blink sketch round-trips without loss

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : aller-retour import puis régénération.

## Objectifs

Vérifier « ino import: generated blink sketch round-trips without loss » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: generated blink sketch round-trips without loss`
- Identifiant : `SPEC66-U01`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch Blink généré par `generateArduinoCode` ([SPEC-17](../specifications/17-generation-arduino.md))
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

L'aller-retour porte sur le code traduit ; les commentaires et les marqueurs `ABS-MAP` ne sont pas repris.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
