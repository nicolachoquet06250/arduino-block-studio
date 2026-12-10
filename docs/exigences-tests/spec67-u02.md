---
id: "SPEC67-U02"
titre: "Exigence de test — hex import: firmware without embedded metadata is rejected with an explicit message"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: firmware without embedded metadata is rejected with an explicit message

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : phase 2 (décompilation d'un `.hex` externe) hors périmètre, rejet explicite.

## Objectifs

Vérifier « hex import: firmware without embedded metadata is rejected with an explicit message » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: firmware without embedded metadata is rejected with an explicit message`
- Identifiant : `SPEC67-U02`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; fichier Intel HEX valide sans marqueur `ABS1`
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Aucune décompilation, même partielle, n'est tentée ; aucun projet n'est créé.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
