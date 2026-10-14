---
id: GUIDE-TEMPLATE
titre: "Template Markdown commun"
type: template
statut: implémenté
mise_a_jour: 2026-10-14
---

# Template Markdown commun

## Contexte

Le même format est imposé à chaque Markdown du dépôt, quel que soit son type.

## Objectifs

Garantir une structure homogène, des métadonnées exploitables et une traçabilité vers le code.

## Description

### Frontmatter YAML requis

Chaque document commence par :

```yaml
---
id: SPEC-00
titre: "Titre du document"
type: specification # guide | technique | adr | specification | template | agent | skill
statut: implémenté # ou adopté pour une ADR
mise_a_jour: 2026-10-14
---
```

### Sections requises dans cet ordre

```markdown
# Titre du document

## Contexte

## Objectifs

## Description

## Contraintes et limites

## Validation

## Références
```

Les éléments spécialisés sont placés **à l’intérieur** de `## Description` : une spécification utilise `### Comportement`, `### Données et règles métier`, `### Erreurs et cas limites` ; une ADR utilise `### Décision constatée`, `### Conséquences`, `### Autres options`.

### Règles de rédaction

- Mentionner les fichiers sources précis, méthodes et contraintes réellement présents.
- Distinguer comportements implémentés, limites et propositions futures.
- Ne pas prétendre que les tests sont passés sans preuve.
- Utiliser des chemins relatifs vers les fichiers du dépôt.
- Un document de spécification = une fonctionnalité identifiable ; ne pas regrouper plusieurs fonctions indépendantes.
- Les instructions d’agents et de skills suivent **aussi** ce template ; leurs frontmatters peuvent ajouter les clés propres aux formats natifs (`name`, `description`, `applyTo`, `trigger`, `globs`, `alwaysApply`, `inclusion`).
- Les fichiers non Markdown (`.aider.conf.yml`, scripts et CSS/TS) respectent leur syntaxe native plutôt que ce modèle.

## Contraintes et limites

Cette page décrit un modèle rédactionnel, non une fonctionnalité applicative. Les sections restent obligatoires, y compris lorsque l’une n’est pas pertinente : écrire « Sans objet ».

## Validation

Chaque fichier `.md` doit présenter les cinq clés de métadonnées et les six sections standard ; la structure est contrôlable statiquement.

## Références

[Index](README.md) · [Spécification exemple](specifications/02-palette-categories.md) · [ADR exemple](adr/0004-modele-arborescent.md)
