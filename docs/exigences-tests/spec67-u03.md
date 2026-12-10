---
id: "SPEC67-U03"
titre: "Exigence de test — hex import: malformed intel hex records are rejected"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: malformed intel hex records are rejected

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : robustesse de l'analyse Intel HEX.

## Objectifs

Vérifier « hex import: malformed intel hex records are rejected » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: malformed intel hex records are rejected`
- Identifiant : `SPEC67-U03`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; fichiers avec somme de contrôle invalide, ligne mal formée, type d'enregistrement non supporté ou adresse hors flash
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Chaque rejet est explicite avec motif ; aucun projet n'est créé.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
