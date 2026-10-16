---
id: "E2E-C03"
titre: "Exigence de test — mobile and tablet headers expose the Compiler action next to Simuler"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — mobile and tablet headers expose the Compiler action next to Simuler

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le bouton est utilisable et visible sur les profils tablette et mobile.

## Description

### Exigence et résultat attendu

Le bouton est utilisable et visible sur les profils tablette et mobile.

### Réalisation automatisée

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `mobile and tablet headers expose the Compiler action next to Simuler`
- Identifiant : `E2E-C03`
- Niveau : E2E Chromium
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le bouton est utilisable et visible sur les profils tablette et mobile.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:e2e`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/e2e/compiler.spec.ts) · [Registre](README.md)
