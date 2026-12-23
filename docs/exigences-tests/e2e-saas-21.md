---
id: "E2E-SAAS-21"
titre: "Exigence de test — propriétaire sélectionne les prix Stripe en dropdown et règle l’essai, non-propriétaires refusés"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — propriétaire sélectionne les prix Stripe en dropdown et règle l’essai, non-propriétaires refusés

## Contexte

ADR-0033 : prix Stripe listés depuis l'API et sélectionnés en dropdown
par le propriétaire, priorité base > environnement, Checkout au Price ID
sélectionné ; essai paramétrable en administration (ADR-0031).

## Objectifs

propriétaire sélectionne les prix Stripe en dropdown et règle l’essai, non-propriétaires refusés.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-21: propriétaire sélectionne les prix Stripe en dropdown et règle l’essai, non-propriétaires refusés`
- Résultat attendu : dropdowns + lien Stripe dashboard, sélection reflétée API/home/abonnements/dashboard/Checkout dev, saisie libre et prix archivé/mauvaise période refusés (400), refus 403 finance/support/cliente, audit journalisé, restauration des prix initiaux.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée réelle,
aucun appel Stripe réel.

## Validation

Le scénario attend le montage de Vue avant de remplir le formulaire de connexion pour conserver les valeurs saisies pendant l’hydratation.

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[ADR-0033](../adr/0033-prix-stripe-selection-dropdown-admin.md) · [ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
