---
id: "E2E-DOCS-05"
titre: "Exigence de test — Mermaid diagrams support zoom, reset and drag-to-pan without showing source fences"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — Mermaid diagrams support zoom, reset and drag-to-pan without showing source fences

## Contexte

Les documents du portail `/docs/` peuvent intégrer des diagrammes Mermaid et des blocs de code de différents langages.

## Objectifs

Vérifie que les nœuds conservent **leurs libellés SVG natifs**, leur largeur de texte mesurable et une couleur de texte calculée claire `rgb(248, 250, 252)` sur fond sombre, y compris après assainissement DOMPurify. Vérifie également la disparition du code Mermaid, le zoom jusqu’à 745 % après neuf clics, le déplacement par pointeur et le retour à la vue initiale.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-05: Mermaid diagrams support zoom, reset and drag-to-pan without showing source fences`
- Résultat attendu : le rendu, les contrôles et le comportement annoncés restent valides.

## Contraintes et limites

Aucun changement du contenu des fiches Markdown ni de l'éditeur de blocs. Un langage inconnu doit rester lisible.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-55`](../specifications/55-diagrammes-mermaid-code-highlighting.md) · [Registre](README.md)
