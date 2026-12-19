---
id: "COMP-SAAS-DASH-06"
titre: "Exigence de test — modale import refusée en Découverte, champ désactivé et message clair"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — modale import refusée en Découverte, champ désactivé et message clair

## Contexte

Corrections dashboard demandées par Nicolas le 2026-12-18
(navigation, footer, jauges illimitées, modale d'import .ino/.hex).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasDashboardCorrections.test.ts`](../../tests/components/saasDashboardCorrections.test.ts)
- Nom / identification : `COMP-SAAS-DASH-06: modale import refusée en Découverte, champ désactivé et message clair`
- Résultat attendu : Modale import refusée en Découverte, champ désactivé et message clair.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou
`npm run test:components`).

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)
