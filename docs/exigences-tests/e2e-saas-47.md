---
id: "E2E-SAAS-47"
titre: "Exigence de test — aide IA exemples de câblage sans SVG, artefact wiring garanti malgré un modèle en liens seuls"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — aide IA exemples de câblage sans SVG, artefact wiring garanti malgré un modèle en liens seuls

## Contexte

Retour Nicolas 2026-12-19 : « J'ai essayé de lui demander des
exemples de câblage et il m'a juste donner les liens vers l'éditeur
de câblage » ([SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md)).
Le modèle simulé reproduit le cas réel : aucun artefact, liens seuls.

## Objectifs

Valider en navigateur réel que l'artefact wiring style éditeur
s'affiche pour « des exemples de câblage » et « comment brancher un
servomoteur ? », sans le mot SVG.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-47: aide IA exemples de câblage sans SVG, artefact wiring garanti malgré un modèle en liens seuls`
- Résultat attendu : deux artefacts wiring visibles (LED SIG D13, bouton SIG D2) avec source catalogue, puis un artefact servomoteur SIG D9.

## Contraintes et limites

Modèle simulé, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[Index des exigences](README.md)
