---
id: "SPEC68-LANDING-U03"
titre: "Exigence de test — landing page: pricing tiers and the simulator link also opens the editor"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: pricing tiers and the simulator link also opens the editor

## Contexte

La landing page présente les trois offres tarifaires proposées (Découverte, Maker,
Classe & Pro) et un lien secondaire « Voir le simulateur », qui doit lui aussi ouvrir
l'éditeur, où vit le simulateur.

## Objectifs

Valider le comportement : shows the three pricing tiers and the simulator link also opens the editor.

## Description

### Exigence et résultat attendu

Le comportement « shows the three pricing tiers and the simulator link also opens the editor »
est vérifié automatiquement : les trois offres et leurs prix (0 €, 9 €, 19 €) sont
affichés, et le lien « Voir le simulateur » pointe vers l'URL de l'éditeur.

### Réalisation automatisée

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-03: shows the three pricing tiers and the simulator link also opens the editor`
- Identifiant : `SPEC68-LANDING-U03`
- Niveau : Vitest composants
- Préconditions : composant monté seul, sans store
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md).

## Contraintes et limites

Les tarifs affichés sont des propositions commerciales, sans système de paiement derrière.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/components/landingPage.test.ts) · [Registre](README.md)
