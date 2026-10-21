---
id: "UNIT-VR-RETICLE-02"
titre: "Exigence de test — sélectionne un tap court et jamais un glissement tactile ou une valeur invalide"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — sélectionne un tap court et jamais un glissement tactile ou une valeur invalide

## Contexte

Le réticule du navigateur 3D doit signaler une sélection possible sans perturber le regard libre ou la VR native.

## Objectifs

Vérifier : sélectionne un tap court et jamais un glissement tactile ou une valeur invalide.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-02** : La classification tactile valide les gestes courts et rejette les gestes longs et les coordonnées incorrectes.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `sélectionne un tap court et jamais un glissement tactile ou une valeur invalide`
- Préconditions : code du réticule et règles d'interaction chargés.
- Résultat attendu : La classification tactile valide les gestes courts et rejette les gestes longs et les coordonnées incorrectes.

## Contraintes et limites

La suite unitaire vérifie la logique et les points d'intégration statiques ; le rendu complet dépend des tests Playwright et du moteur IWSDK.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
