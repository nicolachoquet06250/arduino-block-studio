---
id: "E2E-R03"
titre: "Exigence de test — left drawer opens and closes without changing its category UI"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — left drawer opens and closes without changing its category UI

## Contexte

Exigence associée au test E2E Playwright intitulé « left drawer opens and closes without changing its category UI ».

## Objectifs

Vérifier automatiquement le comportement : left drawer opens and closes without changing its category UI.

## Description

La recherche ouverte ordonne verticalement les résultats, le programme et le catalogue des bibliothèques. La commande de retour puis le clic sur le fond du tiroir rouvert sont vérifiés séparément. Après un ajout au clavier, le bouton d’ouverture retrouve le focus.

### Exigence vérifiable

Le test **E2E-R03** doit réussir dans son contexte d’exécution **mobile et tablette Chromium avec émulation tactile**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `left drawer opens and closes without changing its category UI`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('#mobile-palette')).toBeVisible()
await expect(paletteBlock(page,'delay')).toBeVisible()
await expect(page.locator('#mobile-palette')).toBeHidden()
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-R03"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [Index des exigences](README.md)
