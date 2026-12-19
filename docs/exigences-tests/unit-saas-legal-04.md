---
id: "UNIT-SAAS-LEGAL-04"
titre: "Exigence de test — rendu markdown complet (titres, listes, tableau, citation, code, alignement, surligné, souligné)"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — rendu markdown complet (titres, listes, tableau, citation, code, alignement, surligné, souligné)

## Contexte

Pages légales éditables en markdown WYSIWYG, propriétaire uniquement,
markdown + aperçu interprété côte à côte, images locales, publication
versionnée : [SPEC-84](../specifications/84-pages-legales-editables-markdown.md),
[ADR-0041](../adr/0041-editeur-markdown-pages-legales-marked-dompurify.md).

## Objectifs

Valider automatiquement : rendu markdown complet (titres, listes, tableau, citation, code, alignement, surligné, souligné).

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasLegalPages.test.ts`](../../tests/unit/saasLegalPages.test.ts)
- Nom / identification : `UNIT-SAAS-LEGAL-04: rendu markdown complet (titres, listes, tableau, citation, code, alignement, surligné, souligné)`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (droits serveur propriétaire seul, rendu sanitisé identique aperçu/client, brouillon sans effet public avant publication).

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)
