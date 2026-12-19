---
id: "COMP-SAAS-IA-08"
titre: "Exigence de test — RAG aide, réponse fondée sur le contenu réel et source citée avec navigation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — RAG aide, réponse fondée sur le contenu réel et source citée avec navigation

## Contexte

Recherche par IA locale Chrome LanguageModel (demandes Nicolas
2026-12-19) : [SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).
API `LanguageModel` simulée : aucun vrai modèle Gemini Nano dans
l'environnement de test.

## Objectifs

Valider automatiquement : RAG aide, réponse fondée sur le contenu réel et source citée avec navigation.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasLocalAiSearch.test.ts`](../../tests/components/saasLocalAiSearch.test.ts)
- Nom / identification : `COMP-SAAS-IA-08: RAG aide, réponse fondée sur le contenu réel et source citée avec navigation`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (états simulés de l'API, repli mots-clés, aucune source inventée).

## Contraintes et limites

API Chrome simulée, aucune donnée réelle, aucun téléchargement réel.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) · [Index des exigences](README.md)
