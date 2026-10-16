---
id: "TEST-U233"
titre: "Exigence de test — compiler: invokes the local cpp-compiler package with a resolved GitHub Pages asset URL"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler: invokes the local cpp-compiler package with a resolved GitHub Pages asset URL

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le module local reçoit le sketch C++ et une URL absolue de ressources sous le préfixe Vite.

## Description

### Exigence et résultat attendu

Le module local reçoit le sketch C++ et une URL absolue de ressources sous le préfixe Vite.

### Réalisation automatisée

- Fichier de test : [`tests/unit/firmwareCompiler.test.ts`](../../tests/unit/firmwareCompiler.test.ts)
- Nom / identification : `compiler: invokes the local cpp-compiler package with a resolved GitHub Pages asset URL`
- Identifiant : `TEST-U233`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le module local reçoit le sketch C++ et une URL absolue de ressources sous le préfixe Vite.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/firmwareCompiler.test.ts) · [Registre](README.md)
