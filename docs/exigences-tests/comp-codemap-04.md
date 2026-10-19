---
id: "COMP-CODEMAP-04"
titre: "Exigence de test — Surbrillance des bornes de structures C++"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — Surbrillance des bornes de structures C++

## Contexte

L’interface de blocs doit rester exploitable sur mobile et tablette, y compris le débogage et la navigation vers le C++.

## Objectifs

Vérifier le comportement surbrillance des bornes de structures c++ sans régression des interactions desktop.

## Description

### Exigence vérifiable

**COMP-CODEMAP-04** : Surbrillance des bornes de structures C++.

### Scénario de test

- Fichier de test : [`tests/components/codeMap.test.ts`](../../tests/components/codeMap.test.ts)
- Nom / identification : `surligne seulement les lignes de début et fin des structures C++`
- Résultat attendu : l’interface conserve la sélection correcte, sans interférence avec le déplacement des blocs.

## Contraintes et limites

Les tests navigateur utilisent Chromium émulé ; ils ne remplacent pas une vérification sur un appareil physique.

## Validation

`npm run test:requirements:check` et tests CI associés.

## Références

[Correspondance C++](../specifications/62-correspondance-blocs-cpp.md) · [Débogage](../specifications/61-debogage-pas-a-pas.md)
