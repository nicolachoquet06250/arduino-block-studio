---
id: "COMP-SAAS-ADMIN-02"
titre: "Exigence de test — plafonds nuls, limites illimitées et brouillons des plans"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — plafonds nuls, limites illimitées et brouillons des plans

## Contexte

Chaque plan dispose de son propre formulaire. Finance gère ses limites sans modifier ses prix.

## Objectifs

Préserver les saisies locales des autres plans pendant le rechargement du catalogue.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminPanels.test.ts`](../../tests/components/saasAdminPanels.test.ts)
- Nom / identification : `COMP-SAAS-ADMIN-02: plafonds nuls, limites illimitées et brouillons des plans`

Fixer à zéro la limite de projets Maker puis effacer la limite de versions. Actualiser le plan Classe et soumettre Maker. Vérifier que le catalogue initial reste intact et que la demande distingue zéro de la valeur illimitée. Vérifier l’absence de prix Stripe et le blocage de l’envoi en lecture seule.

## Contraintes et limites

Le test observe le contrat du formulaire avec sa page parente. Le parcours des prix Stripe est couvert par E2E-SAAS-21.

## Validation

Exécuter `npx vitest run tests/components/saasAdminPanels.test.ts -t "COMP-SAAS-ADMIN-02"`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
