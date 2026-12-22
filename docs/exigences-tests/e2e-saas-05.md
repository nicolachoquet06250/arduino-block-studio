---
id: "E2E-SAAS-05"
titre: "Exigence de test — dashboard client cloisonné (projets, factures)"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — dashboard client cloisonné (projets, factures)

## Contexte

Le compte Maker de démonstration dispose de projets cloud sans limite et d’une facture. L’en-tête du tableau de bord donne accès à l’éditeur et le pied de page regroupe les liens légaux et la documentation.

## Objectifs

Vérifier l’import, le filtrage des projets et la consultation des factures sur ordinateur et sur téléphone.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-05: dashboard client de Marie (Maker, projets, factures)`
- L’action « Importer .ino / .hex » figure dans la vue d’ensemble. Le raccourci de l’éditeur reste dans l’en-tête. Les liens légaux occupent une ligne dédiée du pied de page sur téléphone.
- Sur ordinateur, « Gérer mon abonnement » présente un texte blanc sur turquoise `#008388`, soit un contraste de 4,56 pour 1. « Voir tous mes projets » possède un contour. Les deux premiers liens d’ouverture de projets de la démo sont espacés verticalement de 101 px.
- Avec des projets existants, « Créer un projet » sur l’accueil ouvre le formulaire avec le focus dans le champ de nom. Après Échap et rechargement, le formulaire reste replié.
- L’import crée un projet visible dans la liste. La recherche le retrouve et son lien ouvre le projet via son identifiant serveur. Vérifier également l’absence des liens réservés à la classe, la consultation des factures et la navigation dans le menu mobile.
- Vérifier le prénom, la recherche mobile de 68 px et le focus du champ de création. Échap replie ce champ et rend le focus au bouton. À 1 440 px, la recherche de projet mesure 758 px et les cartes 532 px.

## Contraintes et limites

Mode dev uniquement : comptes de démonstration et base mémoire, aucun identifiant Cognito/MySQL réel. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
