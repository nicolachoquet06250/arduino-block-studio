---
id: "AGENT-SCOPE-SRC-SERVICES"
titre: "Instructions locales — Générateur Arduino C++"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Générateur Arduino C++

## Contexte

Règles additionnelles applicables à `src/services/`.

## Objectifs

Garantir les invariants du domaine générateur arduino c++ sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Maintenir `generateArduinoCode` pur et déterministe. Préserver les constantes `byte[8]`, la génération des servomoteurs selon les broches, les includes conditionnels, l’échappement et la traduction de `{A0}`. Tester les sketches et les valeurs limites.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`src/services/arduinoCode.ts`, `tests/arduinoCode.test.ts`, `docs/technique/generation-code.md` · `AGENTS.md` (racine)
