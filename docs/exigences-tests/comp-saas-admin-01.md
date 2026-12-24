---
id: "COMP-SAAS-ADMIN-01"
titre: "Exigence de test — encaissements mensuels nets et avoirs en heure de Paris"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — encaissements mensuels nets et avoirs en heure de Paris

## Contexte

Le graphique fournit le détail des douze derniers mois à partir des factures et avoirs.

## Objectifs

Vérifier la limite entre deux mois en heure de Paris et la prise en compte des avoirs.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminPanels.test.ts`](../../tests/components/saasAdminPanels.test.ts)
- Nom / identification : `COMP-SAAS-ADMIN-01: encaissements mensuels nets et avoirs en heure de Paris`

Monter le graphique en janvier avec une facture payée le 31 décembre à 23 h 30 UTC, un avoir de décembre, une facture impayée, une facture en dollars et une ancienne facture. Vérifier les douze mois, les montants de décembre et janvier, le signe négatif et le total de 7 €.

## Contraintes et limites

Les pièces sont synthétiques. Le graphique porte sur les montants en euros.

## Validation

Exécuter `npx vitest run tests/components/saasAdminPanels.test.ts -t "COMP-SAAS-ADMIN-01"`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
