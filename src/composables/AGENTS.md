---
id: "AGENT-SCOPE-SRC-COMPOSABLES"
titre: "Instructions locales — Composables Vue"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Composables Vue

## Contexte

Règles additionnelles applicables à `src/composables/`.

## Objectifs

Garantir les invariants du domaine composables vue sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Conserver le DnD et le timing dans des composables à durée de vie liée aux composants. Nettoyer timers via `onScopeDispose`; ne pas stocker un deuxième arbre d’instructions indépendant de Pinia. Prévoir refus des payloads malformés et erreurs de clipboard.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`src/composables/useBlockDnD.ts`, `useSimulationClock.ts`, `useCodeExport.ts`, `useToast.ts` · `AGENTS.md` (racine)
