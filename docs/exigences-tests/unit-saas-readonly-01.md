---
id: "UNIT-SAAS-READONLY-01"
titre: "Exigence de test — lecture complète du dashboard, aucune capacité d’écriture"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — lecture complète du dashboard, aucune capacité d’écriture

## Contexte

Super admin Readonly assignable par le propriétaire : dashboard
administrateur complet en lecture seule, aucune écriture UI ni serveur,
éditeurs légaux consultables sans enregistrer/publier/uploader :
[SPEC-84](../specifications/84-pages-legales-editables-markdown.md).

## Objectifs

Valider automatiquement : lecture complète du dashboard, aucune capacité d’écriture.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasLegalPages.test.ts`](../../tests/unit/saasLegalPages.test.ts)
- Nom / identification : `UNIT-SAAS-READONLY-01: lecture complète du dashboard, aucune capacité d’écriture`
- Résultat attendu : lectures autorisées partout, refus serveur 403 sur prix, codes promo, modération, feature flags, rôles, pages légales et images.

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)
