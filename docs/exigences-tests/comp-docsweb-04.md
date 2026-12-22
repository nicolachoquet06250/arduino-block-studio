---
id: "COMP-DOCSWEB-04"
titre: "Exigence de test — sidebar documentation bornée à la hauteur de la page, résultat IA scrollable"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — sidebar documentation bornée à la hauteur de la page, résultat IA scrollable

## Contexte

Demande Nicolas 2026-12-19 : « Dans la page de documentation, quand
je fais une recherche ia, les résultats dépassent en bas ! Il
faudrait que la hauteur max de la sidebar soit la hauteur de la page
et au-delà la section devient scrollable » ([SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md)).

## Objectifs

Vérifier les règles CSS qui bornent la sidebar et rendent la section
résultat IA scrollable, sans carte imbriquée.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-04: sidebar bornée à la hauteur de la page, résultat IA scrollable sans dépassement`
- Résultat attendu : La barre latérale est bornée à la hauteur de la fenêtre moins l’en-tête et les marges. La réponse IA défile au clavier dans sa propre région, sans carte imbriquée. La navigation par mots-clés conserve une bande visible.

## Contraintes et limites

Jamais de cartes imbriquées. La géométrie réelle (desktop, tablette,
mobile) est vérifiée par E2E-SAAS-46.

## Validation

Exécuter `npm run test:components`, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) ·
[Index des exigences](README.md)
