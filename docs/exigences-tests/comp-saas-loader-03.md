---
id: "COMP-SAAS-LOADER-03"
titre: "Exigence de test — COMP-SAAS-LOADER-03: double soumission pendant le loader ne déclenche qu’un seul appel"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — COMP-SAAS-LOADER-03: double soumission pendant le loader ne déclenche qu’un seul appel

## Contexte

SPEC-88 (demande Nicolas 2026-12-19) : toute action d'administration
qui prend du temps, à commencer par ajouter/retirer un rôle, affiche
un loader sur toute la page — overlay plein écran, spinner thème
produit, libellé de l'action, interactions bloquées, disparition en
succès comme en erreur, `aria-busy`.

## Objectifs

Valider automatiquement : COMP-SAAS-LOADER-03: double soumission pendant le loader ne déclenche qu’un seul appel.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminLoader.test.ts`](../../tests/components/saasAdminLoader.test.ts)
- Nom / identification : `COMP-SAAS-LOADER-03: double soumission pendant le loader ne déclenche qu’un seul appel`
- Pendant la désignation confirmée, une deuxième soumission et un clic sur « Révoquer » n’ouvrent aucune nouvelle confirmation. Le serveur reçoit un seul `POST` et aucun `DELETE`. L’indicateur disparaît une fois la requête résolue.

## Contraintes et limites

Action lente simulée (promesse différée en composant, interception
réseau retardée en e2e, mode dev local) : aucun appel AWS/Stripe réel,
aucun secret réel.

## Validation

Exécuter `npm run test:components` ou `npm run test:e2e` selon la
suite du fichier de test.

## Références

[`SPEC-88`](../specifications/88-loader-plein-ecran-actions-administration.md) ·
[Index des exigences](README.md)
