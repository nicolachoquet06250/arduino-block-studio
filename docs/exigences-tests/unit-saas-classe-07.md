---
id: "UNIT-SAAS-CLASSE-07"
titre: "Exigence de test — jonction ouverte à tous les plans, refus propre classe et session inactive conservés"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — jonction ouverte à tous les plans, refus propre classe et session inactive conservés

## Contexte

SPEC-81, décision Nicolas du 2026-12-18 : rejoindre une session de
classe via un code peu importe le plan du compte connecté
(Découverte, Maker, Classe & Pro, propriétaire).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasClassSession.test.ts`](../../tests/unit/saasClassSession.test.ts)
- Nom / identification : `UNIT-SAAS-CLASSE-07: jonction ouverte à tous les plans, refus propre classe et session inactive conservés`
- Résultat attendu : Découverte, Maker, Classe & Pro et propriétaire autorisés sur session active d'autrui ; propre classe, session désactivée et expirée refusées pour chaque plan ; plafond de session de 30 conservé même quota personnel illimité.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Créer ses propres classes reste réservé à Classe & Pro / propriétaire.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou Playwright desktop pour l'e2e).

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
