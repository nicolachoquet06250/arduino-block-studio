---
id: "E2E-SAAS-39"
titre: "Exigence de test — pages légales éditables propriétaire — markdown et aperçu côte à côte, image locale, publication, refus autres rôles"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — pages légales éditables propriétaire — markdown et aperçu côte à côte, image locale, publication, refus autres rôles

## Contexte

Pages légales éditables en markdown WYSIWYG, propriétaire uniquement,
markdown + aperçu interprété côte à côte, images locales, publication
versionnée : [SPEC-84](../specifications/84-pages-legales-editables-markdown.md),
[ADR-0041](../adr/0041-editeur-markdown-pages-legales-marked-dompurify.md).

## Objectifs

Valider automatiquement : pages légales éditables propriétaire — markdown et aperçu côte à côte, image locale, publication, refus autres rôles.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

La publication, la consultation et les refus d’accès sont vérifiés sur le serveur de la session de test courante. Sur la page publique, faire défiler le texte jusqu’à l’image pour déclencher son chargement différé.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-39: pages légales éditables propriétaire — markdown et aperçu côte à côte, image locale, publication, refus autres rôles`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (droits serveur propriétaire seul, rendu sanitisé identique aperçu/client, brouillon sans effet public avant publication).

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)
