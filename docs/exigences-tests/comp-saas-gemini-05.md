---
id: "COMP-SAAS-GEMINI-05"
titre: "Exigence de test — documentation IA uniquement connecté et activé, sinon recherche classique sans bouton ni appel"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — documentation IA uniquement connecté et activé, sinon recherche classique sans bouton ni appel

## Contexte

Précision Nicolas 2026-12-19 : dans la documentation, recherche IA
uniquement si connecté et fonctionnalité activée, sinon recherche
classique. [SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md),
[ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md).
Session, API locale et serveur simulés, aucune vraie clé.

## Objectifs

Valider automatiquement : documentation IA uniquement connecté et activé, sinon recherche classique sans bouton ni appel.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasGeminiSearch.test.ts`](../../tests/components/saasGeminiSearch.test.ts)
- Nom / identification : `COMP-SAAS-GEMINI-05: documentation IA uniquement connecté et activé, sinon recherche classique sans bouton ni appel`
- Résultat attendu : déconnecté = classique seule sans bouton ni appel Gemini ; connecté toggle désactivé = classique seule ; connecté toggle activé et locale indisponible = Gemini en repli avec sources.

## Contraintes et limites

API simulées, aucune donnée réelle, aucune vraie clé. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) · [Index des exigences](README.md)
