---
id: "COMP-SAAS-AIDE-06"
titre: "Exigence de test — « des exemples de câblage » sans SVG rend les artefacts, même si le modèle ne renvoie que des liens"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — « des exemples de câblage » sans SVG rend les artefacts, même si le modèle ne renvoie que des liens

## Contexte

Retour Nicolas 2026-12-19 : « des exemples de câblage » dans la
recherche Aide et support ne donnait que les liens vers l'éditeur
de câblage ([SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md)).

## Objectifs

Valider le rendu des artefacts wiring style éditeur dans le panneau
d'aide pour une demande sans le mot SVG, modèle simulé sans artefact.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasHelpAi.test.ts`](../../tests/components/saasHelpAi.test.ts)
- Nom / identification : `COMP-SAAS-AIDE-06: « des exemples de câblage » sans SVG rend les artefacts, même si le modèle ne renvoie que des liens`
- Résultat attendu : deux artefacts wiring rendus (LED SIG D13, bouton SIG D2) avec source catalogue citée, puis artefact servomoteur SIG D9 pour « comment brancher un servomoteur ? ».

## Contraintes et limites

Modèle simulé, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[Index des exigences](README.md)
