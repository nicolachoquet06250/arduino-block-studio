---
id: "E2E-SAAS-28"
titre: "Exigence de test — préférences thèmes appliqués et persistés, aide aérée sans carte imbriquée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — préférences thèmes appliqués et persistés, aide aérée sans carte imbriquée

## Contexte

SPEC-81 : sessions de classe à plusieurs, préférences de thème, aide redesignée, jamais de cartes imbriquées.

## Objectifs

Vérifier le parcours navigateur complet décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-28: préférences thèmes appliqués et persistés, aide aérée sans carte imbriquée`
- Les choix de thème sont appliqués et persistent après rechargement. Le menu mobile permet de rejoindre les préférences et l’aide. L’accordéon révèle la réponse sur la participation des élèves.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Build puis Playwright sur le fichier associé.

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
