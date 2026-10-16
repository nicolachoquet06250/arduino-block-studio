---
id: "COMP-LABEL-03"
titre: "Exigence de test — function arguments and nested expression operands also have captions"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — COMP-LABEL-03: function arguments and nested expression operands also have captions

## Contexte

Les blocs Arduino comportant plusieurs champs doivent rester compréhensibles lors de l'édition et du dépôt d'expressions.

## Objectifs

Les arguments de fonction utilisent leur nom déclaré et les opérations arithmétiques ou builtin imbriquées affichent des libellés au-dessus de leurs opérandes sans casser l'édition.

## Description

### Exigence vérifiable

Chaque libellé décrit sans ambiguïté le champ auquel il se rapporte. Les étiquettes sont compactes, de contraste lisible, et positionnées au-dessus des contrôles concernés, y compris sur les petits écrans.

### Implémentation du test

- Fichier de test : [`tests/components/inputCaptions.test.ts`](../../tests/components/inputCaptions.test.ts)
- Nom / identification : `COMP-LABEL-03: function arguments and nested expression operands also have captions`

## Contraintes et limites

Le libellé reste purement visuel : aucune modification des valeurs de champ, des chemins d'expression ou du code C++ n'est autorisée.

## Validation

Exécuter `npm run test:components` et `npm run test:e2e`.

## Références

[`BlockFields.vue`](../../src/components/BlockFields.vue) · [`ExpressionValue.vue`](../../src/components/ExpressionValue.vue) · [`fieldCaptions.ts`](../../src/services/fieldCaptions.ts)
