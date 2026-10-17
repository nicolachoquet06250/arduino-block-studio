---
id: "E2E-DOCS-04"
titre: "Navigation imbriquée sans doublons de catégories"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Navigation imbriquée sans doublons de catégories

## Contexte

Le sommaire du portail `/docs/` ne doit pas dupliquer les dossiers à cause des intitulés normalisés pour l'affichage.

## Objectifs

Garantir que la navigation conserve les niveaux physiques de `docs/` et que chaque chemin de répertoire apparaît une seule fois.

## Description

Le cas `E2E-DOCS-04` vérifie la présence unique des répertoires `blocks`, `programmation-et-logique`, `programme` et la fiche `initialisation-setup.md`, avec leurs niveaux d'imbrication. Il protège contre les doublons induits par les tirets des chemins source.

## Contraintes et limites

Conserver les libellés affichés et les routes existantes ; ne modifier ni le contenu Markdown ni l'éditeur.

## Validation

Exécuter `npm run test:e2e` et la CI complète.

## Références

[Cas associé](../../tests/e2e/docs.spec.ts) · [SPEC-54](../specifications/54-portail-documentation-web.md) · [Registre](README.md)
