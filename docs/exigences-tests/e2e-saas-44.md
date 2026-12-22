---
id: "E2E-SAAS-44"
titre: "Exigence de test — IA locale sans progression signalée, message espace libre et réessai fonctionnel"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — IA locale sans progression signalée, message espace libre et réessai fonctionnel

## Contexte

Correction IA locale demandée par Nicolas le 2026-12-19 (libellé au
chargement et absence de progression du téléchargement) :
[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).
API `LanguageModel` simulée : aucun vrai modèle Gemini Nano dans
l'environnement de test.

## Objectifs

Valider automatiquement : IA locale sans progression signalée, message espace libre et réessai fonctionnel. Horloge Playwright pour les 30 s du watchdog, sans attente réelle.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-44: IA locale sans progression signalée, message espace libre et réessai fonctionnel`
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
