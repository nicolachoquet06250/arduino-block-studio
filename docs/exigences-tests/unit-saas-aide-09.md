---
id: "UNIT-SAAS-AIDE-09"
titre: "Exigence de test — exemples de câblage sans le mot SVG déclenchent l’artefact, même si le modèle ne renvoie que des liens"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — exemples de câblage sans le mot SVG déclenchent l’artefact, même si le modèle ne renvoie que des liens

## Contexte

Retour Nicolas 2026-12-19 : « J'ai essayé de lui demander des
exemples de câblage et il m'a juste donner les liens vers l'éditeur
de câblage » ([SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md)).
Cause : le prompt n'autorisait l'artefact que sur demande explicite
« en SVG ».

## Objectifs

Valider la détection d'intention câblage sur formulations variées
et la garantie d'artefact du catalogue réel quand le modèle ne
renvoie aucun artefact valide.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasHelpAi.test.ts`](../../tests/unit/saasHelpAi.test.ts)
- Nom / identification : `UNIT-SAAS-AIDE-09: exemples de câblage sans le mot SVG déclenchent l’artefact, même si le modèle ne renvoie que des liens`
- Résultat attendu : « des exemples de câblage » → LED + bouton, composant nommé → son artefact, navigation vers l'éditeur et questions hors câblage → aucun artefact, réponse modèle en liens seuls complétée par l'exemple du catalogue avec source citée, artefact invalide remplacé, artefact valide du modèle conservé sans doublon, prompt renforcé dans l'aide seulement, aucun artefact hors aide.

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[Index des exigences](README.md)
