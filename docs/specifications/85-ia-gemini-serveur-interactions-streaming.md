---
id: "SPEC-85"
titre: "IA Gemini côté serveur : API Interactions, modèle gemini-3.5-flash-lite, streaming, RAG aide, paramètres, documentation et blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# IA Gemini côté serveur : API Interactions, modèle gemini-3.5-flash-lite, streaming

## Contexte

Demandes Nicolas du 2026-12-19 : « Pour la partie IA, tu va utiliser
l'api de gemini avec ma cle d'api que je te passerai en secret github
pour que Tu la retranscrive dans le .env via le pipeline. Tu utilisera
le modèle gemini-3.5-flash-lite. En lui envoyant le prompt et le
contexte adéquat en fonction de l'utilisation (recherche de réponse à
des questions, recherche de paramètres, etc) », puis, capture de son
test réel à l'appui : « Tu peux utiliser le streaming si besoin ! »
Son `curl` POST `https://generativelanguage.googleapis.com/v1beta/interactions`
(en-tête `x-goog-api-key`, modèle `gemini-3.5-flash-lite`, champ
`input`) répond `status: completed` avec des `steps` `model_output`
contenant le texte.

Vérifié sur la documentation officielle Google AI for Developers le
2026-12-19 : page Models (« Gemini 3.5 Flash-Lite — Stable », endpoint
`gemini-3.5-flash-lite`, https://ai.google.dev/gemini-api/docs/models)
et guide Interactions (POST `/v1beta/interactions`, `input`,
`system_instruction`, `response_format` JSON, streaming SSE
`?alt=sse` + `stream: true`, événements `step.delta` avec delta texte,
en-tête `Api-Revision: 2026-05-20`). Décision : [ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md).

## Objectifs

- Gemini **côté serveur uniquement**, en **repli** des quatre usages
  (RAG Aide / Support, recherche de paramètres, recherche
  documentation, recherche blocs) quand l'IA locale n'est pas
  disponible et que le toggle des Préférences est activé (précision
  Nicolas 2026-12-19). Prompt et contexte adaptés à chaque usage,
  extraits pertinents bornés, sources réelles citées, aucune source
  inventée.
- Clé par `NUXT_GEMINI_API_KEY`, secret GitHub d'environnement du même
  nom (`staging` et `production`), retranscrite dans `.env` par le
  pipeline ; jamais exposée au client, jamais journalisée.
- Réponse progressive en streaming, repli propre : réponse complète
  si le streaming échoue, puis mots-clés.
- Articulation honnête dans l'interface : un seul bouton, celui du
  moteur réellement utilisé — « IA locale » si elle est disponible,
  « Gemini (repli) » si elle ne l'est pas et que le toggle est
  activé, aucun bouton IA si le toggle est désactivé.

## Description

### Architecture

```mermaid
flowchart LR
  UI["Interface<br/>aide / paramètres / docs / blocs"] -->|"POST /api/ai/search<br/>useCase + question<br/>(+ extraits docs/blocs validés)"| API["Serveur Nitro<br/>server/api/ai/search.post.ts"]
  API -->|"présélection aide/paramètres<br/>catalogues partagés"| CAT["shared/saas<br/>helpContent / settingsCatalog / aiSearch"]
  API -->|"POST /v1beta/interactions?alt=sse<br/>x-goog-api-key (serveur)<br/>model gemini-3.5-flash-lite, store false"| GEM["Google Gemini<br/>Interactions API"]
  GEM -->|"SSE step.delta"| API
  API -->|"SSE delta / done / error<br/>réponse progressive + sources"| UI
  UI -.->|"prioritaire si disponible"| LOC["IA locale Chrome<br/>LanguageModel (SPEC-83)"]
  UI -.->|"repli"| KW["Recherche par mots-clés"]
```

### Usages, prompts et contexte

Socle commun `shared/saas/aiSearch.ts` : présélection des extraits
(score titre/chemin/contenu, au plus 6 extraits bornés), prompt par
usage (`buildAiMessages`), validation de la réponse JSON
`{answer, sources: [indices]}` — seuls les indices d'extraits
réellement fournis sont acceptés, donc aucune source inventée ne peut
être affichée. Les extraits sont présentés comme des données, jamais
comme des instructions (anti prompt-injection).

| Usage | Contexte envoyé | Prompt système (résumé) | Sources affichées |
|---|---|---|---|
| `help` | Extraits du contenu Aide / Support réel, présélectionnés **côté serveur** (`shared/saas/helpContent.ts`) | Assistant Aide/Support, action concrète dans l'interface, uniquement les extraits | Section d'aide + navigation vers l'onglet |
| `settings` | Extraits du catalogue des réglages, présélectionnés **côté serveur** (`shared/saas/settingsCatalog.ts`) | Retrouver le réglage, où cliquer, aucun réglage hors extraits | Boutons « Ouvrir … » vers les onglets réels disponibles |
| `documentation` | Extraits du catalogue documentation du navigateur, validés et bornés côté serveur (chemin `docs/*.md`, lien `/docs/…`, taille) | Répondre depuis les extraits de documentation, citer les pages | Liens réels du catalogue, revalidés côté client |
| `blocks` | Extraits des fiches de blocs, même validation | Quel bloc utiliser, branchement/configuration, aucun bloc/broche/paramètre inventé | Liens réels des fiches |

Question hors contenu (aucun extrait pertinent) : aucune réponse
inventée, message honnête, mots-clés conservés. Réponse en texte brut,
jamais en HTML.

### Streaming et replis

- Client → serveur : `stream: true`, réponse SSE `delta` (fragments de
  texte de la réponse, extraits progressivement du JSON streamé —
  jamais le JSON brut affiché), `done` (réponse finale validée +
  sources), `error` (code + message sans secret).
- Serveur → Google : Interactions `?alt=sse`, `stream: true`,
  `store: false` (aucune interaction conservée côté Google),
  `response_format` JSON structuré `{answer, sources}`,
  `generation_config.max_output_tokens: 700`.
- Streaming indisponible ou échec avant le premier fragment : repli
  automatique sur la réponse JSON complète (même endpoint,
  `stream: false`). Échec après fragments : texte partiel conservé,
  erreur affichée, jamais présenté comme complet.
- Clé absente : 503 explicite `not_configured`, aucun second appel ;
  l'interface affiche l'erreur et les mots-clés restent utilisables.
- Limite de débit par IP (20 recherches / 10 minutes, mémoire
  serveur) pour protéger le quota de la clé sur un endpoint public ;
  question bornée à 500 caractères, timeout 60 s.

### Clé, pipeline, environnements

`NUXT_GEMINI_API_KEY` suit la mécanique existante : secret GitHub
d'environnement du même nom dans `staging` **et** `production`,
mappé dans `ci/deploy-staging.yml` / `ci/deploy-production.yml`
(préparés dans `ci/`, copie par Nicolas — permission `workflows`
absente côté Muse), généré dans `.env` par
`scripts/generate-runtime-env.mjs`, chargé au démarrage par le plugin
runtime-env (liste blanche `server/utils/runtimeEnv.ts`), lu par
`server/utils/saasConfig.ts`, jamais dans `runtimeConfig.public`.
Détail : [variables d'environnement](../technique/variables-environnement-saas.md).
Secret absent = variable omise, déploiement non bloqué, repli Gemini
en 503 propre et mots-clés actifs.

### Articulation avec l'IA locale (SPEC-83, règle Nicolas 2026-12-19)

« Gemini tu l'utilise que [si] l'ia local n'est pas disponible et que
le toggle est activé dans les préférences ! Et laisse tout le temps
activé le toggle dans les préférences ! » Matrice appliquée partout
(aide, paramètres, documentation, blocs), via `resolveAiEngine` :

| Toggle | IA locale | Moteur |
|---|---|---|
| désactivé | indifférent | aucune IA, mots-clés, **aucun appel Gemini** |
| activé | disponible (`available`) | **IA locale**, rien envoyé |
| activé | indisponible / non téléchargée / incompatible / erreur | **Gemini en repli** (serveur, streaming) |
| activé | vérification en cours | aucun moteur choisi, pas de Gemini prématuré |

**Documentation** (précision Nicolas 2026-12-19 : « Dans la
documentation, n'active la recherche par api ia que si je suis
connecté et qu'elle est activée sinon reste en recherche
classique ! ») : la recherche IA (locale comme Gemini) n'y est
proposée que si l'utilisateur est **connecté** et le toggle activé ;
déconnecté ou toggle désactivé = recherche classique seule, aucun
bouton ni promesse IA. Garde côté client (session vérifiée via
`/api/auth/session`, aucune UI IA tant qu'elle n'est pas confirmée)
**et côté serveur** (`requireSession` sur `/api/ai/search`, tous
usages : aucun appel Gemini déconnecté, 401).

**Hauteur de la sidebar documentation** (Nicolas 2026-12-19 : « quand
je fais une recherche ia, les résultats dépassent en bas ! Il
faudrait que la hauteur max de la sidebar soit la hauteur de la page
et au-delà la section devient scrollable ») : la sidebar de
`/docs/*` ne dépasse jamais la hauteur de la page (viewport, en-tête
déduit), desktop comme mobile ; au-delà de la hauteur disponible, la
section résultat IA (réponse + sources, section plate sans carte
imbriquée, focusable au clavier) défile à l'intérieur de la sidebar,
et les résultats par mots-clés conservent une bande visible et
scrollable en bas. Aucun dépassement en bas, aucun défilement de la
page induit par une réponse longue (locale comme Gemini en
streaming). Vérifié par COMP-DOCSWEB-04 et E2E-SAAS-46.

Le toggle des Préférences est **toujours activable**, y compris avant
le téléchargement du modèle local et sur navigateur incompatible :
il commande la recherche IA entière. Le bouton de téléchargement et
les indicateurs par critère sont inchangés. L'en-tête de chaque
réponse nomme le moteur réellement utilisé (« Réponse de l'IA
locale » / « Réponse de Gemini en repli (IA locale indisponible) »),
et la note sous le champ annonce le moteur avant le clic.

## Contraintes et limites

- Aucune vraie clé dans le code, les tests, les logs ou ce document ;
  tests avec API Gemini simulée uniquement. Le comportement réel avec
  la clé de Nicolas reste à valider par lui après pose du secret et
  déploiement manuel (aucun déploiement par ce lot).
- Coût/quota Gemini à la charge du compte Google de Nicolas ; la
  limite de débit est par instance de serveur et remise à zéro au
  redémarrage (pas de compteur partagé multi-instances).
- La question et les extraits pertinents transitent par Google
  (dit dans l'interface) ; `store: false` évite la conservation de
  l'interaction côté Google, sans préjuger de ses journaux d'API.
- Documentation/blocs : les extraits viennent du catalogue déjà
  chargé dans le navigateur (public), validés côté serveur ; un
  client malveillant ne peut faire citer que des chemins `docs/*.md`
  et liens `/docs/…`, bornés en taille.
- Jamais de cartes imbriquées ; sections plates existantes réutilisées.

## Validation

Tests unitaires `tests/unit/saasGeminiSearch.test.ts` (Interactions
simulée : complète, streaming, erreurs, clé jamais exposée, prompts
par usage, limite de débit, pipeline), composants
`tests/components/saasGeminiSearch.test.ts` (aide/paramètres en
streaming simulé, erreur avec repli, préférences), e2e
`tests/e2e/saasSmoke.spec.ts` (serveur simulé par interception,
réponse progressive et sources). Validations complètes et CI de la
PR #112 ; captures de l'interface aide/paramètres/documentation.

## Références

[SPEC-83](83-recherche-ia-locale-languagemodel.md) ·
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md) ·
[ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md) ·
[Variables d'environnement](../technique/variables-environnement-saas.md) ·
[Index](../README.md)
