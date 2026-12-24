---
id: "COMP-LANDING-08"
titre: "Exigence de test — FAQ de l’accueil ouverte par défaut"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — FAQ de l’accueil ouverte par défaut

## Contexte

La maquette de l’accueil présente les réponses sur les tarifs dès l’ouverture de la page.

## Objectifs

Vérifier que les quatre questions de l’accueil déconnecté s’ouvrent indépendamment et que chaque question garde un chevron décoratif à droite.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-08: homepage shows four independently expandable pricing answers with a right marker`
- Résultat attendu : les quatre éléments `details` sont ouverts, sans attribut `name`. Chaque `summary` se termine par une icône SVG marquée `aria-hidden`.

## Contraintes et limites

E2E-SAAS-12 vérifie le repli indépendant dans le navigateur. E2E-SAAS-13 couvre l’accordéon exclusif réservé à `/abonnements`.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
