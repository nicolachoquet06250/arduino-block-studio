---
id: "COMP-LANDING-11"
titre: "Exigence de test — hero home connecté Créer un projet sans Voir le câblage"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — hero home connecté Créer un projet sans Voir le câblage

## Contexte

Après connexion, le bouton de création remplace l’accès à la démo dans l’introduction. La capture du câblage reste cliquable.

## Objectifs

Hero home connecté : « Créer un projet », sans « Voir le câblage ».

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-11: connected hero becomes Créer un projet and Voir le câblage disappears`
- « Créer un projet » ouvre le formulaire de création via `/dashboard/projets#nouveau-projet`. L’introduction ne présente plus la mention mobile ni les liens « Essayer gratuitement » et « Voir le câblage ». La vignette de profil et l’accès à la démo par la capture de câblage restent disponibles.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)
