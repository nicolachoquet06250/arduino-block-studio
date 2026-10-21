---
id: "UNIT-VR-RETICLE-04"
titre: "Exigence de test — affiche un anneau central non cliquable, animé avec prise en compte du mouvement réduit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — affiche un anneau central non cliquable, animé avec prise en compte du mouvement réduit

## Contexte

Le réticule du navigateur 3D doit signaler une sélection possible sans perturber le regard libre ou la VR native.

## Objectifs

Vérifier : affiche un anneau central non cliquable, animé avec prise en compte du mouvement réduit.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-04** : Le HUD est centré, transparent aux événements, animé quand il est prêt et respecte les préférences de mouvement réduit.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `affiche un anneau central non cliquable, animé avec prise en compte du mouvement réduit`
- Préconditions : code du réticule et règles d'interaction chargés.
- Résultat attendu : Le HUD est centré, transparent aux événements, animé quand il est prêt et respecte les préférences de mouvement réduit.

## Contraintes et limites

La suite unitaire vérifie la logique et les points d'intégration statiques ; le rendu complet dépend des tests Playwright et du moteur IWSDK.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
