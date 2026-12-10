---
id: "SPEC67-U04"
titre: "Exigence de test — hex import: embedding is opt-in and off by default"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — hex import: embedding is opt-in and off by default

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : embarquement explicite et opt-in, sans modification des firmwares existants.

## Objectifs

Vérifier « hex import: embedding is opt-in and off by default » automatiquement.

## Description

- Fichier de test : [`tests/unit/hexImport.test.ts`](../../tests/unit/hexImport.test.ts)
- Nom / identification : `hex import: embedding is opt-in and off by default`
- Identifiant : `SPEC67-U04`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch compilé avec l'option désactivée (défaut) puis activée
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Sans l'option, le sketch compilé et le firmware sont identiques à une compilation sans embarquement.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/hexImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
