---
id: "COMP-SAAS-IA-03"
titre: "Exigence de test — téléchargeable, aucun téléchargement sans clic, progression puis modèle prêt et toggle actif"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — téléchargeable, aucun téléchargement sans clic, progression puis modèle prêt et toggle actif

## Contexte

Recherche par IA locale Chrome LanguageModel (demandes Nicolas
2026-12-19) : [SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).
API `LanguageModel` simulée : aucun vrai modèle Gemini Nano dans
l'environnement de test.

## Objectifs

Valider automatiquement : téléchargeable, aucun téléchargement sans clic, progression puis modèle prêt et toggle actif.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasLocalAiSearch.test.ts`](../../tests/components/saasLocalAiSearch.test.ts)
- Nom / identification : `COMP-SAAS-IA-03: téléchargeable, aucun téléchargement sans clic, progression puis modèle prêt et toggle actif`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (états simulés de l'API, repli mots-clés, aucune source inventée).

## Contraintes et limites

API Chrome simulée, aucune donnée réelle, aucun téléchargement réel.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) · [Index des exigences](README.md)
