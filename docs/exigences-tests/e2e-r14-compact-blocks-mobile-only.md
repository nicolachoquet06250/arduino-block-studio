---
id: "E2E-R14"
titre: "Exigence de test — blocs compacts uniquement sur smartphone"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — blocs compacts uniquement sur smartphone

## Contexte

La densification des cartes de blocs doit s'appliquer uniquement au viewport mobile, sans impacter les écrans de type tablette.

## Objectifs

Vérifier automatiquement les espacements, la hauteur visuelle et la présence du bouton de suppression sur téléphone, ainsi que la conservation du style original sur tablette.

## Description

### Exigence vérifiable

Sous 390 px de largeur, l'espacement des cartes doit être de 6 px et leur padding supérieur de 7 px ; le bouton de suppression doit être visible. À 820 px, l'espacement original de 10 px et le padding de 12 px doivent être conservés.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `compact block cards are restricted to phone-sized screens`
- Classification : E2E Playwright
- Préconditions : projet Blink chargé dans le navigateur Chromium mobile
- Résultat attendu : le CSS calculé respecte les deux gabarits.

### Assertions mesurables

Le test interroge `getComputedStyle` des cartes et du bouton « Supprimer », puis compare les styles calculés avant et après redimensionnement.

## Contraintes et limites

Cette vérification automatisée ne couvre pas le rendu physique sur Safari iOS, ni les marques de téléphones particulières.

## Validation

Exécuter `npm run test:e2e:mobile -- --grep "E2E-R14"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [Spécification](../specifications/51-blocs-compacts-mobile.md)
