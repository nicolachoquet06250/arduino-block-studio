---
id: "E2E-SAAS-27"
titre: "Exigence de test — session de classe, code enseignant, projet élève dans Projets par classe, désactivation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — session de classe, code enseignant, projet élève dans Projets par classe, désactivation

## Contexte

SPEC-81 : sessions de classe à plusieurs, préférences de thème, aide redesignée, jamais de cartes imbriquées.

## Objectifs

Vérifier le parcours navigateur complet décrit par le cas de test associé.

## Description

Sur téléphone, ouvrir le menu avant de sélectionner une rubrique réservée à la barre latérale sur ordinateur.

La consultation et le nom de l’élève sont vérifiés dans la région de la classe créée pour cette session, même si d’autres classes ont des élèves homonymes.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-27: session de classe, code enseignant, projet élève dans Projets par classe, désactivation`
- Résultat attendu : le cas passe, assertions du fichier de test.
- La création d’un projet de classe utilise le formulaire « Nouveau projet », déplié à la demande si des projets existent déjà.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Build puis Playwright sur le fichier associé.

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
