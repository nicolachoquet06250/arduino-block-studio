---
id: "UNIT-VR-MONITOR-02"
titre: "Exigence de test — convertit les coordonnées UV, y inversé et bords bornés, indépendamment de la courbure"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — convertit les coordonnées UV, y inversé et bords bornés, indépendamment de la courbure

## Contexte

L’éditeur VR repose sur l’écran courbe physique de l’atelier et partage son modèle de blocs avec l’application 2D.

## Objectifs

Vérifier : convertit les coordonnées UV, y inversé et bords bornés, indépendamment de la courbure.

## Description

### Exigence vérifiable

**UNIT-VR-MONITOR-02** : Les invariants de dimensionnement, d’interaction, de focus et de synchronisation doivent rester stables dans le runtime WebXR.

### Scénario de test

- Fichier de test : [`tests/unit/vrCurvedMonitor.test.ts`](../../tests/unit/vrCurvedMonitor.test.ts)
- Nom / identification : `convertit les coordonnées UV, y inversé et bords bornés, indépendamment de la courbure`
- Préconditions : moteur de projection et intégration VR présents.
- Résultat attendu : comportement conforme sur les deux tiers éditeur et un tiers débogage.

## Contraintes et limites

Les tests valident les invariants et l’intégration statique ; seul un casque Quest réel peut valider l’apparition du clavier natif et le rendu stéréoscopique.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et GitHub Actions.

## Références

[Runtime](../../vr/src/monitorEditor.ts) · [Test](../../tests/unit/vrCurvedMonitor.test.ts)
