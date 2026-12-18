---
id: "E2E-SAAS-05"
titre: "Exigence de test — dashboard client cloisonné (projets, factures)"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — dashboard client cloisonné (projets, factures)

## Contexte

Lot 2 SaaS : comptes, dashboard client et super admin en mode développement documenté (NUXT_AUTH_DEV_MODE=true). Corrections Nicolas 2026-12-18 : la Vue d'ensemble du dashboard ne porte plus les boutons « Éditeur de câblage » ni « Ouvrir l'éditeur » (la home conserve les siens), la navigation du dashboard n'a plus de lien « Éditeur » et le dashboard affiche le footer du site comme les autres pages.

## Objectifs

Valider automatiquement : dashboard client cloisonné (projets, factures).

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-05: dashboard client de Marie (Maker, projets, factures)`
- Résultat attendu : dashboard client cloisonné (projets, factures) ; Vue d'ensemble sans boutons « Éditeur de câblage » / « Ouvrir l'éditeur », import conservé, en-tête sans lien « Éditeur », footer du site présent (crédits, mentions légales, documentation) : parcours vérifié de bout en bout dans le navigateur.

## Contraintes et limites

Mode dev uniquement : comptes de démonstration et base mémoire, aucun identifiant Cognito/MySQL réel. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
