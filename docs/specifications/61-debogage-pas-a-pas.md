---
id: "SPEC-61"
titre: "SPEC-61 — Débogage pas à pas"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Débogage pas à pas du programme visuel

## Contexte

La simulation exécute déjà les blocs mais n'offre ni pause, ni points d'arrêt, ni suivi de l'instruction.

## Objectifs

Placer des points d'arrêt sur les blocs, démarrer la simulation en pause, progresser instruction par instruction, reprendre et stopper, identifier le bloc exécuté dans l'espace de travail.

## Description

Un store de débogage suit les points d'arrêt, l'instruction courante et les événements bornés. Le moteur de simulation conserve une seule horloge active, suspend la planification pendant la pause et s'arrête avant le bloc ayant un point d'arrêt. Le panneau Débogage est ajouté à l'inspecteur existant. Les actions sont uniquement exécutées dans la simulation, pas sur Arduino physique.

## Contraintes et limites

Les commandes C++ exécutées sur la carte physique ne sont pas déboguées. La simulation des fonctions et des pauses conserve les garde-fous de profondeur/itérations déjà présents. Les points d'arrêt sont locaux à la session.

## Validation

Tests du store, points d'arrêt, trace bornée et panneau Vue documentés dans UNIT-DEBUG-01 à 03 et COMP-DEBUG-01 à 02. Non-régression, typecheck, couverture et Playwright requis avant fusion.

## Références

[Horloge simulation](../../src/composables/useSimulationClock.ts) · [Simulateur](../../src/stores/simulator.ts)
