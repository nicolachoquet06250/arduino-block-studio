---
id: "E2E-SAAS-07"
titre: "Exigence de test — super admin propriétaire TOTP, KPI et audit"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — super admin propriétaire TOTP, KPI et audit

## Contexte

Lot 2 SaaS : comptes, dashboard client et super admin en mode développement documenté (NUXT_AUTH_DEV_MODE=true).

## Objectifs

Valider automatiquement : super admin propriétaire TOTP, KPI et audit.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-07: super admin propriétaire avec TOTP voit KPI et audit`
- Résultat attendu : super admin propriétaire TOTP, KPI et audit : parcours vérifié de bout en bout dans le navigateur.

Vérifier le bandeau d’accès restreint et le lien Éditeur dans la navigation admin. Sur mobile, ouvrir le menu puis le refermer avec Échap avant de consulter les indicateurs.

## Contraintes et limites

Mode dev uniquement : comptes de démonstration et base mémoire, aucun identifiant Cognito/MySQL réel. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
