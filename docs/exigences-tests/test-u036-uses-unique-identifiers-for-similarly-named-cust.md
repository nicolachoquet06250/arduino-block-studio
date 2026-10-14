---
id: "TEST-U036"
titre: "Exigence de test — uses unique identifiers for similarly named custom matrix blocks"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — uses unique identifiers for similarly named custom matrix blocks

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « uses unique identifiers for similarly named custom matrix blocks ».

## Objectifs

Vérifier automatiquement le comportement : uses unique identifiers for similarly named custom matrix blocks.

## Description

### Exigence vérifiable

Le test **TEST-U036** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- Nom / identification : `uses unique identifiers for similarly named custom matrix blocks`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(code).toContain('const byte matrix_etoile_1_1[8]')
expect(code).toContain('const byte matrix_etoile_1_2[8]')
expect(code).toContain('String(analogRead(A0))')
expect(generateArduinoCode([block])).toContain('Serial.println("A \\"quoted\\" value\\n");')
expect(sanitizeIdentifier('1 étoile')).toBe('image_1_etoile')
expect(sanitizeIdentifier('')).toBe('MonMotif')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/arduinoCode.test.ts` et contrôler le cas `uses unique identifiers for similarly named custom matrix blocks`.

## Références

[`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts) · [Index des exigences](README.md)
