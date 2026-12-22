---
id: "TEST-U050"
titre: "Exigence de test — spaces icons and labels within header buttons, and the two brand blocks"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — spaces icons and labels within header buttons, and the two brand blocks

## Contexte

Exigence associée au test de composants Vitest intitulé « spaces icons and labels within header buttons, and the two brand blocks ».

## Objectifs

Vérifier automatiquement le comportement : spaces icons and labels within header buttons, and the two brand blocks.

## Description

La documentation utilise la marque commune avec le libellé de section « Doc » et le contexte « Documentation et référence des blocs ».

### Exigence vérifiable

Le test **TEST-U050** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- Nom / identification : `spaces icons and labels within header buttons, and the two brand blocks`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

Le nouveau pictogramme et son mot-symbole conservent un espacement de **8 px** dans `.brandLogo`. La séparation des actions d'en-tête reste de 12 px ; les boutons conservent leurs propres espacements.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(start, `.${selector}`).toBeGreaterThan(-1)
expect(declarations, `.${selector}`).toContain(`gap: ${gap}px;`)
expect(declarations, `.${selector}`).not.toContain('margin-inline-end:')
expect(header).toContain('gap: 12px;') // The navigation buttons keep their existing separation.
expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
expect(declarations).toContain(`gap: ${gap}px;`)
expect(read('app/components/ArduinoSimulator.vue').match(/\$style\.peripheralCaption/g)).toHaveLength(3)
expect(read('app/components/WorkspaceBlock.vue')).toContain('column-gap: 8px;')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/cssModules.test.ts` et contrôler le cas `spaces icons and labels within header buttons, and the two brand blocks`.

## Références

[`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts) · [Index des exigences](README.md)
