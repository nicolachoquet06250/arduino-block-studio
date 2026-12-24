---
id: "UNIT-SAAS-36"
titre: "Exigence de test — libellés des états de synchronisation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — libellés des états de synchronisation

## Contexte

Phase vendable 2026-12-17 (SPEC-79/ADR-0030) : synchronisation cloud local-first des projets éditeur.

## Objectifs

Vérifier les sept états de synchronisation, dont « Sur cet appareil uniquement » pour un projet sans copie cloud.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasCloudProject.test.ts`](../../tests/unit/saasCloudProject.test.ts)
- Nom / identification : `libelle chaque état de synchronisation pour l’indicateur éditeur`
- Résultat attendu : assertion du cas vert, aucun appel réseau.

## Contraintes et limites

Fonctions pures de `shared/saas/cloudProject.ts` uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)
