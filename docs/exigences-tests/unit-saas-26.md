---
id: "UNIT-SAAS-26"
titre: "Exigence de test — onglet Ma classe uniquement Classe & Pro et propriétaire"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — onglet Ma classe uniquement Classe & Pro et propriétaire

## Contexte

Demande Nicolas 2026-12-17 : « Meme si jetais en plan decouverte je ne
devrai pas avoir d'onglet "ma classe" ». L'onglet est réservé au plan
Classe & Pro et au propriétaire interne (SPEC-73/SPEC-75).

## Objectifs

Valider automatiquement : Découverte et Maker sans onglet « Ma classe », Classe & Pro et propriétaire interne avec ; accès serveur `/api/me/classes` refusé en 403 hors Classe & Pro (déjà en place, vérifié dans le code) et accès direct `?onglet=classe` redirigé vers l'abonnement avec message d'upgrade.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasOwnerPlan.test.ts`](../../tests/unit/saasOwnerPlan.test.ts)
- Nom / identification : `onglet Ma classe : Découverte et Maker sans, Classe & Pro et propriétaire avec`
- Résultat attendu : visibilité de l'onglet selon le plan réel (`planAllowsClasses`).

## Contraintes et limites

Aucune valeur réelle, aucun appel réseau. La visibilité e2e est aussi
assertée dans `tests/e2e/saasSmoke.spec.ts` (Maker sans onglet,
propriétaire avec).

## Validation

Exécuter `npm run test:unit` puis `npm run test:e2e`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
