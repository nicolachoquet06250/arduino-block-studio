---
id: "E2E-R04"
titre: "Exigence de test — right drawer exposes the simulator and code tabs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — right drawer exposes the simulator and code tabs

## Contexte

Exigence associée au test E2E Playwright intitulé « right drawer exposes the simulator and code tabs ».

## Objectifs

Vérifier automatiquement le comportement : right drawer exposes the simulator and code tabs.

## Description

### Exigence vérifiable

Le test **E2E-R04** doit réussir dans son contexte d’exécution **mobile et tablette Chromium avec émulation tactile**, y compris quand la fenêtre ne mesure que 360 px de haut, sans avertissement de divergence fonctionnelle. Le conteneur central des composants garde sa hauteur naturelle, et le simulateur devient l'élément défilable. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `right drawer exposes the simulator and code tabs`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('#tab-btn-sim')).toBeVisible()
await expect(page.locator('#tab-btn-code')).toBeVisible()
// À 360 px de hauteur : bloc central non compressé et simulateur défilable.
// Le moniteur série doit être atteignable par défilement.
await expect(page.locator('#code-output')).toContainText('void loop()')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-R04"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [Index des exigences](README.md)
