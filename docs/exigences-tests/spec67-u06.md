---
id: "SPEC67-U06"
titre: "Exigence de test — hex import: tampered magic marker is not mistaken for a model"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: tampered magic marker is not mistaken for a model

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : intégrité des métadonnées embarquées (CRC32, longueur, version).

## Objectifs

Vérifier « hex import: tampered magic marker is not mistaken for a model » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: tampered magic marker is not mistaken for a model`
- Identifiant : `SPEC67-U06`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; image Intel HEX avec marqueur `ABS1` présent mais CRC32 invalide, longueur incohérente ou version inconnue
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Métadonnées corrompues ou version inconnue : rejet explicite, aucun projet créé, jamais d'interprétation comme version 1.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
