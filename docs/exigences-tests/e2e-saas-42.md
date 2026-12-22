---
id: "E2E-SAAS-42"
titre: "Exigence de test — Gemini streaming paramètres aide et documentation, sources réelles, sans IA locale"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — Gemini streaming paramètres aide et documentation, sources réelles, sans IA locale

## Contexte

IA Gemini côté serveur, API Interactions en streaming (demandes
Nicolas 2026-12-19) : [SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md),
[ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md).
`/api/ai/search` simulé par interception Playwright (SSE) : aucune
vraie clé, aucun appel Google.

## Objectifs

Valider automatiquement : Gemini streaming paramètres aide et documentation, sources réelles, sans IA locale.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-42: Gemini streaming paramètres aide et documentation, sources réelles, sans IA locale`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (réponse progressive, sources réelles, navigation, honnêteté serveur).

## Contraintes et limites

Serveur simulé, aucune donnée réelle, aucune vraie clé. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) · [Index des exigences](README.md)
