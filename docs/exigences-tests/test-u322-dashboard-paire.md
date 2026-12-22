---
id: "TEST-U322"
titre: Exigence de test - COMP-DASH3-04 recherche dashboard resserree
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-DASH3-04 recherche dashboard resserree

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-DASH3-04 recherche dashboard resserree

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH3-04 recherche dashboard resserree

## Description

### Exigence vérifiable

Le test **TEST-U322** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardPair.test.ts`](../../tests/components/dashboardPair.test.ts)
- Nom / identification : `COMP-DASH3-04 recherche dashboard resserree`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le tableau de bord utilise le composant de recherche partagé. Le champ sur ordinateur mesure 51 px de haut sur la maquette. La ligne occupe toute la largeur de la colonne.

```typescript
const dash = readFileSync('app/pages/dashboard.vue', 'utf8')
expect(dash).toContain('<DashboardSettingsSearch')
const search = readFileSync('app/components/saas/DashboardSettingsSearch.vue', 'utf8')
expect(search).toMatch(/\.field \.search input\s*\{[^}]*height: 51px/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardPair.test.ts` et contrôler le cas `COMP-DASH3-04 recherche dashboard resserree

## Références

[`tests/components/dashboardPair.test.ts`](../../tests/components/dashboardPair.test.ts) · [Index des exigences](README.md)
