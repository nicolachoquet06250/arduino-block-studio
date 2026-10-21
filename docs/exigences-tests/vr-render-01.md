---
id: "VR-RENDER-01"
titre: "Exigence de test VR — CSS critique pour le DOM injecté par IWSDK"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — CSS critique pour le DOM injecté par IWSDK

## Contexte

L'atelier IWSDK doit rester fluide et stéréoscopique lorsque le navigateur Meta Quest entre dans une session immersive. Une image figée suivie de zones noires peut indiquer un rendu XR non alimenté.

## Objectifs

Supprimer les règles globales qui masquent les div internes au runtime WebXR.

## Description

### Exigence vérifiable

**VR-RENDER-01** : Le CSS VR n'emploie pas de sélecteur générique div:last-of-type masquant des conteneurs. L'entrée officielle de la carte et le masquage ciblé des boutons externes sont conservés.

### Scénario de test

- Fichier de test : [`tests/unit/vrImmersiveRendering.test.ts`](../../tests/unit/vrImmersiveRendering.test.ts)
- Nom / identification : `ne masque jamais les conteneurs arbitraires ajoutés par le runtime XR`
- Préconditions : le source de la VR et ses styles sont présents dans le dépôt.
- Résultat attendu : l'invariant concerné est respecté sans modifier les contrôles PC ou mobile.

## Contraintes et limites

Le test inspecte le HTML et le CSS avant de mesurer la visibilité des éléments dans un test DOM. Il ne simule pas le suivi HMD.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Guide VR](../../vr/README.md) · [Tests](../../tests/unit/vrImmersiveRendering.test.ts)
