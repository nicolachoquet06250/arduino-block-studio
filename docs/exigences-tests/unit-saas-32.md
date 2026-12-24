---
id: "UNIT-SAAS-32"
titre: "Exigence de test — rétrocompatibilité anciens projets cloud"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — rétrocompatibilité anciens projets cloud

## Contexte

Phase vendable 2026-12-17 (SPEC-79/ADR-0030) : synchronisation cloud local-first des projets éditeur.

## Objectifs

Valider automatiquement : rétrocompatibilité anciens projets cloud.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasCloudProject.test.ts`](../../tests/unit/saasCloudProject.test.ts)
- Nom / identification : `lit les anciens projets dashboard (tableau de blocs nu) et les valeurs absentes`
- Résultat attendu : assertion du cas vert, aucun appel réseau.

## Contraintes et limites

Fonctions pures de `shared/saas/cloudProject.ts` uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)
