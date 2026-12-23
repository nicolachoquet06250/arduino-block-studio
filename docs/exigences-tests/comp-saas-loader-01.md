---
id: "COMP-SAAS-LOADER-01"
titre: "Exigence de test — COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès

## Contexte

SPEC-88 (demande Nicolas 2026-12-19) : toute action d'administration
qui prend du temps, à commencer par ajouter/retirer un rôle, affiche
un loader sur toute la page — overlay plein écran, spinner thème
produit, libellé de l'action, interactions bloquées, disparition en
succès comme en erreur, `aria-busy`.

## Objectifs

Valider automatiquement : COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminLoader.test.ts`](../../tests/components/saasAdminLoader.test.ts)
- Nom / identification : `COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès`
- L’indicateur de chargement reste absent pendant la confirmation de la désignation. Après validation, le `POST` reste en attente et `[data-admin-loader]` affiche « Ajout du rôle en cours… » avec `role=status`. La zone porte `aria-busy=true`. Une fois la requête résolue, l’indicateur et `aria-busy` disparaissent et la note du serveur s’affiche.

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
