---
id: "TEST-U035"
titre: "Exigence de test — creates matrix helper constants as top-level declarations"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — creates matrix helper constants as top-level declarations

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « creates matrix helper constants as top-level declarations ».

## Objectifs

Vérifier automatiquement le comportement : creates matrix helper constants as top-level declarations.

## Description

### Exigence vérifiable

Le test **TEST-U035** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts)
- Nom / identification : `creates matrix helper constants as top-level declarations`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(code).toContain('#include <LedControl.h>')
expect(code).toContain('LedControl lc = LedControl(12, 11, 10, 1);')
expect(code).toContain('const byte matrix_Coeur_2[8]')
expect(code).toContain('lc.setRow(0, row, matrix_Coeur_2[row]);')
expect(code).toContain('lc.shutdown(0, false);')
expect(code).toContain('const byte matrix_etoile_1_1[8]')
expect(code).toContain('const byte matrix_etoile_1_2[8]')
expect(code).toContain('String(analogRead(A0))')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/arduinoCode.test.ts` et contrôler le cas `creates matrix helper constants as top-level declarations`.

## Références

[`tests/unit/arduinoCode.test.ts`](../../tests/unit/arduinoCode.test.ts) · [Index des exigences](README.md)
