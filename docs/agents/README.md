---
id: "GUIDE-AGENTS"
titre: "Agentification et compatibilité des orchestrateurs"
type: "guide"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Agentification et compatibilité des orchestrateurs

## Contexte

Le dépôt dispose d’un référentiel d’instructions commun et d’adaptateurs propres aux outils existants.

## Objectifs

Permettre une maintenance IA portable, responsable par domaine et documentée.

## Description

### Référentiel et extensions

- **Source de vérité** : `AGENTS.md`. Consignes spécialisées : `src/**/AGENTS.md`, `tests/AGENTS.md`, `docs/AGENTS.md`.
- **Routage** : [`ROUTING.md`](ROUTING.md).
- **Agents sélectionnables** : `.claude/agents/*.md`, `.github/agents/*.agent.md`.
- **Skills réutilisables** : `.agents/skills/*/SKILL.md`.
- **Contrôle automatique** : `npm run agents:check`.

### Orchestrateurs et chemins natifs

| Orchestrateur | Fichier(s) |
|---|---|
| OpenAI Codex / OpenCode / autres agents AGENTS.md | AGENTS.md (racine et dossiers) |
| Claude Code | CLAUDE.md (import `@AGENTS.md`) + `.claude/agents/*.md` |
| Gemini CLI | GEMINI.md |
| GitHub Copilot / VS Code | `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`, `.github/agents/*.agent.md` |
| Cursor | `.cursor/rules/*.mdc` et `AGENTS.md` |
| Windsurf / Cascade | `.windsurf/rules/*.md` et `AGENTS.md` |
| Cline | `.clinerules/*.md` |
| Roo Code | `.roo/rules/*.md` |
| Continue | `.continue/rules/*.md` |
| Kiro | `.kiro/steering/*.md` et `AGENTS.md` |
| JetBrains Junie | `AGENTS.md` et `.junie/playbook.md` |
| Aider | `.aider.conf.yml` → `CONVENTIONS.md` |

### Nouvelle fonctionnalité

Relire la spec existante ; identifier le propriétaire ; modifier types, données, stores, composants, génération et simulation selon besoin ; écrire des tests ; ajouter/mettre à jour les fichiers docs. Pour un nouveau bloc, éviter le cas où le bloc apparaît dans la palette mais n’est jamais compilé.

### Mise à jour de la configuration

Toute évolution des règles doit commencer par `AGENTS.md`. Maintenir les adaptateurs succincts et contrôlés pour prévenir les divergences. Ne pas ajouter une règle de portée globale propre à un outil qui contredirait la source canonique.

## Contraintes et limites

« Tous les orchestrateurs » signifie ici la couverture des principaux formats identifiés en 2026 ; aucun fichier ne garantit qu’un outil inconnu ou une future version le chargera. Les formats et niveaux de support peuvent évoluer.

## Validation

Exécuter `npm run agents:check` (format/frontmatter, chemins clés, rôle/skill, redirections), puis la CI normale du projet.

## Références

`AGENTS.md` · [`ROUTING.md`](ROUTING.md) · [`docs/TEMPLATE.md`](../TEMPLATE.md) · [`docs/README.md`](../README.md)
