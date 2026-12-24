---
id: "ADR-0044"
titre: "Génération SVG/Mermaid et réponses blocs uniquement dans la recherche Aide / Support, autres recherches IA bridées, rendu sanitisé strict"
type: adr
statut: adopté
mise_a_jour: "2026-12-19"
---

# Génération SVG/Mermaid uniquement dans l'aide, reste bridé

## Contexte

Nicolas demande le 2026-12-19 que l'IA, locale ou Gemini, génère des
exemples de câblage en SVG, des diagrammes Mermaid et des réponses
documentation/blocs (quel bloc pour déclarer une variable), puis
précise : « Mais que dans la recherche dans l'aide » et « Le reste se
cantonne à leur rôle bridé ». Les quatre recherches IA existent déjà
(SPEC-83 locale prioritaire, SPEC-85 Gemini en repli) avec un socle
partagé `shared/saas/aiSearch.ts`. [SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md).

## Objectifs

Capacité générative utile là où Nicolas l'a demandée, sans élargir
les autres recherches, sans injection HTML/SVG/Mermaid, et sans
bloc/composant/broche inventés présentés comme réels.

## Description

### Décision constatée

```mermaid
flowchart TD
  Q["Question utilisateur"] --> WHERE{"Quelle recherche ?"}
  WHERE -->|Aide / Support| HELP["Corpus aide + blocs + câblage réels<br/>artefacts SVG/Mermaid autorisés"]
  WHERE -->|Paramètres| S["Rôle bridé : retrouver un réglage<br/>texte + navigation"]
  WHERE -->|Documentation / Blocs| D["Rôle bridé : réponse bornée aux extraits<br/>texte + sources"]
  HELP --> VALID["Validation artefacts<br/>bornes, broches Uno, directives refusées"]
  VALID --> RENDER["Rendu sanitisé strict<br/>ou repli code échappé"]
  S --> STRIP["Tout artefact ignoré<br/>prompt, parse, schéma, client"]
  D --> STRIP
```

- **Périmètre par construction, pas seulement par prompt** : les
  artefacts n'existent que dans le format `help` — prompt, schéma
  JSON Gemini, `parseAiAnswer(..., useCase)`, réponse serveur et
  validation client les ignorent ou les excluent pour
  `settings`/`documentation`/`blocks`. Le composant de rendu
  `HelpAiArtifacts.vue` n'est monté que par `HelpSupportPanel.vue`.
- **Corpus réel partagé** `shared/saas/helpAiKnowledge.ts` : aide +
  catalogue des blocs (`shared/data/blocks.ts`) + catalogue de
  câblage extrait en source unique client/serveur
  (`shared/data/wiringCatalog.ts`, l'éditeur SPEC-64 le réexporte).
  Présélection serveur pour Gemini, jamais d'extraits fournis par le
  client pour l'aide.
- **Rendu sanitisé strict** : DOMPurify en liste blanche (aucun
  script/événement/lien/image/style/URL), Mermaid
  `securityLevel: 'strict'` sans labels HTML puis même
  sanitisation, repli code échappé si invalide, broches hors Arduino
  Uno refusées en repli. Aucune dépendance ajoutée (`dompurify` et
  `mermaid` déjà dans le stack documentation).
- **Correction 2026-12-19, « Le câblage svg doit ressembler à celui
  qui est dans l'éditeur »** : le modèle ne dessine plus de SVG
  libre (générique, rejeté). Il renvoie un artefact `wiring`
  structuré (composant + broches du catalogue réel, validés par
  `connectorPins` comme dans l'éditeur) et l'application rend le
  SVG via `shared/data/wiringVisual.ts`, source visuelle unique
  partagée avec `WiringEditor.vue`, puis sanitise. Un SVG libre
  renvoyé malgré la consigne tombe en repli code, jamais rendu.
- **Moteurs inchangés** : locale prioritaire, Gemini repli
  conditionnel au toggle, documentation connecté + activé sinon
  classique.

### Conséquences

- Une demande SVG/Mermaid dans les paramètres ou la documentation
  reçoit au mieux une réponse texte bridée ; les tests verrouillent
  ce comportement à chaque couche (prompt, parse, schéma, client,
  interface, e2e).
- Le budget de sortie Gemini de l'aide passe à 4000 tokens (SVG),
  les autres usages restent à 700.
- Le dessin est celui de l'éditeur par construction ; seul le
  choix composant/broches vient du modèle, borné au catalogue.
  Sources citées, mention de vérification et repli code bornent le
  risque sans prétendre certifier le câblage.

### Autres options

- **Génération dans toutes les recherches IA** : écartée par Nicolas
  (« que dans la recherche dans l'aide », « le reste se cantonne à
  leur rôle bridé »).
- **SVG rendu tel quel en `v-html`** : écartée, injection directe du
  modèle dans la page.
- **Dessin déterministe maison sans modèle** : d'abord écartée,
  puis retenue pour le seul rendu après la correction de Nicolas :
  l'IA génère le choix composant/broches, le dessin est celui de
  l'éditeur, partagé par constantes — ni SVG libre du modèle, ni
  imitation approximative.
- **Artefacts dans le texte `answer` (markdown)** : écartée, format
  structuré séparé plus sûr à valider, brider et replier.

## Contraintes et limites

Aucun vrai modèle ni vraie clé manipulés ; validation réelle par
Nicolas après déploiement manuel. Jamais de cartes imbriquées.

## Validation

Tests unitaires/composants/e2e IA simulée (trois demandes, sanitisation,
périmètres bridés), validations complètes, CI PR #112 job par job,
captures des trois réponses.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) ·
[ADR-0040](0040-ia-locale-chrome-languagemodel-sans-serveur.md) ·
[ADR-0042](0042-ia-gemini-serveur-interactions-streaming.md)
