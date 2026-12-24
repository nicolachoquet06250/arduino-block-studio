---
id: "COMP-SAAS-CLASSE-02"
titre: "Exigence de test — session active visible, départ possible, session terminée claire"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — session active visible, départ possible, session terminée claire

## Contexte

SPEC-81 : sessions de classe à plusieurs, préférences de thème, aide redesignée, jamais de cartes imbriquées.

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasClassSession.test.ts`](../../tests/components/saasClassSession.test.ts)
- Nom / identification : `COMP-SAAS-CLASSE-02: session active visible, départ possible, session terminée claire`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou `npm run test:components`).

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
