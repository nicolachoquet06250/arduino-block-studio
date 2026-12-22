---
id: "E2E-SAAS-13"
titre: "Exigence de test — FAQ prix, exclusivité, marker aligné, hauteurs indépendantes"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — FAQ prix, exclusivité, marker aligné, hauteurs indépendantes

## Contexte

Correction demandée par Nicolas le 2026-12-17 : marker présent à droite aligné avec la question dans la section « Questions sur les prix », un seul bloc ouvert à la fois via `<details summary>` avec attribut `name`, hauteur de chaque bloc indépendante de celle des autres.

## Objectifs

Valider automatiquement en navigateur réel : marker à droite et centré verticalement sur la question, ouverture d'un bloc sans étirement du voisin, fermeture native du bloc précédent à l'ouverture du suivant.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-13: FAQ prix, un seul bloc ouvert, marker aligné, hauteurs indépendantes`
- Résultat attendu : le voisin garde sa hauteur naturelle quand le premier bloc s'ouvre, et ouvrir le deuxième bloc retire l'attribut `open` du premier.

Sur `/abonnements`, vérifier les quatre questions et le prorata dans la première réponse. Mesurer la hauteur du premier bloc avant et après ouverture, puis vérifier que le deuxième se déplie seul.

## Contraintes et limites

L'exclusivité repose sur le support natif de l'attribut `name` des éléments `details` (Chromium, Safari 17.2+, Firefox 130+) ; sur un navigateur plus ancien, les blocs restent ouvrables indépendamment sans casse.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
