---
id: "AGENT-SCOPE-SRC-COMPONENTS"
titre: "Instructions locales — SFC Vue et présentation"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Instructions locales — SFC Vue et présentation

## Contexte

Règles additionnelles applicables à `app/components/`.

## Objectifs

Garantir les invariants du domaine sfc vue et présentation sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Modifier les composants `<script setup lang="ts">` et leurs `<style module>` sans déplacer la logique métier des stores/services. Garder les événements/props typés, les attributs `data-*` nécessaires aux tests et l’accessibilité. Vérifier les espaces et couleurs de l’UI et appeler `nextTick()` dans les tests DOM.

**Jamais de cartes imbriquées** (règle Nicolas, 2026-12-18) : aucun composant carte ne contient une autre carte ; sections plates, séparateurs et fond de page pour la hiérarchie, cartes simples uniquement.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`app/components/WorkspaceBlock.vue`, `BlockPalette.vue`, `RightSidebar.vue`, `ArduinoSimulator.vue`, `tests/components.test.ts`, `tests/cssModules.test.ts` · `AGENTS.md` (racine)
