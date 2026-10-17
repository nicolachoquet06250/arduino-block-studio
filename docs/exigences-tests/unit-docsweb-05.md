---
id: "UNIT-DOCSWEB-05"
titre: "Unicité des dossiers et profondeur de l'arborescence"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Unicité des dossiers et profondeur de l'arborescence

## Contexte

Le sommaire du portail `/docs/` ne doit pas dupliquer les dossiers à cause des intitulés normalisés pour l'affichage.

## Objectifs

Garantir que la navigation conserve les niveaux physiques de `docs/` et que chaque chemin de répertoire apparaît une seule fois.

## Description

Le cas `UNIT-DOCSWEB-05` vérifie la présence unique des répertoires `blocks`, `programmation-et-logique`, `programme` et la fiche `initialisation-setup.md`, avec leurs niveaux d'imbrication. Il protège contre les doublons induits par les tirets des chemins source.

## Contraintes et limites

Conserver les libellés affichés et les routes existantes ; ne modifier ni le contenu Markdown ni l'éditeur.

## Validation

Exécuter `npm run test:unit` et la CI complète.

## Références

[Cas associé](../../tests/unit/docsBrowser.test.ts) · [SPEC-54](../specifications/54-portail-documentation-web.md) · [Registre](README.md)
