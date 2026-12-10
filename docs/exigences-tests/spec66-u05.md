---
id: "SPEC66-U05"
titre: "Exigence de test — ino import: generated ab_ helpers and prefixes are stripped"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: generated ab_ helpers and prefixes are stripped

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : retrait des préfixes `ab_*` du générateur et exclusion des helpers émis.

## Objectifs

Vérifier « ino import: generated ab_ helpers and prefixes are stripped » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: generated ab_ helpers and prefixes are stripped`
- Identifiant : `SPEC66-U05`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch généré par le Studio contenant des symboles `ab_var_`, `ab_fn_`, `ab_i_` et des appels `ab_debounce` / `ab_mapFloat`
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Les définitions de helpers sont ignorées (code généré) ; leurs appels sont re-mappés vers le bloc d'origine ; l'appel de colle `ab_stepperTick()` est ignoré.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
