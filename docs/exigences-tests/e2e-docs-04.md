---
id: "E2E-DOCS-04"
titre: "Exigence de test — E2E-DOCS-04: directory levels are unique and nested correctly in the navigation"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — E2E-DOCS-04: directory levels are unique and nested correctly in the navigation

## Contexte

Le portail de documentation doit afficher les dossiers une seule fois, en respectant la structure physique de `docs/`.

## Objectifs

Contrôler dans Chromium le parcours des trois niveaux « blocks », « programmation et logique », « programme » et l'ouverture de la fiche.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-04: directory levels are unique and nested correctly in the navigation`
- Résultat attendu : aucun dossier dupliqué à un même niveau, et tous les fichiers sont accessibles depuis leurs parents.

## Contraintes et limites

Les noms affichés sont indépendants des identifiants de dossiers ; les routes et le contenu Markdown restent inchangés.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Registre des exigences](README.md)
