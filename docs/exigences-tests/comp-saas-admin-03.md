---
id: "COMP-SAAS-ADMIN-03"
titre: "Exigence de test — durée de l’essai, désactivation et lecture seule"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — durée de l’essai, désactivation et lecture seule

## Contexte

Le paramètre de l’essai est une durée en jours. Zéro désactive l’essai.

## Objectifs

Vérifier la restauration de la durée avant enregistrement et les limites de la saisie.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminPanels.test.ts`](../../tests/components/saasAdminPanels.test.ts)
- Nom / identification : `COMP-SAAS-ADMIN-03: durée de l’essai, désactivation et lecture seule`

Désactiver l’essai et vérifier l’envoi de zéro. Réactiver l’essai et retrouver les 14 jours initiaux. Essayer une durée supérieure à 90 puis soumettre en lecture seule. Seul l’envoi initial doit être émis.

## Contraintes et limites

Le test ne modifie aucun abonnement.

## Validation

Exécuter `npx vitest run tests/components/saasAdminPanels.test.ts -t "COMP-SAAS-ADMIN-03"`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
