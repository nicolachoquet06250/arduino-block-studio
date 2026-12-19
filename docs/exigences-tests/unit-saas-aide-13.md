---
id: "UNIT-SAAS-AIDE-13"
titre: "Exigence de test — prompt aide demande le nom exact, lien placé par l’application"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — prompt aide demande le nom exact, lien placé par l’application

## Contexte

Header documentation et liens directs aide IA (demande Nicolas
2026-12-19) : [SPEC-90](../specifications/90-header-documentation-liens-aide.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : prompt aide demande le nom exact, lien placé par l’application.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasHelpDocLinks.test.ts`](../../tests/unit/saasHelpDocLinks.test.ts)
- Nom / identification : `UNIT-SAAS-AIDE-13: prompt aide demande le nom exact, lien placé par l’application`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (liens réels du catalogue uniquement, jamais
  inventés ; vignette profil / déconnexion comme les autres pages).

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-90](../specifications/90-header-documentation-liens-aide.md) ·
[Index des exigences](README.md)
