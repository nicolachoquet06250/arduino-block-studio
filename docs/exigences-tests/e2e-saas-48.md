---
id: "E2E-SAAS-48"
titre: "Exigence de test — E2E-SAAS-48: ajout de rôle lent affiche le loader plein écran libellé, bloque la page, puis disparaît"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — E2E-SAAS-48: ajout de rôle lent affiche le loader plein écran libellé, bloque la page, puis disparaît

## Contexte

SPEC-88 (demande Nicolas 2026-12-19) : toute action d'administration
qui prend du temps, à commencer par ajouter/retirer un rôle, affiche
un loader sur toute la page — overlay plein écran, spinner thème
produit, libellé de l'action, interactions bloquées, disparition en
succès comme en erreur, `aria-busy`.

## Objectifs

Valider automatiquement : E2E-SAAS-48: ajout de rôle lent affiche le loader plein écran libellé, bloque la page, puis disparaît.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-48: ajout de rôle lent affiche le loader plein écran libellé, bloque la page, puis disparaît`
- Résultat attendu : Désignation retardée de 6 s : overlay couvrant tout le viewport avec « Ajout du rôle en cours… », `aria-busy=true`, capture jointe, clic sur un autre onglet sans effet, puis loader disparu et note de synchronisation Cognito affichée ; rôle de test révoqué en nettoyage.

Après « Désigner », vérifier le compte ciblé dans le dialogue puis confirmer. Le délai et le blocage des interactions commencent à la confirmation.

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
