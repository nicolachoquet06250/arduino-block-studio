---
id: "COMP-DEBUG-04"
titre: "Exigence de test — Aucun breakpoint sur les blocs de structure"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — Aucun breakpoint sur les blocs de structure

## Contexte

L’interface de blocs doit rester exploitable sur mobile et tablette, y compris le débogage et la navigation vers le C++.

## Objectifs

Vérifier le comportement aucun breakpoint sur les blocs de structure sans régression des interactions desktop.

## Description

### Exigence vérifiable

**COMP-DEBUG-04** : Aucun breakpoint sur les blocs de structure.

### Scénario de test

- Fichier de test : [`tests/components/debugger.test.ts`](../../tests/components/debugger.test.ts)
- Nom / identification : `ne propose aucun breakpoint sur les blocs de structure`
- Résultat attendu : l’interface conserve la sélection correcte, sans interférence avec le déplacement des blocs.

## Contraintes et limites

Les tests navigateur utilisent Chromium émulé ; ils ne remplacent pas une vérification sur un appareil physique.

## Validation

`npm run test:requirements:check` et tests CI associés.

## Références

[Correspondance C++](../specifications/62-correspondance-blocs-cpp.md) · [Débogage](../specifications/61-debogage-pas-a-pas.md)
