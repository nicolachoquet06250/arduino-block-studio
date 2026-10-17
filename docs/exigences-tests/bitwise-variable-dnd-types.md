---
id: "BITWISE-DND-U02"
titre: "Exigence de test — bitwise DnD: rejects float bool and incompatible references without clearing the value"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — bitwise DnD: rejects float bool and incompatible references without clearing the value

## Contexte

Le bloc de logique bit à bit produit un entier non signé 32 bits ; la cible Variable utilise `int` par défaut.

## Objectifs

Vérifier « bitwise DnD: rejects float bool and incompatible references without clearing the value » en conservant la sécurité des types et les modes `or` / `and`.

## Description

- Fichier de test : [`tests/unit/bitwiseVariableDrop.test.ts`](../../tests/unit/bitwiseVariableDrop.test.ts)
- Nom / identification : `bitwise DnD: rejects float bool and incompatible references without clearing the value`
- Identifiant : `BITWISE-DND-U02`
- Niveau : Vitest unitaire
- Préconditions : Store Pinia isolé
- Résultat attendu : l’expression se dépose sur une variable entière sans relâcher les autres règles de type.

## Contraintes et limites

Le calcul reste `unsigned long` ; l'affectation à une variable entière plus étroite peut tronquer les bits de poids fort. Aucune coercition vers `bool`, `float` ou `double` n'est implicite.

## Validation

Exécuter `npm run test:unit`, `npm run test:e2e` et la CI complète.

## Références

[Test](../../tests/unit/bitwiseVariableDrop.test.ts) · [Bloc bit à bit](../blocks/bitwise_logic.md) · [Registre](README.md)
