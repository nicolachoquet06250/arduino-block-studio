---
id: "GUIDE-AGENT-ROUTING"
titre: "Routage des agents spécialisés"
type: "guide"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Routage des agents spécialisés

## Contexte

Le projet expose plusieurs domaines techniques sans dépendre d’un orchestrateur propriétaire.

## Objectifs

Affecter les demandes à la bonne responsabilité et éviter les changements partiels entre éditeur, code Arduino et simulation.

## Description

### Sélection en fonction des fichiers / demande

| Zone à modifier | Agent principal | Compétence |
|---|---|---|
| Architecture, typage, plusieurs domaines | `architecture-reviewer` | Selon composant impacté |
| Vue, CSS Modules, palette, onglets | `vue-ui-engineer` | `preserve-vue-design` |
| Blocs, arborescence, DnD, exemples | `workspace-blocks-engineer` | `edit-block-tree` |
| `.ino`, C++, include, matrices en C++ | `arduino-codegen-engineer` | `build-arduino-sketch` |
| Simulation, horloge, LED, console | `simulator-engineer` | `extend-simulator` |
| Tests, couverture, CI | `test-quality-engineer` | `verify-vitest-coverage` |
| Spécifications, ADR, documentation | `docs-adr-engineer` | `sync-documentation` |

### Coordination

1. L’orchestrateur (ou l’utilisateur) choisit **un responsable** et les spécialistes nécessaires ; pas de magie : certains outils nécessitent une invocation manuelle.
2. Lire `AGENTS.md`, puis l’`AGENTS.md` local et les specs impactées.
3. Pour un nouveau bloc, coordonner au minimum **modèle + UI + codegen + simulation si implémentable + tests + documentation**.
4. Chaque spécialiste expose ce qu’il a réellement modifié, vérifié et laissé hors périmètre.
5. Respecter les dépendances : types/données → store/composables → composants/services → tests → documentation.

### Profils natifs disponibles

| Domaine | Claude Code | GitHub Copilot |
|---|---|---|
| Architecture et cohérence transversale | `.claude/agents/architecture-reviewer.md` | `.github/agents/architecture-reviewer.agent.md` |
| Interface Vue 3 et CSS Modules | `.claude/agents/vue-ui-engineer.md` | `.github/agents/vue-ui-engineer.agent.md` |
| Modèle de blocs et drag-and-drop | `.claude/agents/workspace-blocks-engineer.md` | `.github/agents/workspace-blocks-engineer.agent.md` |
| Génération Arduino .ino | `.claude/agents/arduino-codegen-engineer.md` | `.github/agents/arduino-codegen-engineer.agent.md` |
| Simulation pédagogique Arduino | `.claude/agents/simulator-engineer.md` | `.github/agents/simulator-engineer.agent.md` |
| Tests, non-régression et couverture V8 | `.claude/agents/test-quality-engineer.md` | `.github/agents/test-quality-engineer.agent.md` |
| Documentation technique, ADR et spécifications | `.claude/agents/docs-adr-engineer.md` | `.github/agents/docs-adr-engineer.agent.md` |

### Compétences partagées

| Procédure | Chemin |
|---|---|
| edit-block-tree | `.agents/skills/edit-block-tree/SKILL.md` |
| build-arduino-sketch | `.agents/skills/build-arduino-sketch/SKILL.md` |
| extend-simulator | `.agents/skills/extend-simulator/SKILL.md` |
| preserve-vue-design | `.agents/skills/preserve-vue-design/SKILL.md` |
| verify-vitest-coverage | `.agents/skills/verify-vitest-coverage/SKILL.md` |
| sync-documentation | `.agents/skills/sync-documentation/SKILL.md` |


## Contraintes et limites

Ces documents décrivent des rôles et des règles. Aucune orchestration automatique réseau/MCP, aucun agent autonome lancé en arrière-plan n’est livré.

## Validation

Lire `AGENTS.md`, lancer `npm run agents:check`, puis vérifier les profils du répertoire concerné.

## Références

`AGENTS.md` · `docs/agents/README.md` · `.claude/agents/` · `.github/agents/` · `.agents/skills/`
