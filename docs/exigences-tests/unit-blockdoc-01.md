---
id: "UNIT-BLOCKDOC-01"
titre: "Exigence de test — each Arduino block has reference documentation and screenshots"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — every Arduino block is documented

## Contexte

ArduinoBlock Studio possède 35 types de blocs dont les modes doivent être documentés et illustrés avec de véritables captures Playwright.

## Objectifs

Garantir l'exhaustivité de `docs/blocks/`, la navigabilité et l'intégrité des captures.

## Description

### Exigence vérifiable

Chaque clé de `blockDefinitions` correspond à un document Markdown ayant un titre, une catégorie, une description, un ou plusieurs modes d'utilisation, une table d'entrées avec labels/unités, une sortie documentée et un lien d'image de la palette plus au moins un lien de capture d'un mode. Les 89 captures sont des PNG existants et non vides.

### Implémentation du test

- Fichier de test : [`tests/unit/blockDocumentation.test.ts`](../../tests/unit/blockDocumentation.test.ts)
- Nom / identification : `UNIT-BLOCKDOC-01: every block has a navigable Markdown page with valid real screenshots and I/O`
- Niveau : Vitest / Node.js

## Contraintes et limites

La documentation du bloc Définition de fonction précise que le point d'entrée est un onglet et non la palette.

## Validation

Exécuter `npm run test:unit` puis `npm run agents:check`.

## Références

- [Index des fiches](../blocks/README.md)
- [Catalogue source](../../shared/data/blocks.ts)
