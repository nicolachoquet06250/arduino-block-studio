---
id: "COMP-LANDING-09"
titre: "Exigence de test — footer home identique à l'éditeur plus lien documentation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — footer home identique à l'éditeur plus lien documentation

## Contexte

Demande de Nicolas le 2026-12-17 : « Je veux le meme footer sur la home que dans l'editeur (en rajoutant le lien de la doc) ». Le footer de l'éditeur est extrait en composant partagé `AppFooter.vue`, réutilisé par l'éditeur et par la home avec la prop `documentation`.

## Objectifs

Valider automatiquement : crédits, copyright et liens du footer éditeur présents sur la home, lien Documentation `/docs/` ajouté à droite sur la deuxième ligne du footer (fin de la nav, `margin-left: auto`, demande Nicolas 2026-12-17 : « mettre a droite sur la 2em ligne de footer »), ordre des liens stable.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-09: home footer is the editor footer plus the documentation link`
- Résultat attendu : même contenu que le footer de l'éditeur, plus le lien Documentation ; le footer éditeur sans la prop reste inchangé (couvert par le test existant de `components.test.ts`).

## Contraintes et limites

L'identité visuelle est prouvée par captures home/éditeur ; le test composant verrouille le contenu et les liens.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
