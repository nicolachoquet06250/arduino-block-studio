---
id: "COMP-LABEL-01"
titre: "Exigence de test — names every field on multi-input blocks while keeping single-input blocks compact"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — COMP-LABEL-01: names every field on multi-input blocks while keeping single-input blocks compact

## Contexte

Les blocs Arduino comportant plusieurs champs doivent rester compréhensibles lors de l'édition et du dépôt d'expressions.

## Objectifs

`BlockFields` place une légende métier devant chaque entrée, y compris « Durée » sur le bloc Attendre à champ unique.

## Description

### Exigence vérifiable

Chaque libellé décrit sans ambiguïté le champ auquel il se rapporte. Les étiquettes sont compactes, de contraste lisible, et alignées avec les contrôles concernés, y compris sur les petits écrans.

### Implémentation du test

- Fichier de test : [`tests/components/inputCaptions.test.ts`](../../tests/components/inputCaptions.test.ts)
- Nom / identification : `COMP-LABEL-01: names every field on multi-input blocks while keeping single-input blocks compact`

## Contraintes et limites

Le libellé reste purement visuel : aucune modification des valeurs de champ, des chemins d'expression ou du code C++ n'est autorisée.

## Validation

Exécuter `npm run test:components` et `npm run test:e2e`.

## Références

[`BlockFields.vue`](../../app/components/BlockFields.vue) · [`ExpressionValue.vue`](../../app/components/ExpressionValue.vue) · [`fieldCaptions.ts`](../../app/services/fieldCaptions.ts)
