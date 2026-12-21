---
id: "TEST-U272"
titre: "Exigence de test - COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A ».

## Objectifs

Vérifier automatiquement le comportement : COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A.

## Description

### Exigence vérifiable

Le test **TEST-U272** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/blockRedesignA.test.ts`](../../tests/components/blockRedesignA.test.ts)
- Nom / identification : `COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A`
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

Exécuter `npm run test:components -- tests/components/blockRedesignA.test.ts` et contrôler le cas `COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A`.

## Références

[`tests/components/blockRedesignA.test.ts`](../../tests/components/blockRedesignA.test.ts) · [Index des exigences](README.md)
