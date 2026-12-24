---
id: "UNIT-SAAS-IA-11"
titre: "Exigence de test — libellé téléchargeable exact, absence de progression bornée, signal d’annulation transmis à create"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — libellé téléchargeable exact, absence de progression bornée, signal d’annulation transmis à create

## Contexte

Correction IA locale demandée par Nicolas le 2026-12-19 (libellé au
chargement et absence de progression du téléchargement) :
[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).
API `LanguageModel` simulée : aucun vrai modèle Gemini Nano dans
l'environnement de test.

## Objectifs

Valider automatiquement : libellé téléchargeable exact, absence de progression bornée, signal d’annulation transmis à create.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasLocalAiSearch.test.ts`](../../tests/unit/saasLocalAiSearch.test.ts)
- Nom / identification : `UNIT-SAAS-IA-11: libellé téléchargeable exact, absence de progression bornée, signal d’annulation transmis à create`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (états simulés de l'API, aucune progression signalée
  par Chrome quand le scénario l'exige, réessai fonctionnel).

## Contraintes et limites

API Chrome simulée, aucune donnée réelle, aucun téléchargement réel.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
[Index des exigences](README.md)
