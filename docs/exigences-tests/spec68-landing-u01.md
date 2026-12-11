---
id: "SPEC68-LANDING-U01"
titre: "Exigence de test — landing page: hero title with the real logo and the real editor screenshot"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: hero title with the real logo and the real editor screenshot

## Contexte

La landing page est la page d'accueil du site et doit présenter le produit avec ses
vrais visuels : le logo officiel et une capture réelle de l'éditeur.

## Objectifs

Valider le comportement : renders the hero title with the real logo and the real editor screenshot.

## Description

### Exigence et résultat attendu

Le comportement « renders the hero title with the real logo and the real editor screenshot »
est vérifié automatiquement : le titre du hero est présent, le logo pointe vers
`brand/logo-complet.webp` et la capture vers `landing/editor-screenshot.png`.

### Réalisation automatisée

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-01: renders the hero title with the real logo and the real editor screenshot`
- Identifiant : `SPEC68-LANDING-U01`
- Niveau : Vitest composants
- Préconditions : composant monté seul, sans store
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md).

## Contraintes et limites

Aucune image générée par IA n'est utilisée ; le logo et la capture sont des actifs
réels du dépôt.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/components/landingPage.test.ts) · [Registre](README.md)
