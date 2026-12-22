---
id: "E2E-SAAS-46"
titre: "Exigence de test — sidebar documentation bornée au viewport, résultat IA long scrollable sans dépassement"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — sidebar documentation bornée au viewport, résultat IA long scrollable sans dépassement

## Contexte

Demande Nicolas 2026-12-19 : « Dans la page de documentation, quand
je fais une recherche ia, les résultats dépassent en bas ! Il
faudrait que la hauteur max de la sidebar soit la hauteur de la page
et au-delà la section devient scrollable » ([SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md)).
IA locale simulée avec une réponse longue : aucun vrai modèle.

## Objectifs

Vérifier en navigateur réel, sur desktop, tablette et mobile, que la
sidebar ne dépasse jamais la hauteur de la page et que la section
résultat IA défile à l'intérieur jusqu'aux sources.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-46: sidebar documentation bornée au viewport, résultat IA long scrollable sans dépassement`
- Résultat attendu : bas de la sidebar, du résultat IA et de la navigation mots-clés dans le viewport, hauteur du body bornée au viewport, résultat IA en `overflow-y:auto` avec un contenu plus haut que sa zone visible, bande de résultats par mots-clés toujours visible, scroll interne jusqu'aux sources visibles sans défilement de la page.

En thème système sombre, le bouton de recherche utilise le fond turquoise
`#2dd4bf`. Le texte de la réponse apparaît en `#e8eef7` et les liens vers
les sources en `#5eead4`, conformément à la [SPEC-54](../specifications/54-portail-documentation-web.md).

## Contraintes et limites

Modèle simulé, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé sur les trois projets
Playwright, puis les suites complètes et la CI de la branche.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) ·
[Index des exigences](README.md)
