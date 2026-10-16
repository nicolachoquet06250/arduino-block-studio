---
id: "COMP-LABEL-01"
titre: "Exigence de test — names every field on multi-input blocks while keeping single-input blocks compact"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — COMP-LABEL-01: names every field on multi-input blocks while keeping single-input blocks compact

## Contexte

Les blocs Arduino comportant plusieurs champs doivent rester compréhensibles lors de l'édition et du dépôt d'expressions.

## Objectifs

Le rendu de `BlockFields` présente un intitulé lisible au-dessus de chaque champ des blocs à plusieurs entrées (dont Map et For), avec des noms métiers, sans surcharger les blocs à un seul champ.

## Description

### Exigence vérifiable

Chaque libellé décrit sans ambiguïté le champ auquel il se rapporte. Les étiquettes sont compactes, de contraste lisible, et positionnées au-dessus des contrôles concernés, y compris sur les petits écrans.

### Implémentation du test

- Fichier de test : [`tests/components/inputCaptions.test.ts`](../../tests/components/inputCaptions.test.ts)
- Nom / identification : `COMP-LABEL-01: names every field on multi-input blocks while keeping single-input blocks compact`

## Contraintes et limites

Le libellé reste purement visuel : aucune modification des valeurs de champ, des chemins d'expression ou du code C++ n'est autorisée.

## Validation

Exécuter `npm run test:components` et `npm run test:e2e`.

## Références

[`BlockFields.vue`](../../src/components/BlockFields.vue) · [`ExpressionValue.vue`](../../src/components/ExpressionValue.vue) · [`fieldCaptions.ts`](../../src/services/fieldCaptions.ts)
