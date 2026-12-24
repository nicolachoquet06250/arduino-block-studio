---
id: "E2E-R14"
titre: "Exigence de test — blocs compacts uniquement sur smartphone"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — blocs compacts uniquement sur smartphone

## Contexte

La densification des cartes de blocs doit s'appliquer uniquement au viewport mobile, sans impacter les écrans de type tablette.

## Objectifs

Vérifier automatiquement les espacements, la hauteur visuelle et la présence du bouton de suppression sur téléphone, ainsi que la conservation du style original sur tablette.

## Description

### Exigence vérifiable

À 390 px, les lignes de l’en-tête du bloc sont espacées de 6 px avec une marge intérieure haute de 9 px. Le bouton de suppression reste visible. À 820 px, ces valeurs passent à 10 px et à 14 px.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `compact block cards are restricted to phone-sized screens`
- Classification : E2E Playwright
- Préconditions : projet Blink chargé dans le navigateur Chromium mobile
- Résultat attendu : le CSS calculé respecte les deux gabarits.

### Assertions mesurables

Le test interroge `getComputedStyle` des en-têtes et du bouton « Supprimer », puis compare les styles calculés avant et après redimensionnement.

## Contraintes et limites

Cette vérification automatisée ne couvre pas le rendu physique sur Safari iOS, ni les marques de téléphones particulières.

## Validation

Exécuter `npm run test:e2e:mobile -- --grep "E2E-R14"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [Spécification](../specifications/51-blocs-compacts-mobile.md)
