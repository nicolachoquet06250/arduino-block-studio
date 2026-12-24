---
id: "SPEC-87"
titre: "IA Aide / Support : exemples de câblage SVG, diagrammes Mermaid et réponses blocs/documentation, uniquement dans l'aide"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# IA Aide / Support : SVG, Mermaid et blocs, uniquement dans l'aide

## Contexte

Demandes Nicolas du 2026-12-19 : « L'IA que ce soit gemini ou locale
doit etre capable de generer des exemples de cablage en svg si un
utilisateur le lui demande ou encore un diagramme mermaid ou même
aller taper dans la documentation et lui dire par exemple quel bloque
il faut utiliser pour déclarer une variable », précisées par « Mais
que dans la recherche dans l'aide » et « Le reste se cantonne à leur
rôle bridé ». Socle existant : IA locale Chrome `LanguageModel`
prioritaire (SPEC-83), Gemini `gemini-3.5-flash-lite` côté serveur en
repli si IA locale indisponible et toggle activé (SPEC-85).

## Objectifs

- Dans la **recherche Aide et support uniquement**, les deux moteurs
  (locale prioritaire, Gemini en repli selon les règles existantes)
  peuvent, à la demande de l'utilisateur :
  générer un **exemple de câblage rendu en SVG** dans l'interface
  (avec ou sans le mot SVG — voir déclenchement ci-dessous),
  générer un **diagramme Mermaid** rendu, et répondre sur les
  **blocs/documentation** (par exemple quel bloc utiliser pour
  déclarer une variable) à partir du catalogue réel, sources citées.
- **Paramètres, documentation et blocs restent cantonnés à leur rôle
  bridé** : paramètres = retrouver un réglage, documentation/blocs =
  réponses texte bornées aux extraits. Aucune génération SVG/Mermaid
  hors aide, vérifié par tests à chaque couche.
- Rendu sûr : SVG sanitisé strictement, Mermaid strict sans
  injection, repli texte/code si la génération est invalide, jamais
  de broche inventée sans signalement.

## Description

### Architecture et périmètre

```mermaid
flowchart LR
  HELP["Recherche Aide / Support<br/>HelpSupportPanel.vue"] -->|corpus aide + blocs + câblage<br/>helpAiKnowledge.ts| ENGINE{"IA locale disponible ?"}
  ENGINE -->|oui, prioritaire| LOCAL["LanguageModel Chrome<br/>rien envoyé"]
  ENGINE -->|non + toggle activé| GEM["Gemini serveur repli<br/>/api/ai/search useCase=help"]
  LOCAL --> ART["Réponse + sources + artefacts<br/>wiring structuré / mermaid (aide seulement)"]
  GEM --> ART
  ART --> RENDER["HelpAiArtifacts.vue<br/>sanitisation stricte, repli code"]
  SETTINGS["Paramètres"] -.->|rôle bridé : réglage, texte| ENGINE
  DOCS["Documentation / Blocs"] -.->|rôle bridé : extraits, texte| ENGINE
```

### Corpus réel de l'aide

`shared/saas/helpAiKnowledge.ts`, partagé navigateur/serveur (la
présélection Gemini reste côté serveur, jamais fournie par le
client) :

- contenu d'aide réel (`shared/saas/helpContent.ts`) ;
- un extrait par **bloc réel** du catalogue
  (`shared/data/blocks.ts` : titre, catégorie, champs, options,
  valeurs par défaut — le bloc « Variable », catégorie Variables &
  mémoire, modes `init`/`use`/`assign`, `dataType`…) ;
- un extrait par **composant de câblage réel**
  (`shared/data/wiringCatalog.ts`, source unique extraite de
  l'éditeur de câblage SPEC-64 : connecteurs et broches par défaut,
  par exemple LED + résistance 220 Ω, SIG vers D13, GND) ;
- une entrée d'orientation décrivant les générations possibles dans
  l'aide. Au plus 8 extraits bornés sont fournis au modèle.

### Prompts, format et bridage des autres usages

