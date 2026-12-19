---
id: "COMP-DOCSWEB-05"
titre: "Exigence de test — header déconnecté cohérent home, Se connecter et Essayer gratuitement, pas de vignette"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — header déconnecté cohérent home, Se connecter et Essayer gratuitement, pas de vignette

## Contexte

Header documentation et liens directs aide IA (demande Nicolas
2026-12-19) : [SPEC-90](../specifications/90-header-documentation-liens-aide.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : header déconnecté cohérent home, Se connecter et Essayer gratuitement, pas de vignette.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-05: header déconnecté cohérent home, Se connecter et Essayer gratuitement, pas de vignette`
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
