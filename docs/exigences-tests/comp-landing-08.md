---
id: "COMP-LANDING-08"
titre: "Exigence de test — FAQ de l’accueil dépliée avec chevrons"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — FAQ de l’accueil dépliée avec chevrons

## Contexte

La page d’accueil affiche les réponses aux questions tarifaires. Le composant partagé `PricingSection.vue` réserve l’accordéon exclusif à `/abonnements`.

## Objectifs

Vérifier que les quatre réponses sont ouvertes au chargement. La première explique aussi le prorata. Chaque question garde son chevron à droite.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-08: home FAQ starts expanded with independent answers and right markers`
- Résultat attendu : Chaque élément `details` porte l’attribut `open` et reste indépendant. Le chevron SVG décoratif termine le résumé.

## Contraintes et limites

Le test E2E-SAAS-13 vérifie séparément le comportement exclusif sur la page des abonnements.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
