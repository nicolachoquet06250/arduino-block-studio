---
id: "E2E-SAAS-51"
titre: "Exigence de test — header documentation vignette profil, brand home, aide IA lien direct documentation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — header documentation vignette profil, brand home, aide IA lien direct documentation

## Contexte

Header documentation et liens directs aide IA (demande Nicolas
2026-12-19) : [SPEC-90](../specifications/90-header-documentation-liens-aide.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : header documentation vignette profil, brand home, aide IA lien direct documentation.

## Description

Après un clic sur la marque de la documentation, vérifier la navigation vers la racine avant de contrôler la visibilité du titre de l’accueil.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-51: header documentation vignette profil, brand home, aide IA lien direct documentation`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (liens réels du catalogue uniquement, jamais
  inventés ; vignette profil / déconnexion comme les autres pages).

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

Sur mobile, ouvrir le menu du compte avant de choisir la rubrique Aide / Support.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-90](../specifications/90-header-documentation-liens-aide.md) ·
[Index des exigences](README.md)
