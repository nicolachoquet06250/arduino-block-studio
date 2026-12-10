---
id: "SPEC67-U01"
titre: "Exigence de test — hex import: embedded block model round-trips through intel hex"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: embedded block model round-trips through intel hex

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : aller-retour exact du modèle embarqué.

## Objectifs

Vérifier « hex import: embedded block model round-trips through intel hex » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: embedded block model round-trips through intel hex`
- Identifiant : `SPEC67-U01`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; image Intel HEX contenant un modèle embarqué valide (marqueur `ABS1`, version 1, CRC32 correct)
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

L'aller-retour est exact par construction : l'arbre décodé est comparé bloc par bloc à l'arbre d'origine.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
