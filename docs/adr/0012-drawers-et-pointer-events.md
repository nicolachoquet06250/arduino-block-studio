---
id: "ADR-0012"
titre: "ADR-0012 — Tiroirs responsive et Pointer Events"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-10-14"
---

# ADR-0012 — Tiroirs responsive et Pointer Events

## Contexte

Le projet doit rester identique visuellement sur desktop tout en gérant les écrans tactiles, et les exigences de test doivent être auditables.

## Objectifs

Formaliser les décisions structurelles et leurs effets sur la CI.

## Description

### Décision constatée

Conserver les panneaux originaux en flux desktop ; les disposer en tiroirs superposés par CSS uniquement sous 1024 px. Conserver HTML5 DnD pour la souris et ajouter Pointer Events pour tactile/stylet, avec état de geste partagé et cible résolue via elementFromPoint. Une temporisation de 1 seconde sans mouvement est requise avant activation, afin de conserver le scroll tactile natif ; la gestion non passive des événements touchmove ne bloque le défilement qu’après armement.

### Conséquences

Évite toute refonte du design desktop et toute dépendance drag-and-drop supplémentaire. Réclame des tests de gestes sur de vrais navigateurs ; le scroll tactile et la souris restent des interactions distinctes.

### Autres options

Refonte complète mobile et remplacement intégral du DnD HTML5 écartés pour préserver le comportement existant.

## Contraintes et limites

Sans prétention de tests Safari, Firefox ou appareils physiques ; Playwright exécute Chromium avec différents profils.

## Validation

Passage de `npm run agents:check`, `npm run typecheck`, `npm run test:coverage`, `npm run build` et `npm run test:e2e` dans le pipeline.

## Références

[Architecture](../technique/architecture.md) · [Spécifications](../specifications/24-drag-drop-tactile.md) · [Tests](../../tests/e2e/) · [Workflow](../../.github/workflows/coverage.yml)
