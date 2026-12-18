---
id: "COMP-SAAS-CLASSE-08"
titre: "Exigence de test — bouton rejoindre visible quel que soit le plan, sans restriction classesEnabled"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — bouton rejoindre visible quel que soit le plan, sans restriction classesEnabled

## Contexte

SPEC-81, décision Nicolas du 2026-12-18 : rejoindre une session de
classe via un code peu importe le plan du compte connecté
(Découverte, Maker, Classe & Pro, propriétaire).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasClassSession.test.ts`](../../tests/components/saasClassSession.test.ts)
- Nom / identification : `COMP-SAAS-CLASSE-08: bouton rejoindre visible quel que soit le plan, sans restriction classesEnabled`
- Résultat attendu : La carte « Session à plusieurs » du dashboard est rendue sans condition de plan ; « Ma classe » et « Projets par classe » restent réservés à Classe & Pro ; le texte de session active ne vise plus le seul Découverte.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Créer ses propres classes reste réservé à Classe & Pro / propriétaire.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou Playwright desktop pour l'e2e).

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
