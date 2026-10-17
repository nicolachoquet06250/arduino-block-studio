---
id: "E2E-DOCS-06"
titre: "Exigence de test — fenced code loads highlighting for its declared language"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — fenced code loads highlighting for its declared language

## Contexte

Les documents du portail `/docs/` peuvent intégrer des diagrammes Mermaid et des blocs de code de différents langages.

## Objectifs

Vérifie que les blocs TypeScript sont interprétés avec une grammaire adaptée, mis en évidence et présentés dans le thème du site.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-06: fenced code loads highlighting for its declared language`
- Résultat attendu : le rendu, les contrôles et le comportement annoncés restent valides.

## Contraintes et limites

Aucun changement du contenu des fiches Markdown ni de l'éditeur de blocs. Un langage inconnu doit rester lisible.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-55`](../specifications/55-diagrammes-mermaid-code-highlighting.md) · [Registre](README.md)
