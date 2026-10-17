---
id: "BITWISE-DND-E01"
titre: "Exigence de test — palette bitwise expression drops into default int variable"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — palette bitwise expression drops into default int variable

## Contexte

Le bloc de logique bit à bit produit un entier non signé 32 bits ; la cible Variable utilise `int` par défaut.

## Objectifs

Vérifier « palette bitwise expression drops into default int variable » en conservant la sécurité des types et les modes `or` / `and`.

## Description

- Fichier de test : [`tests/e2e/bitwiseVariableDrop.spec.ts`](../../tests/e2e/bitwiseVariableDrop.spec.ts)
- Nom / identification : `palette bitwise expression drops into default int variable`
- Identifiant : `BITWISE-DND-E01`
- Niveau : Playwright E2E avec glisser-déposer natif
- Préconditions : Interface Vue en navigateur Chromium desktop
- Résultat attendu : l’expression se dépose sur une variable entière sans relâcher les autres règles de type.

## Contraintes et limites

Le calcul reste `unsigned long` ; l'affectation à une variable entière plus étroite peut tronquer les bits de poids fort. Aucune coercition vers `bool`, `float` ou `double` n'est implicite.

## Validation

Exécuter `npm run test:unit`, `npm run test:e2e` et la CI complète.

## Références

[Test](../../tests/e2e/bitwiseVariableDrop.spec.ts) · [Bloc bit à bit](../blocks/bitwise_logic.md) · [Registre](README.md)
