---
id: "UNIT-DND-MAGNET-04"
titre: "Exigence de test — aperçu HTML5, dépôt unique et nettoyage"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — aperçu HTML5, dépôt unique et nettoyage

## Contexte

La charge du glisser-déposer HTML5 est protégée pendant le survol.

## Objectifs

Prévisualiser la destination même si le navigateur interdit la lecture du contenu glissé avant le lâcher.

## Description

Glisser un bloc de la palette vers une zone enfant proche, contrôler l’indicateur et le mode de copie. Recalculer la cible au lâcher et vérifier une seule insertion. Tester l’annulation par fin de geste et la libération des écouteurs.

- Fichier de test : [`tests/unit/dropMagnet.test.ts`](../../tests/unit/dropMagnet.test.ts)
- Nom / identification : `UNIT-DND-MAGNET-04: aperçu HTML5, dépôt unique et nettoyage`

## Contraintes et limites

Le test simule les événements HTML5 dans jsdom. Le pointeur système du navigateur relève du contrôle de bout en bout.

## Validation

Exécuter `npx vitest run tests/unit/dropMagnet.test.ts -t "UNIT-DND-MAGNET-04"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