Socle `shared/saas/aiSearch.ts` :

- Prompt `help` : compte/projets/abonnement/classes **et** blocs/
  câblage depuis les extraits ; câblage dès qu'un exemple, schéma,
  branchement ou montage est demandé, en artefact structuré `{"kind":"wiring","devices":[…]}`
  (type de composant des extraits, exactement ses connecteurs,
  broches compatibles D0–D13, A0–A5, 5V, GND) — consigne explicite
  « ne dessine jamais de SVG libre », l'application rend le SVG
  avec le visuel exact de l'éditeur ; Mermaid seulement sur
  demande explicite (sans directive `%%{init}`, sans `click`, sans
  lien) ; sinon `artifacts: []`.
- Prompts `settings`/`documentation`/`blocks` : mention explicite
  « Rôle bridé : réponse texte uniquement, ne génère jamais de SVG ni
  de diagramme Mermaid », format JSON sans `artifacts`.
- `parseAiAnswer(raw, candidates, useCase)` n'accepte les artefacts
  que pour `help` ; tout autre usage (défaut inclus) les ignore.
  Même défense côté client Gemini (`app/services/geminiSearch.ts`),
  côté serveur (artefacts renvoyés seulement pour `help`) et dans le
  schéma JSON Gemini (`server/utils/gemini.ts` : `artifacts` et
  budget 4000 tokens pour `help` seulement, 700 et schéma inchangé
  pour les autres usages).
