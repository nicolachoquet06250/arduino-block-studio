---
id: "UNIT-SAAS-IMPORT-02"
titre: "Exigence de test — code .ino non reconstitué intégralement, erreur claire sans contenu partiel"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — code .ino non reconstitué intégralement, erreur claire sans contenu partiel

## Contexte

Corrections dashboard demandées par Nicolas le 2026-12-18
(navigation, footer, jauges illimitées, modale d'import .ino/.hex).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/sketchImport.test.ts`](../../tests/unit/sketchImport.test.ts)
- Nom / identification : `UNIT-SAAS-IMPORT-02: code .ino non reconstitué intégralement, erreur claire sans contenu partiel`
- Résultat attendu : Code .ino non reconstitué intégralement, erreur claire sans contenu partiel.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou
`npm run test:components`).

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)
