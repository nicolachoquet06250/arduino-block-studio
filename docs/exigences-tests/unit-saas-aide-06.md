---
id: "UNIT-SAAS-AIDE-06"
titre: "Exigence de test — schéma Gemini artefacts pour help seulement, autres usages inchangés"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — schéma Gemini artefacts pour help seulement, autres usages inchangés

## Contexte

Génération SVG/Mermaid et réponses blocs/documentation uniquement
dans la recherche Aide / Support, autres recherches IA cantonnées à
leur rôle bridé (demandes Nicolas 2026-12-19) :
[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md),
[ADR-0044](../adr/0044-ia-aide-svg-mermaid-perimetre-bride.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : schéma Gemini artefacts pour help seulement, autres usages inchangés.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasHelpAi.test.ts`](../../tests/unit/saasHelpAi.test.ts)
- Nom / identification : `UNIT-SAAS-AIDE-06: schéma Gemini artefacts pour help seulement, budget adapté, autres usages inchangés`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (catalogues réels, artefacts uniquement dans l'aide,
  sanitisation stricte, repli code si génération invalide).

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[Index des exigences](README.md)
