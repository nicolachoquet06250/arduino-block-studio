---
id: "TEST-U234"
titre: "Exigence de test — compiler: rejects missing firmware data rather than downloading a simulated result"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler: rejects missing firmware data rather than downloading a simulated result

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le téléchargement est refusé si le moteur renvoie un fichier vide ou sans données.

## Description

### Exigence et résultat attendu

Le téléchargement est refusé si le moteur renvoie un fichier vide ou sans données.

### Réalisation automatisée

- Fichier de test : [`tests/unit/firmwareCompiler.test.ts`](../../tests/unit/firmwareCompiler.test.ts)
- Nom / identification : `compiler: rejects missing firmware data rather than downloading a simulated result`
- Identifiant : `TEST-U234`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le téléchargement est refusé si le moteur renvoie un fichier vide ou sans données.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/firmwareCompiler.test.ts) · [Registre](README.md)
