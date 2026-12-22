---
id: "COMP-LANDING-09"
titre: "Exigence de test — footer home identique à l'éditeur plus lien documentation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — footer home identique à l'éditeur plus lien documentation

## Contexte

Demande de Nicolas le 2026-12-17 : « Je veux le meme footer sur la home que dans l'editeur (en rajoutant le lien de la doc) ». Le footer de l'éditeur est extrait en composant partagé `AppFooter.vue`, réutilisé par l'éditeur et par la home avec la prop `documentation`.

## Objectifs

Vérifier que l’accueil conserve les crédits, le copyright et les liens de l’éditeur. Le lien Documentation vers `/docs/` clôt la navigation. Les icônes SVG de la maquette identifient les liens LinkedIn, GitHub et Documentation.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-09: home footer is the editor footer plus the documentation link`
- Résultat attendu : le contenu, les destinations, l’ordre des liens et les quatre icônes de l’accueil correspondent à la maquette et aux liens du projet.

## Contraintes et limites

La vérification du rendu du pied de page se fait dans le navigateur.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
