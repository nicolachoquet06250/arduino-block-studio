---
id: "AGENT-SCOPE-SRC-STYLES"
titre: "Instructions locales — CSS Modules et design"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-12-16"
---

# Instructions locales — CSS Modules et design

## Contexte

Règles additionnelles applicables à `app/assets/css/`.

## Objectifs

Garantir les invariants du domaine css modules et design sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Respecter la palette d’origine et la sémantique de `blockColors.module.css`. Les CSS Modules SFC sont la norme ; `global.css` reste limité aux tokens et règles générales. Ne pas réintroduire Tailwind, PostCSS ou les coins/espacements génériques sans demande.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`app/assets/css/blockColors.module.css`, `app/assets/css/global.css`, `tests/cssModules.test.ts` · `AGENTS.md` (racine)
