---
id: "E2E-SAAS-31"
titre: "Exigence de test — rejoindre une session par code quel que soit le plan, refus propre classe et session inactive"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — rejoindre une session par code quel que soit le plan, refus propre classe et session inactive

## Contexte

SPEC-81, décision Nicolas du 2026-12-18 : rejoindre une session de
classe via un code peu importe le plan du compte connecté
(Découverte, Maker, Classe & Pro, propriétaire).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-31: rejoindre une session par code quel que soit le plan, refus propre classe et session inactive`
- Résultat attendu : Bouton visible et jonction réussie pour Maker, Classe & Pro et propriétaire (session d'un autre enseignant) via l'UI, Découverte via l'API ; projet créé en session dans le cloud de la classe pour chaque plan ; propre classe refusée 409 CLASS_OWN_SESSION et session désactivée refusée 409 CLASS_SESSION_INACTIVE.

Dans le même salon, Découverte, Maker, Classe & Pro et propriétaire affichent ICARE dans le titre et le pied de page tout en gardant leurs droits respectifs. Le participant Classe & Pro retrouve son suffixe personnel au départ. Le participant Découverte voit ICARE dès le HTML initial du dashboard et retrouve le titre sans suffixe à la sortie. Il ne peut pas modifier le suffixe personnel. Après désactivation, le participant Classe & Pro retrouve son propre suffixe.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Créer ses propres classes reste réservé à Classe & Pro / propriétaire.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou Playwright desktop pour l'e2e).

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) · [ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) · [Index des exigences](README.md)
