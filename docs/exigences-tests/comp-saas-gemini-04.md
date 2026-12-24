---
id: "COMP-SAAS-GEMINI-04"
titre: "Exigence de test — matrice moteurs, locale prioritaire, Gemini repli si indisponible et toggle activé, aucun appel si toggle désactivé"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — matrice moteurs, locale prioritaire, Gemini repli si indisponible et toggle activé, aucun appel si toggle désactivé

## Contexte

Règle Nicolas 2026-12-19 : IA locale prioritaire, Gemini uniquement
en repli si IA locale indisponible et toggle activé, toggle toujours
activable. [SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md),
[ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md).
API locale et serveur simulés, aucune vraie clé.

## Objectifs

Valider automatiquement : matrice moteurs, locale prioritaire, Gemini repli si indisponible et toggle activé, aucun appel si toggle désactivé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasGeminiSearch.test.ts`](../../tests/components/saasGeminiSearch.test.ts)
- Nom / identification : `COMP-SAAS-GEMINI-04: matrice moteurs, locale prioritaire, Gemini repli si indisponible et toggle activé, aucun appel si toggle désactivé`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (moteur réellement utilisé nommé dans l'interface, aucun appel Gemini hors repli autorisé).

## Contraintes et limites

API simulées, aucune donnée réelle, aucune vraie clé. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) · [Index des exigences](README.md)
