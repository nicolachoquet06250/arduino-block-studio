---
id: "TEST-U032"
titre: "Exigence de test — emits a minimal complete sketch"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — emits a minimal complete sketch

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « emits a minimal complete sketch ».

## Objectifs

Vérifier automatiquement le comportement : emits a minimal complete sketch.

## Description

### Exigence vérifiable

Le test **TEST-U032** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- Nom / identification : `emits a minimal complete sketch`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(code).toContain('#include <Arduino.h>')
expect(code).toContain('void setup() {')
expect(code).toContain('void loop() {')
expect(code).toContain('pinMode(13, OUTPUT);')
expect(code).toContain('digitalWrite(13, HIGH);')
expect(code).toContain('digitalWrite(13, LOW);')
expect(code.indexOf('digitalWrite(13, HIGH)')).toBeLessThan(code.indexOf('digitalWrite(13, LOW)'))
expect(code).toContain('delay(1000);')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/arduinoCode.test.ts` et contrôler le cas `emits a minimal complete sketch`.

## Références

[`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts) · [Index des exigences](README.md)
