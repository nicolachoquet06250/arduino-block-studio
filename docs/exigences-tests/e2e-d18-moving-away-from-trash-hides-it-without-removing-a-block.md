---
id: "E2E-D18"
titre: "Exigence de test — moving away from trash hides it without removing a block"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — moving away from trash hides it without removing a block

## Contexte

La corbeille contextuelle ne doit pas supprimer les blocs en dehors de sa cible.

## Objectifs

Vérifier que la zone disparaît lorsque le pointeur s'éloigne, sans modification du workspace.

## Description

### Exigence vérifiable

Lorsqu'un bloc est déplacé près de la corbeille, la zone apparaît. Si le curseur la quitte puis relâche ailleurs, le nombre de blocs reste inchangé.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `moving away from trash hides it without removing a block`
- Classification : E2E Playwright desktop
- Préconditions : programme Blink chargé, drag HTML5 actif
- Résultat attendu : zone cachée et aucun bloc supprimé.

## Contraintes et limites

Le test ne valide pas les appareils physiques.

## Validation

Exécuter `npm run test:e2e:desktop -- --grep "E2E-D18"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Registre](README.md)
