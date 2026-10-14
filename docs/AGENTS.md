---
id: "AGENT-SCOPE-DOCS-DOCS"
titre: "Instructions locales — Documentation à partir du code"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Documentation à partir du code

## Contexte

Règles additionnelles applicables à `docs/`.

## Objectifs

Garantir les invariants du domaine documentation à partir du code sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Tous les `.md` respectent `docs/TEMPLATE.md` : cinq clés de frontmatter et six sections dans l’ordre. Toujours citer le vrai chemin du code. Une spec par fonctionnalité ; une ADR par décision vérifiable. Mettre à jour `docs/README.md` et distinguer présent/futur.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`docs/TEMPLATE.md`, `docs/README.md`, `docs/specifications/`, `docs/adr/`, `docs/technique/` · `AGENTS.md` (racine)
