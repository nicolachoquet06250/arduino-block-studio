---
id: "ADR-0040"
titre: "IA locale Chrome LanguageModel : modèle dans le navigateur, préférence locale, RAG sur catalogues réels, repli mots-clés, aucun serveur"
type: adr
statut: adopté
mise_a_jour: "2026-12-19"
---

# IA locale Chrome LanguageModel : modèle dans le navigateur, préférence locale, RAG sur catalogues réels, repli mots-clés, aucun serveur

## Contexte

Nicolas demande le 2026-12-19 une recherche par IA locale via l'API
Chrome `LanguageModel`, avec bouton de téléchargement du modèle et
toggle d'activation dans les Préférences, puis précise : « La
recherche sera aussi bien une recherche RAG dans Aide et support que
une recherche dans les paramètres ! » [SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md).
API et contraintes vérifiées sur developer.chrome.com (Prompt API,
Get started with built-in AI) : `availability()` en 4 états,
`create({ monitor })` + `downloadprogress` pour télécharger Gemini
Nano sur activation utilisateur, Chrome 148+ pour le web, matériel
et espace disque exigeants, français pris en charge.

> **Articulation 2026-12-19** : l'IA locale reste **prioritaire**
> quand elle est disponible ; Gemini côté serveur n'est utilisé qu'en
> repli si l'IA locale n'est pas disponible **et** que le toggle des
> Préférences est activé, toggle **toujours activable** même sans
> modèle téléchargé ([SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md)
> / [ADR-0042](0042-ia-gemini-serveur-interactions-streaming.md)).

## Objectifs

IA réellement locale (aucune donnée de recherche envoyée à un
serveur), activation explicite et réversible, réponses fondées sur
des contenus réels avec sources vérifiables, dégradation propre
partout où Chrome ou le modèle n'est pas là.

## Description

### Décision constatée

- **Modèle du navigateur, jamais hébergé par nous** : Prompt API
  Chrome (`LanguageModel`, Gemini Nano). Aucun modèle embarqué dans
  l'app, aucun appel serveur pour les recherches IA, aucune clé API.
- **Téléchargement uniquement sur clic** dans les Préférences
  (`create()` avec progression) ; au montage, `availability()`
  seule. Toggle sous le bouton, désactivé tant que le modèle n'est
  pas `available`.
- **Préférence locale au navigateur** (`localStorage`), pas en base
  compte : le modèle est installé par navigateur/appareil, un toggle
  de compte promettrait une IA absente ailleurs. Événement local +
  `storage` pour synchroniser dashboard, aide et documentation.
- **RAG sur catalogues réels, présélection locale** : contenu Aide /
  Support (`shared/saas/helpContent.ts`, source unique du panneau),
  catalogue des réglages (`shared/saas/settingsCatalog.ts`, onglets
  réels filtrés aux onglets visibles), catalogue documentation/blocs
  déjà chargé. Au plus 6 extraits bornés dans le prompt ; réponse
  JSON `{answer, sources: [indices]}` ; seuls les indices fournis
  sont acceptés, donc aucune source inventée possible dans
  l'affichage. Réponse en texte brut, jamais en HTML.
- **Repli mots-clés partout** : documentation (existant inchangé),
  aide et paramètres (nouveaux champs, fonctionnels sans IA). IA
  absente, modèle retiré, réponse illisible ou question hors
  contenu : message honnête, résultats mots-clés conservés.
- **Contraintes citées sans faux diagnostic** : `unavailable` ne dit
  pas quelle contrainte bloque ; l'interface cite les contraintes
  officielles Chrome comme explication générique et le dit.

```mermaid
flowchart LR
  P[Préférences : availability] -->|downloadable| D[Clic : create + progression]
  D --> A[Modèle prêt]
  A --> T[Toggle local activé]
  T --> R[Recherche : aide RAG / paramètres / documentation]
  R --> S[Présélection locale d'extraits réels]
  S --> M[Session LanguageModel éphémère]
  M --> V[Réponse texte + sources du catalogue]
  P -->|unsupported / unavailable| C[Bouton désactivé + contraintes officielles]
  R -.->|IA absente ou échec| K[Repli mots-clés]
```

### Conséquences

- Chrome récent et machine capable requis ; ailleurs, l'app reste
  entièrement fonctionnelle sans IA, avec l'explication des
  contraintes dans les Préférences.
- Qualité bornée par le petit modèle local et par la présélection
  par mots-clés (synonymes éloignés manqués possibles) ; assumé et
  documenté dans la SPEC-83.
- Le contenu d'aide et le catalogue des réglages deviennent des
  sources uniques à maintenir quand l'app évolue (un réglage ajouté
  au dashboard doit entrer dans `settingsCatalog.ts`).
- Validation réelle du téléchargement Gemini Nano impossible dans
  l'environnement de développement (pas de Chrome avec modèle) :
  états testés en API simulée, validation finale dans le Chrome de
  Nicolas.

### Autres options

- IA serveur (API hébergée) : rejetée, contraire à la demande
  « IA locale » et enverrait les questions à un tiers.
- Modèle embarqué type Transformers.js : rejetée, poids de
  téléchargement et maintenance sans commune mesure avec l'API
  navigateur demandée.
- Toggle persisté en base compte : rejetée, le modèle est par
  navigateur ; promesse fausse sur les autres appareils.
- Réponse libre sans indices de sources : rejetée, sources
  inventées possibles ; les indices bornent l'affichage au réel.

## Contraintes et limites

Chrome 148+ web, OS/matériel/espace selon la documentation Chrome
(SPEC-83). Pas de streaming de réponse dans ce lot (`prompt()`
simple, délai 60 s). Pas de suppression du modèle depuis l'app :
Chrome gère son cycle de vie (`chrome://on-device-internals`).

## Validation

`UNIT-SAAS-IA-01..08`, `COMP-SAAS-IA-01..11`, `E2E-SAAS-35..37`
(API simulée dans tous les états), captures des Préférences, suites
complètes et CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
`shared/saas/localAiSearch.ts` · `app/services/localAiSearch.ts` ·
https://developer.chrome.com/docs/ai/prompt-api ·
https://developer.chrome.com/docs/ai/get-started
