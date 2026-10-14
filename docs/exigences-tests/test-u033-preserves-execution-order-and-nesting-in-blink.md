---
id: "TEST-U033"
titre: "Exigence de test — preserves execution order and nesting in Blink"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — preserves execution order and nesting in Blink

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « preserves execution order and nesting in Blink ».

## Objectifs

Vérifier automatiquement le comportement : preserves execution order and nesting in Blink.

## Description

### Exigence vérifiable

Le test **TEST-U033** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- Nom / identification : `preserves execution order and nesting in Blink`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(code).toContain('pinMode(13, OUTPUT);')
expect(code).toContain('digitalWrite(13, HIGH);')
expect(code).toContain('digitalWrite(13, LOW);')
expect(code.indexOf('digitalWrite(13, HIGH)')).toBeLessThan(code.indexOf('digitalWrite(13, LOW)'))
expect(code).toContain('delay(1000);')
expect(code).toContain('#include <Servo.h>')
expect(code).toContain('Servo servoPin6;')
expect(code).toContain('servoPin6.attach(6);')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/arduinoCode.test.ts` et contrôler le cas `preserves execution order and nesting in Blink`.

## Références

[`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts) · [Index des exigences](README.md)