- Validation des artefacts : au plus 2. Câblage : 1 à 6 composants
  du catalogue réel, exactement leurs connecteurs, broche
  compatible avec chaque type de signal (`connectorPins`, même
  règle que l'éditeur : analogique sur A0–A5, SDA A4, SCL A5, 5V,
  GND) ; composant/connecteur/broche inventés ou incompatibles
  refusés. Un SVG libre renvoyé malgré la consigne n'est jamais
  rendu (générique, pas le rendu de l'éditeur) : repli code.
  Mermaid borné à 6 000 caractères sans
  directive/`click`/`javascript:`/`<script>`/`href=`, broches hors
  Arduino Uno (D14+, A6+) refusées. Tout artefact invalide devient
  un repli `code` affiché en texte échappé, jamais rendu.
- **Déclenchement câblage sans le mot SVG** (retour Nicolas
  2026-12-19 : « J'ai essayé de lui demander des exemples de câblage
  et il m'a juste donner les liens vers l'éditeur de câblage »).
  Cause : le prompt n'autorisait l'artefact que sur demande
  explicite « en SVG » ; sans ce mot, le modèle répondait par les
  liens des extraits de câblage (href éditeur), la présélection
  étant pourtant correcte. Correction en trois couches :
  détection d'intention déterministe partagée
  (`detectWiringIntent`, `shared/saas/aiSearch.ts` : câblage,
  branchement, brancher, montage, schéma de connexions, composant
  nommé ou générique ; simple navigation vers l'éditeur exclue),
  prompt renforcé dès l'intention détectée (« jamais seulement des
  liens »), et garantie d'artefact (`ensureWiringArtifacts`) : si le
  modèle ne renvoie aucun artefact `wiring` valide, l'exemple du
  catalogue réel (broches par défaut de l'éditeur, source citée)
  est ajouté d'office — « des exemples de câblage » donne LED
  (SIG D13) + bouton poussoir (SIG D2), un composant nommé donne
  son exemple. Appliqué aux deux moteurs (locale et Gemini, client
  et serveur) ; hors aide, aucun artefact. Vérifié par
  UNIT-SAAS-AIDE-09, COMP-SAAS-AIDE-06 et E2E-SAAS-47 (modèle
  simulé en liens seuls, comme le cas réel).
- Schéma JSON Gemini `help` : `kind` ∈ `wiring`/`mermaid`,
  `devices[].type` énuméré sur les 8 composants réels, `pins`
  objet de chaînes ; aucun champ `svg` libre.

### Rendu sécurisé

`app/components/saas/HelpAiArtifacts.vue` (monté uniquement par le
panneau d'aide) et `app/services/helpAiArtifacts.ts` :

- Câblage : rendu par `shared/data/wiringVisual.ts`, source visuelle
  unique partagée avec `WiringEditor.vue` (constantes canvas
  850×480, fond `#0b1220` à grille pointillée, carte Uno R3
  `#125569` verticale, broches D à gauche/A à droite, boîtes
  composants 174×82 `#111e32`, fils courbes colorés par signal,
  placement alterné gauche/droite de l'éditeur) — ressemblance par
  construction, pas par imitation du modèle. Le SVG ainsi produit
  passe ensuite DOMPurify en liste blanche (grille `pattern`
  incluse) ; aucun script, événement `on*`, lien, image,
  `foreignObject`, style ou URL externe ne subsiste.
- Mermaid : `securityLevel: 'strict'`, `htmlLabels: false` (même
  configuration que la documentation), SVG produit sanitisé de même
  (le `<style>` de Mermaid lui-même est seul toléré, jamais celui du
  modèle).
- Échec de rendu ou génération invalide : message explicite et code
  source en texte échappé.
- Le câblage généré porte la mention de vérification des broches
  dans l'éditeur de câblage avant branchement ; sources du catalogue
  citées sous la réponse. Section plate, séparateurs : **jamais de
  cartes imbriquées**.

### Moteurs inchangés

IA locale prioritaire si disponible, Gemini uniquement en repli si
locale indisponible **et** toggle activé, toggle toujours activable,
documentation IA uniquement connecté + activé sinon classique :
aucune de ces règles n'est modifiée. Le streaming Gemini affiche le
texte progressivement ; les artefacts arrivent avec la réponse finale
validée.

Depuis [SPEC-90](90-header-documentation-liens-aide.md) (Nicolas 2026-12-19), chaque source bloc porte le lien direct de sa page de documentation réelle et la mention citée dans la réponse devient ce lien, en plus du reste de l'exploitation.

## Contraintes et limites

- Le dessin ne dépend plus du modèle : seul le choix composant/
  broches vient de l'IA (locale ou Gemini), borné au catalogue réel
  et aux broches compatibles. Le schéma reste un exemple, pas une
  certification électrique ; la vérification des broches reste
  demandée à l'utilisateur. Aucun vrai modèle ni vraie clé dans les
  tests : IA simulée, comportement réel à valider par Nicolas après
  déploiement manuel (aucun déploiement par ce lot).
- Un choix valide mais inadapté (broche compatible mais pas celle
  du programme) ne peut pas être détecté automatiquement : sources
  citées et mention de vérification sont le garde-fou.
- Jamais de cartes imbriquées ; aucun `.github/workflows/*` touché.

## Validation

Tests unitaires `tests/unit/saasHelpAi.test.ts` (corpus réel,
présélection variable/LED, prompts bridés, artefacts acceptés pour
`help` et ignorés ailleurs, repli code dont SVG libre et broches
incompatibles, sanitisation, schéma Gemini, client Gemini/locale,
`UNIT-SAAS-AIDE-08` équivalence trait pour trait avec les constantes
de l'éditeur), composants `tests/components/saasHelpAi.test.ts`
(câblage rendu comme l'éditeur et sanitisé, Mermaid rendu, bloc
variable sourcé, repli invalide, paramètres bridés), e2e
`E2E-SAAS-45` dans `tests/e2e/saasSmoke.spec.ts` (vrai rendu
Mermaid navigateur, trois demandes, marqueurs visuels éditeur,
paramètres bridés). Validations complètes et CI de la PR #112 ;
captures comparées éditeur vs aide.

## Références

[SPEC-83](83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85](85-ia-gemini-serveur-interactions-streaming.md) ·
[SPEC-64](64-editeur-cablage.md) ·
[ADR-0044](../adr/0044-ia-aide-svg-mermaid-perimetre-bride.md) ·
[Index](../README.md)
