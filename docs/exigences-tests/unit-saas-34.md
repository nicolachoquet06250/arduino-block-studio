---
id: "UNIT-SAAS-34"
titre: "Exigence de test — limite de plan cloud et illimité"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — limite de plan cloud et illimité

## Contexte

Phase vendable 2026-12-17 (SPEC-79/ADR-0030) : synchronisation cloud local-first des projets éditeur.

## Objectifs

Valider automatiquement : limite de plan cloud et illimité.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasCloudProject.test.ts`](../../tests/unit/saasCloudProject.test.ts)
- Nom / identification : `applique la limite de plan, illimitée quand max est null (propriétaire, Maker)`
- Résultat attendu : assertion du cas vert, aucun appel réseau.

## Contraintes et limites

Fonctions pures de `shared/saas/cloudProject.ts` uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)
