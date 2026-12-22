---
id: "COMP-LANDING-09"
titre: "Exigence de test — Liens du pied de page étendu de l’accueil"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — Liens du pied de page étendu de l’accueil

## Contexte

L’accueil utilise la variante étendue de `AppFooter.vue`. Le pied de page compact reste disponible sur les autres pages.

## Objectifs

Garder les crédits, le copyright, les liens du projet et les liens légaux dans le même ordre. Le dernier lien mène à la documentation.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-09: the expanded home footer keeps the editor links and adds documentation`
- Résultat attendu : Les huit liens sont présents. Le lien Documentation pointe vers `/docs/` et son icône décorative est masquée aux lecteurs d’écran.

## Contraintes et limites

La variante étendue aligne les liens à gauche. Le test E2E-SAAS-33 couvre l’alignement à droite des liens du pied compact.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
