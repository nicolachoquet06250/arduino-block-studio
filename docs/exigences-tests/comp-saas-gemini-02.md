---
id: "COMP-SAAS-GEMINI-02"
titre: "Exigence de test — paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés

## Contexte

IA Gemini côté serveur, API Interactions en streaming (demandes
Nicolas 2026-12-19) : [SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md),
[ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md).
API Gemini et serveur simulés : aucune vraie clé, aucun appel Google.

## Objectifs

Valider automatiquement : paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasGeminiSearch.test.ts`](../../tests/components/saasGeminiSearch.test.ts)
- Nom / identification : `COMP-SAAS-GEMINI-02: paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (réponse complète et streaming simulés, clé jamais exposée, sources bornées aux extraits réels, replis propres).

## Contraintes et limites

API simulée, aucune donnée réelle, aucune vraie clé. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) · [Index des exigences](README.md)
