---
id: "UNIT-SAAS-31"
titre: "Exigence de test — enveloppe cloud aller-retour complet"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — enveloppe cloud aller-retour complet

## Contexte

Phase vendable 2026-12-17 (SPEC-79/ADR-0030) : synchronisation cloud local-first des projets éditeur.

## Objectifs

Valider automatiquement : enveloppe cloud aller-retour complet.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasCloudProject.test.ts`](../../tests/unit/saasCloudProject.test.ts)
- Nom / identification : `encode puis décode blocs, fonction active, bibliothèques, câblage et localId`
- Résultat attendu : assertion du cas vert, aucun appel réseau.

## Contraintes et limites

Fonctions pures de `shared/saas/cloudProject.ts` uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)
