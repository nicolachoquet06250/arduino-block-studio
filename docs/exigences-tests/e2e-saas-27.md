---
id: "E2E-SAAS-27"
titre: "Exigence de test — session de classe, code enseignant, projet élève dans Projets par classe, désactivation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — session de classe, code enseignant, projet élève dans Projets par classe, désactivation

## Contexte

SPEC-81 : sessions de classe à plusieurs, préférences de thème, aide redesignée, jamais de cartes imbriquées.

## Objectifs

Vérifier le parcours navigateur complet décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-27: session de classe, code enseignant, projet élève dans Projets par classe, désactivation`
- L’élève peut créer un projet de classe après avoir atteint son quota personnel. Dans « Projets par classe », l’enseignant retrouve le projet et son auteur dans la classe du scénario et le consulte en lecture seule, y compris si plusieurs classes contiennent un élève du même nom. Après désactivation, le projet reste disponible et le quota personnel s’applique de nouveau.
- La liste de présence de « Ma classe » garde la grille de la maquette qui aligne les initiales et le nom de l’élève.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Build puis Playwright sur le fichier associé.

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
