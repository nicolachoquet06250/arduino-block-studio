---
id: "NB-01"
titre: "Exigence de test — ten new blocks expose correct modes and produce expected Arduino C++"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — ten new blocks expose correct modes and produce expected Arduino C++

## Contexte

La bibliothèque de blocs doit produire du C++ Arduino cohérent pour les dix nouveaux blocs et leurs compositions.

## Objectifs

Vérifier le catalogue, les modes C++, les bibliothèques EEPROM/Wire et les expressions imbriquées.

## Description

### Réalisation automatisée

- Fichier de test : [`tests/unit/newArduinoBlocks.test.ts`](../../tests/unit/newArduinoBlocks.test.ts)
- Nom / identification : `NB-01: ten new blocks expose correct modes and produce expected Arduino C++`
- Identifiant : `NB-01`
- Niveau : test unitaire Vitest
- Résultat attendu : génération cohérente de chaque instruction, type de sortie et expression composée.

## Contraintes et limites

La vérification du texte C++ ne remplace pas une compilation sur l'outil AVR ni les essais sur matériel.

## Validation

Exécuter `npm run test:unit`, `npm run typecheck` et `npm run build`.

## Références

[`arduinoCode.ts`](../../src/services/arduinoCode.ts) · [`blocks.ts`](../../src/data/blocks.ts)
