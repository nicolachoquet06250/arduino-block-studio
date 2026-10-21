---
id: "VR-RENDER-02"
titre: "Exigence de test VR — Transparence du verre sans passe transmissive"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — Transparence du verre sans passe transmissive

## Contexte

L'atelier IWSDK doit rester fluide et stéréoscopique lorsque le navigateur Meta Quest entre dans une session immersive. Une image figée suivie de zones noires peut indiquer un rendu XR non alimenté.

## Objectifs

Éviter la passe de refraction de MeshPhysicalMaterial dans le rendu stéréo, tout en préservant la transparence et les reflets.

## Description

### Exigence vérifiable

**VR-RENDER-02** : Les vitres de la baie emploient MeshStandardMaterial transparent, sans transmission non nulle et sans écriture de profondeur.

### Scénario de test

- Fichier de test : [`tests/unit/vrImmersiveRendering.test.ts`](../../tests/unit/vrImmersiveRendering.test.ts)
- Nom / identification : `n’utilise pas la passe de réfraction multi-rendu du verre en stéréoscopie`
- Préconditions : le source de la VR et ses styles sont présents dans le dépôt.
- Résultat attendu : l'invariant concerné est respecté sans modifier les contrôles PC ou mobile.

## Contraintes et limites

Le rendu final en Quest doit encore être contrôlé physiquement. Le test statique protège le choix de matériau.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Guide VR](../../vr/README.md) · [Tests](../../tests/unit/vrImmersiveRendering.test.ts)
