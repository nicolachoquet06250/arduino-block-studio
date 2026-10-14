---
id: "TEST-U046"
titre: "Exigence de test — declares SFC CSS Modules for every Vue component"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — declares SFC CSS Modules for every Vue component

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « declares SFC CSS Modules for every Vue component ».

## Objectifs

Vérifier automatiquement le comportement : declares SFC CSS Modules for every Vue component.

## Description

### Exigence vérifiable

Le test **TEST-U046** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/cssModules.test.ts`](../../tests/cssModules.test.ts)
- Nom / identification : `declares SFC CSS Modules for every Vue component`
- Classification : unitaire / intégration Vitest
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
expect(read(`src/components/${file}`)).toContain('blockColors[')
expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
expect(declarations).toContain(`gap: ${gap}px;`)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm test -- tests/cssModules.test.ts` et contrôler le cas `declares SFC CSS Modules for every Vue component`.

## Références

[`tests/cssModules.test.ts`](../../tests/cssModules.test.ts) · [Index des exigences](README.md)
