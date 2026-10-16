---
id: "COMP-EXAMPLES-01"
titre: "Exigence de test — component: examples dropdown remains open until outside click or example selection"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — component: examples dropdown remains open until outside click or example selection

## Contexte

Le menu « Exemples » de l'en-tête ne doit pas se fermer prématurément lorsque le pointeur quitte le menu ou revient sur le bouton.

## Objectifs

Vérifier la gestion explicite de l'ouverture et de la fermeture au clic, indépendamment du survol.

## Description

### Exigence vérifiable

Le survol seul n'ouvre pas le menu. Après un clic sur le bouton, le menu reste ouvert malgré un `mouseleave`, un clic sur le bouton ou un clic dans le menu. Un `pointerdown` à l'extérieur le ferme. Cliquer sur un exemple le ferme également.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: examples dropdown remains open until outside click or example selection`
- Classification : Vue Test Utils / jsdom
- Résultat attendu : l'état `aria-expanded` suit ces règles.

## Contraintes et limites

Les tests Playwright complètent cette vérification par un contrôle de la visibilité réelle du menu.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et `npm run test:e2e`.

## Références

[`AppHeader.vue`](../../src/components/AppHeader.vue) · [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Registre](README.md)
