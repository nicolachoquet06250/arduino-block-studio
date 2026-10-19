---
id: "SPEC-62"
titre: "SPEC-62 — Association blocs et lignes C++"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Association bidirectionnelle entre blocs et code C++

## Contexte

Le code C++ généré est actuellement du texte non lié à ses blocs d'origine.

## Objectifs

Retrouver la portion C++ générée pour un bloc ; cliquer une ligne du code pour retrouver le bloc ; surligner la sélection sans perturber la compilation.

## Description

Une instrumentation facultative de génération place des marqueurs techniques sur les instructions pendant le calcul de la correspondance ; ces marqueurs sont supprimés du code visible et n'apparaissent jamais dans le firmware compilé. Sur mobile et tablette (largeur jusqu’à 1024 px), le bouton de correspondance ouvre le tiroir de droite, sélectionne l’onglet C++ et révèle les lignes liées. Pour les structures (boucles, conditions et conteneurs), seules les lignes de début et de fin sont surlignées. La sélection traverse les onglets de fonctions. Le code C++ et les blocs sont mis en évidence réciproquement.

## Contraintes et limites

Les déclarations globales, helpers Arduino et lignes générées automatiquement sans équivalent bloc ne sont pas liées à un bloc ; les expressions intégrées à une valeur sont rattachées à leur instruction. L'ordre des lignes doit rester identique au générateur C++ canonique.

## Validation

Tests unitaires de non-régression du C++ généré, des plages de lignes et des blocs imbriqués (UNIT-CODEMAP-01 à 03), tests Vue de navigation et sélection (COMP-CODEMAP-01 à 02), puis GitHub Actions et Playwright avant fusion.

## Références

[Générateur](../../src/services/arduinoCode.ts) · [Code](../../src/components/CodePanel.vue)
