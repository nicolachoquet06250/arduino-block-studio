---
id: "E2E-SAAS-38"
titre: "Exigence de test — modération avancée, suspension motivée à durée, historique, réactivation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — modération avancée, suspension motivée à durée, historique, réactivation

## Contexte

Modération avancée Support & modération (demande Nicolas 2026-12-19 :
« met moi des vrais options de modération avancées au lieux de
m'afficher juste les comptes total contre les comptes suspendus ») :
[SPEC-76](../specifications/76-administration-super-admin.md).
Comptes de démonstration du mode dev, aucune donnée réelle.

## Objectifs

Valider automatiquement : modération avancée, suspension motivée à durée, historique, réactivation.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-38: modération avancée, suspension motivée à durée, historique, réactivation`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (motif et confirmation obligatoires, durée bornée ou sans date de fin, historique d'audit, refus serveur propriétaire/auto-modération, aucun compteur décoratif).

## Contraintes et limites

Mode dev documenté, comptes simulés. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
