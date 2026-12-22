---
id: "E2E-SAAS-23"
titre: "Exigence de test — home connectée vignette et droits Découverte"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — home connectée vignette et droits Découverte

## Contexte

L’accueil connecté donne accès au profil et aux projets. L’éditeur utilise les droits du plan Découverte.

## Objectifs

Contrôler la création d’un projet depuis l’accueil et les droits de la session Découverte.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-23: home connectée vignette profil, Découverte compile mais import et partage refusés`
- Résultat attendu : Le profil et « Créer un projet » sont accessibles. Le bouton ouvre le formulaire sur `/dashboard/projets`. « Voir le câblage » et la mention mobile disparaissent. La capture donne toujours accès au câblage. La compilation fonctionne et le serveur refuse le partage en 403.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)
