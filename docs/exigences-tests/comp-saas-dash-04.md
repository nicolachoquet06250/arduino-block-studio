---
id: "COMP-SAAS-DASH-04"
titre: "Exigence de test — modale import, champ fichier unique stylisé et erreur de décompilation sans création"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — modale import, champ fichier unique stylisé et erreur de décompilation sans création

## Contexte

Corrections dashboard demandées par Nicolas le 2026-12-18
(navigation, footer, jauges illimitées, modale d'import .ino/.hex).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasDashboardCorrections.test.ts`](../../tests/components/saasDashboardCorrections.test.ts)
- Nom / identification : `COMP-SAAS-DASH-04: modale import, champ fichier unique stylisé et erreur de décompilation sans création`
- Résultat attendu : Modale import, champ fichier unique stylisé et erreur de décompilation sans création.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou
`npm run test:components`).

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)
