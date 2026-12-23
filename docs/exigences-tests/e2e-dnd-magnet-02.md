---
id: "E2E-DND-MAGNET-02"
titre: "Exigence de test — insertion magnétique depuis la palette et annulation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — insertion magnétique depuis la palette et annulation

## Contexte

Une zone enfant peut accueillir une nouvelle instruction même quand le pointeur reste juste au-dessus de son bord.

## Objectifs

Vérifier la transition entre les repères, leur disparition et la possibilité d’annuler le dépôt.

## Description

Glisser une pause de la palette au bord de Setup puis à huit pixels au-dessus de sa zone enfant. Vérifier que le trait cède la place à un anneau, déposer et annuler une seule fois.

- Fichier de test : [`tests/e2e/dropMagnet.spec.ts`](../../tests/e2e/dropMagnet.spec.ts)
- Nom / identification : `E2E-DND-MAGNET-02: insertion magnétique depuis la palette et annulation`

## Contraintes et limites

Le scénario utilise le glisser-déposer HTML5 natif de Chromium sur le profil bureau.

## Validation

Après le build, exécuter `npx playwright test tests/e2e/dropMagnet.spec.ts -g "E2E-DND-MAGNET-02"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
