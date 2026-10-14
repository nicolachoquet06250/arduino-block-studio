---
id: "SKILL-VERIFY-VITEST-COVERAGE"
titre: "Compétence — verify-vitest-coverage"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "verify-vitest-coverage"
description: "Valider types, tests, couverture V8 et build du projet."
---

# Compétence — verify-vitest-coverage

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Valider types, tests, couverture V8 et build du projet.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Valider types, tests, couverture V8 et build du projet.

### Procédure

Exécuter `npm run agents:check`, `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:requirements:check`, `npm test`, `npm run test:coverage`, `npm run test:e2e`, `npm run build`. Si npm inaccessible, l’indiquer et ne pas affirmer un succès. Lire le rapport HTML/LCOV et surveiller le workflow de couverture.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`vite.config.ts` · `.github/workflows/coverage.yml` · `docs/technique/tests-et-validation.md` · `AGENTS.md`
