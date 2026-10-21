---
id: "UNIT-VR-RETICLE-01"
titre: "Exigence de test — ne s’anime que si une cible cliquable est à portée"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — ne s’anime que si une cible cliquable est à portée

## Contexte

Le réticule du navigateur 3D doit signaler une sélection possible sans perturber le regard libre ou la VR native.

## Objectifs

Vérifier : ne s’anime que si une cible cliquable est à portée.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-01** : La machine à états refuse les cibles absentes, invalides ou trop éloignées et accepte une distance à la limite de portée.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `ne s’anime que si une cible cliquable est à portée`
- Préconditions : code du réticule et règles d'interaction chargés.
- Résultat attendu : La machine à états refuse les cibles absentes, invalides ou trop éloignées et accepte une distance à la limite de portée.

## Contraintes et limites

La suite unitaire vérifie la logique et les points d'intégration statiques ; le rendu complet dépend des tests Playwright et du moteur IWSDK.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
