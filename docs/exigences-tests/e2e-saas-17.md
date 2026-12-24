---
id: "E2E-SAAS-17"
titre: "Exigence de test — éditeur connecté, projets cloud retrouvés et ouverts"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — éditeur connecté, projets cloud retrouvés et ouverts

## Contexte

SPEC-79 : le bénéfice cloud doit exister dans l’éditeur, pas seulement au dashboard.

## Objectifs

Sur un navigateur vierge, le compte Maker voit le projet initial comme local. Reporter son import conserve cet état. Ouvrir un projet cloud affiche ensuite l’état enregistré.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-17: éditeur connecté, projets cloud retrouvés et ouverts, indicateur synchro`
- Résultat attendu : indicateur `data-cloud-state=enregistre`, Feu tricolore et Distributeur croquettes listés et ouverts.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [SPEC-80](../specifications/80-pages-legales-parcours-vente.md) · [Index des exigences](README.md)
