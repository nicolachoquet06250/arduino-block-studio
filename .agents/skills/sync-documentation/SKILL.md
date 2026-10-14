---
id: "SKILL-SYNC-DOCUMENTATION"
titre: "Compétence — sync-documentation"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "sync-documentation"
description: "Mettre à jour specs, ADR et documentation technique à partir du code."
---

# Compétence — sync-documentation

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Mettre à jour specs, ADR et documentation technique à partir du code.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Mettre à jour specs, ADR et documentation technique à partir du code.

### Procédure

Lire le code et `docs/TEMPLATE.md`. Respecter les cinq champs frontmatter et les six sections obligatoires ; rédiger une spec par fonctionnalité et ADR uniquement si décision structurante. Mettre à jour `docs/README.md` et vérifier les liens.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`docs/TEMPLATE.md` · `docs/README.md` · `docs/specifications/` · `AGENTS.md`
