---
id: "SKILL-PRESERVE-VUE-DESIGN"
titre: "Compétence — preserve-vue-design"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "preserve-vue-design"
description: "Adapter l’interface sans dégrader palette, couleurs de blocs et espacements."
---

# Compétence — preserve-vue-design

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Adapter l’interface sans dégrader palette, couleurs de blocs et espacements.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Adapter l’interface sans dégrader palette, couleurs de blocs et espacements.

### Procédure

Identifier le bon SFC, son `<style module>` et les tokens globaux. Conserver les classes CSS Modules partagées par les couleurs. Vérifier les comportements avec Vue Test Utils, les gaps avec tests de style et la maquette par capture quand accessible.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`src/components/` · `src/styles/blockColors.module.css` · `tests/cssModules.test.ts` · `AGENTS.md`
