---
id: "TEST-U270"
titre: "Exigence de test — COMP-REDESIGN-03: consomme les tokens largement dans les composants"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-REDESIGN-03: consomme les tokens largement dans les composants

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-REDESIGN-03: consomme les tokens largement dans les composants ».

## Objectifs

Vérifier automatiquement le comportement : COMP-REDESIGN-03: consomme les tokens largement dans les composants.

## Description

### Exigence vérifiable

Le test **TEST-U270** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/redesignTokens.test.ts`](../../tests/components/redesignTokens.test.ts)
- Nom / identification : `COMP-REDESIGN-03: consomme les tokens largement dans les composants`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(components).toHaveLength(12)
expect(source, filename).toContain('<style module>')
expect(source, filename).not.toMatch(/@tailwind|@apply|\btailwind\.config\b/)
expect(source, filename).not.toMatch(/class="(?:bg-|p-|flex|border-|text-)/)
expect(colors).toContain(`.${name} { background-color: ${background}`)
expect(read(`app/components/${file}`)).toContain('blockColors[')
expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
expect(declarations).toContain(`gap: ${gap}px;`)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/redesignTokens.test.ts` et contrôler le cas `COMP-REDESIGN-03: consomme les tokens largement dans les composants`.

## Références

[`tests/components/redesignTokens.test.ts`](../../tests/components/redesignTokens.test.ts) · [Index des exigences](README.md)
