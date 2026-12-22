---
id: "COMP-SAAS-LOADER-01"
titre: "Exigence de test — COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès

## Contexte

SPEC-88 (demande Nicolas 2026-12-19) : toute action d'administration
qui prend du temps, à commencer par ajouter/retirer un rôle, affiche
un loader sur toute la page — overlay plein écran, spinner thème
produit, libellé de l'action, interactions bloquées, disparition en
succès comme en erreur, `aria-busy`.

## Objectifs

Le chargement initial annonce son état et attend les données avant d’afficher les contrôles d’administration. Lors d’un ajout de rôle, la page bloque les interactions et affiche le libellé de l’action jusqu’à sa réussite.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminLoader.test.ts`](../../tests/components/saasAdminLoader.test.ts)
- Nom / identification : `COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès`
- Résultat attendu : Désignation avec POST différé : `[data-admin-loader]` visible avec « Ajout du rôle en cours… », `role=status`, `aria-busy=true` ; après résolution, loader et `aria-busy` disparus, note serveur affichée.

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
