---
id: "UNIT-DOCSWEB-05"
titre: "Exigence de test — UNIT-DOCSWEB-05: represents each source directory exactly once at the correct hierarchy level"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — UNIT-DOCSWEB-05: represents each source directory exactly once at the correct hierarchy level

## Contexte

Le portail de documentation doit afficher les dossiers une seule fois, en respectant la structure physique de `docs/`.

## Objectifs

Vérifier le regroupement unique de chaque répertoire physique et l'imbrication racine, famille, catégorie, fiche.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/docsBrowser.test.ts`](../../tests/unit/docsBrowser.test.ts)
- Nom / identification : `UNIT-DOCSWEB-05: represents each source directory exactly once at the correct hierarchy level`
- Résultat attendu : aucun dossier dupliqué à un même niveau, et tous les fichiers sont accessibles depuis leurs parents.

## Contraintes et limites

Les noms affichés sont indépendants des identifiants de dossiers ; les routes et le contenu Markdown restent inchangés.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Registre des exigences](README.md)
