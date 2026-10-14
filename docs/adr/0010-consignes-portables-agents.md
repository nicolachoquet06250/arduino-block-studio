---
id: "ADR-0010"
titre: "ADR-0010 — Instructions portables et agents spécialisés"
type: "adr"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# ADR-0010 — Instructions portables et agents spécialisés

## Contexte

Les assistants de développement utilisent des formats d’instructions différents pour une même base Vue 3/Arduino.

## Objectifs

Éviter une duplication de politique et assurer la traçabilité des changements quel que soit l’orchestrateur.

## Description

### Décision constatée

Un `AGENTS.md` canonique recense les règles de conception et les commandes ; les fichiers natifs (`CLAUDE.md`, `GEMINI.md`, Copilot, Cursor, Windsurf, Cline, Roo, Continue, Kiro, Junie et Aider) pointent sur ce référentiel. Les spécialisations de rôle et les skills sont versionnées, et des AGENTS.md locaux définissent les contraintes par dossier.

### Conséquences

Ajout d’adaptateurs et d’un contrôle statique par `npm run agents:check`. L’application et ses dépendances runtime ne sont pas modifiées par cette décision.

### Autres options

Copies complètes des mêmes instructions pour chaque orchestrateur : refusées (dérives probables) ; orchestration distante MCP : hors périmètre car non requise.

## Contraintes et limites

La découverte automatique des skills/subagents dépend des versions de chaque produit. Les fichiers d’instruction n’installent pas leurs CLI.

## Validation

Le validateur vérifie les fichiers référencés et les templates ; les builds/tests Vite continuent d’être gérés par la CI.

## Références

`AGENTS.md` · `docs/agents/README.md` · `docs/agents/ROUTING.md` · `scripts/validate-agent-files.mjs`
