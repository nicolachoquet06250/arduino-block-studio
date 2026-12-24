---
id: "E2E-DND-MAGNET-01"
titre: "Exigence de test — aimantation à proximité d’un champ à la souris"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — aimantation à proximité d’un champ à la souris

## Contexte

Une déclaration existante peut alimenter une durée sans quitter sa position dans le programme.

## Objectifs

Vérifier que le navigateur attire une valeur compatible sans effectuer une copie au simple survol.

## Description

Glisser la variable vers un champ booléen incompatible et vérifier que le message nomme le compteur et les deux types concernés. Approcher ensuite à huit pixels du bord du champ de durée. Contrôler la disparition de l’erreur et le seul anneau visible avant le lâcher. Vérifier la référence au compteur et la conservation de la source.

- Fichier de test : [`tests/e2e/dropMagnet.spec.ts`](../../tests/e2e/dropMagnet.spec.ts)
- Nom / identification : `E2E-DND-MAGNET-01: aimantation à proximité d’un champ à la souris`

## Contraintes et limites

Le scénario utilise le glisser-déposer HTML5 natif de Chromium sur le profil bureau.

## Validation

Après le build, exécuter `npx playwright test tests/e2e/dropMagnet.spec.ts -g "E2E-DND-MAGNET-01"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
