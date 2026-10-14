---
id: "TEST-U034"
titre: "Exigence de test — includes Servo support with an attached instance for the correct pin"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — includes Servo support with an attached instance for the correct pin

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « includes Servo support with an attached instance for the correct pin ».

## Objectifs

Vérifier automatiquement le comportement : includes Servo support with an attached instance for the correct pin.

## Description

### Exigence vérifiable

Le test **TEST-U034** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- Nom / identification : `includes Servo support with an attached instance for the correct pin`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(code).toContain('#include <Servo.h>')
expect(code).toContain('Servo servoPin6;')
expect(code).toContain('servoPin6.attach(6);')
expect(code).toContain('servoPin6.write(45);')
expect(code).toContain('#include <LedControl.h>')
expect(code).toContain('LedControl lc = LedControl(12, 11, 10, 1);')
expect(code).toContain('const byte matrix_Coeur_2[8]')
expect(code).toContain('lc.setRow(0, row, matrix_Coeur_2[row]);')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/arduinoCode.test.ts` et contrôler le cas `includes Servo support with an attached instance for the correct pin`.

## Références

[`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts) · [Index des exigences](README.md)
