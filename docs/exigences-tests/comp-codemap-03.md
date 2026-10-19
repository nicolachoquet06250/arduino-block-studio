---
id: "COMP-CODEMAP-03"
titre: "Exigence de test — Ouverture du tiroir C++ sur mobile et tablette"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — Ouverture du tiroir C++ sur mobile et tablette

## Contexte

L’interface de blocs doit rester exploitable sur mobile et tablette, y compris le débogage et la navigation vers le C++.

## Objectifs

Vérifier le comportement ouverture du tiroir c++ sur mobile et tablette sans régression des interactions desktop.

## Description

### Exigence vérifiable

**COMP-CODEMAP-03** : Ouverture du tiroir C++ sur mobile et tablette.

### Scénario de test

- Fichier de test : [`tests/components/codeMap.test.ts`](../../tests/components/codeMap.test.ts)
- Nom / identification : `ouvre le tiroir C++ pour une instruction sur mobile et tablette`
- Résultat attendu : l’interface conserve la sélection correcte, sans interférence avec le déplacement des blocs.

## Contraintes et limites

Les tests navigateur utilisent Chromium émulé ; ils ne remplacent pas une vérification sur un appareil physique.

## Validation

`npm run test:requirements:check` et tests CI associés.

## Références

[Correspondance C++](../specifications/62-correspondance-blocs-cpp.md) · [Débogage](../specifications/61-debogage-pas-a-pas.md)
