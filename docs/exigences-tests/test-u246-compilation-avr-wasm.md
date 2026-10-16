---
id: "TEST-U246"
titre: "Exigence de test — component: compilation errors expose backend diagnostics and forbid firmware downloads"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — component: compilation errors expose backend diagnostics and forbid firmware downloads

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le dialogue présente les erreurs et cache les boutons de téléchargement.

## Description

### Exigence et résultat attendu

Le dialogue présente les erreurs et cache les boutons de téléchargement.

### Réalisation automatisée

- Fichier de test : [`tests/components/compiler.test.ts`](../../tests/components/compiler.test.ts)
- Nom / identification : `component: compilation errors expose backend diagnostics and forbid firmware downloads`
- Identifiant : `TEST-U246`
- Niveau : composant Vue / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le dialogue présente les erreurs et cache les boutons de téléchargement.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/components/compiler.test.ts) · [Registre](README.md)
