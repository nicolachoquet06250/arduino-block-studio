---
id: "UNIT-SAAS-AIDE-12"
titre: "Exigence de test — lien Markdown inventé réduit au texte, lien catalogue conservé"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — lien Markdown inventé réduit au texte, lien catalogue conservé

## Contexte

Header documentation et liens directs aide IA (demande Nicolas
2026-12-19) : [SPEC-90](../specifications/90-header-documentation-liens-aide.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : lien Markdown inventé réduit au texte, lien catalogue conservé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasHelpDocLinks.test.ts`](../../tests/unit/saasHelpDocLinks.test.ts)
- Nom / identification : `UNIT-SAAS-AIDE-12: lien Markdown inventé réduit au texte, lien catalogue conservé`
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
