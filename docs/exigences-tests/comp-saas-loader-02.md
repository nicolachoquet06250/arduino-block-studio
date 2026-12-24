---
id: "COMP-SAAS-LOADER-02"
titre: "Exigence de test — COMP-SAAS-LOADER-02: retrait de rôle en erreur fait disparaître le loader et affiche l’erreur"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — COMP-SAAS-LOADER-02: retrait de rôle en erreur fait disparaître le loader et affiche l’erreur

## Contexte

SPEC-88 (demande Nicolas 2026-12-19) : toute action d'administration
qui prend du temps, à commencer par ajouter/retirer un rôle, affiche
un loader sur toute la page — overlay plein écran, spinner thème
produit, libellé de l'action, interactions bloquées, disparition en
succès comme en erreur, `aria-busy`.

## Objectifs

Valider automatiquement : COMP-SAAS-LOADER-02: retrait de rôle en erreur fait disparaître le loader et affiche l’erreur.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminLoader.test.ts`](../../tests/components/saasAdminLoader.test.ts)
- Nom / identification : `COMP-SAAS-LOADER-02: retrait de rôle en erreur fait disparaître le loader et affiche l’erreur`
- L’indicateur de chargement reste absent avant la confirmation du retrait. Après validation, il affiche « Retrait du rôle en cours… » pendant le `DELETE`. Il disparaît au rejet de la requête et la page affiche le message d’erreur du serveur.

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
