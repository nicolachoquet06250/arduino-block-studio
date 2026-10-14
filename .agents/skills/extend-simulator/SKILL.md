---
id: "SKILL-EXTEND-SIMULATOR"
titre: "Compétence — extend-simulator"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "extend-simulator"
description: "Ajouter ou corriger une instruction du simulateur pédagogique."
---

# Compétence — extend-simulator

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Ajouter ou corriger une instruction du simulateur pédagogique.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Ajouter ou corriger une instruction du simulateur pédagogique.

### Procédure

Examiner les blocs pris en charge dans `src/stores/simulator.ts`, l’horloge `src/composables/useSimulationClock.ts` et les panneaux du simulateur. Simuler uniquement les effets réellement implémentés et tester le reset, les délais et la grille.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`src/stores/simulator.ts` · `tests/simulator.test.ts` · `AGENTS.md`
