---
id: "UNIT-DOCSWEB-06"
titre: "Exigence de test — detects Mermaid and code fence languages and clamps diagram zoom"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — detects Mermaid and code fence languages and clamps diagram zoom

## Contexte

Les documents du portail `/docs/` peuvent intégrer des diagrammes Mermaid et des blocs de code de différents langages.

## Objectifs

Vérifie les langages des fences Markdown, les alias Arduino/TypeScript/Python/Bash et les limites du zoom Mermaid.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/docsBrowser.test.ts`](../../tests/unit/docsBrowser.test.ts)
- Nom / identification : `UNIT-DOCSWEB-06: detects Mermaid and code fence languages and clamps diagram zoom`
- Résultat attendu : le rendu, les contrôles et le comportement annoncés restent valides.

## Contraintes et limites

Aucun changement du contenu des fiches Markdown ni de l'éditeur de blocs. Un langage inconnu doit rester lisible.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-55`](../specifications/55-diagrammes-mermaid-code-highlighting.md) · [Registre](README.md)
