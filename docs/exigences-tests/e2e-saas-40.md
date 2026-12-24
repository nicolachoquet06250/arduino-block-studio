---
id: "E2E-SAAS-40"
titre: "Exigence de test — Super admin Readonly — dashboard complet en lecture, écriture refusée partout"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — Super admin Readonly — dashboard complet en lecture, écriture refusée partout

## Contexte

Super admin Readonly assignable par le propriétaire : dashboard
administrateur complet en lecture seule, aucune écriture UI ni serveur,
éditeurs légaux consultables sans enregistrer/publier/uploader :
[SPEC-84](../specifications/84-pages-legales-editables-markdown.md).

## Objectifs

Valider automatiquement : Super admin Readonly — dashboard complet en lecture, écriture refusée partout.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-40: Super admin Readonly — dashboard complet en lecture, écriture refusée partout`
- Résultat attendu : lectures autorisées partout, refus serveur 403 sur prix, codes promo, modération, feature flags, rôles, pages légales et images.

Les commandes de création d’un code promo et d’un flag ainsi que le bouton Désigner sont absents en lecture seule. La matrice des rôles reste consultable.

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)
