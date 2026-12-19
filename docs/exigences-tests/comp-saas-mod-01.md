---
id: "COMP-SAAS-MOD-01"
titre: "Exigence de test — recherche, filtre, suspension motivée confirmée et historique affiché"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — recherche, filtre, suspension motivée confirmée et historique affiché

## Contexte

Modération avancée Support & modération (demande Nicolas 2026-12-19 :
« met moi des vrais options de modération avancées au lieux de
m'afficher juste les comptes total contre les comptes suspendus ») :
[SPEC-76](../specifications/76-administration-super-admin.md).
Comptes de démonstration du mode dev, aucune donnée réelle.

## Objectifs

Valider automatiquement : recherche, filtre, suspension motivée confirmée et historique affiché.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasModeration.test.ts`](../../tests/components/saasModeration.test.ts)
- Nom / identification : `COMP-SAAS-MOD-01: recherche, filtre, suspension motivée confirmée et historique affiché`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (motif et confirmation obligatoires, durée bornée ou sans date de fin, historique d'audit, refus serveur propriétaire/auto-modération, aucun compteur décoratif).

## Contraintes et limites

Mode dev documenté, comptes simulés. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
