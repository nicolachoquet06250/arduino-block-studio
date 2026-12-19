---
id: "ADR-0042"
titre: "IA Gemini côté serveur via API Interactions et streaming SSE, clé en secret GitHub retranscrite dans .env, repli uniquement si IA locale indisponible et toggle activé"
type: adr
statut: adopté
mise_a_jour: "2026-12-19"
---

# IA Gemini côté serveur via API Interactions et streaming SSE

## Contexte

Nicolas demande le 2026-12-19 d'utiliser l'API Gemini avec sa clé
passée en secret GitHub, retranscrite dans `.env` par le pipeline,
modèle `gemini-3.5-flash-lite`, prompt et contexte adaptés à chaque
utilisation ; puis précise, capture de son test réel à l'appui,
« Tu peux utiliser le streaming si besoin ! » — son `curl` sur
`POST /v1beta/interactions` répond `status: completed`, `steps`
`model_output`. L'IA locale Chrome (SPEC-83, ADR-0040) vient d'être
livrée le même jour. [SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md).

Modèle et formats vérifiés sur la documentation officielle Google AI
for Developers le 2026-12-19 : « Gemini 3.5 Flash-Lite — Stable »,
endpoint `gemini-3.5-flash-lite` (page Models) ; Interactions REST
(`input`, `system_instruction`, `response_format` JSON, `store`,
streaming SSE `?alt=sse` + `stream: true`, événements `step.delta`,
en-tête `Api-Revision: 2026-05-20`).

## Objectifs

IA disponible pour tous les visiteurs/utilisateurs sans dépendre du
matériel Chrome, clé jamais exposée, réponses fondées sur les
contenus réels avec sources, expérience progressive, dégradation
propre partout (clé absente, erreur Google, streaming coupé).

## Description

### Décision constatée

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant C as Client (navigateur)
  participant S as Serveur Nitro
  participant G as Google Gemini Interactions
  U->>C: clic « Demander à Gemini »
  C->>S: POST /api/ai/search (useCase, question, stream)
  S->>S: présélection extraits (aide/paramètres) ou validation (docs/blocs)
  S->>G: POST /v1beta/interactions?alt=sse (x-goog-api-key, store false)
  G-->>S: SSE step.delta (JSON progressif)
  S-->>C: SSE delta (texte de la réponse)
  G-->>S: interaction.completed
  S-->>C: SSE done (réponse validée + sources réelles)
  Note over C: échec avant fragment = repli réponse complète,<br/>puis mots-clés
```

- **API Interactions, pas generateContent** : c'est l'API testée par
  Nicolas et recommandée par Google pour le nouveau code ; REST
  direct sans SDK (aucune dépendance ajoutée), `store: false`.
- **Clé serveur uniquement** : `NUXT_GEMINI_API_KEY`, secret GitHub
  d'environnement du même nom en `staging` et `production`, mappé
  dans les workflows préparés `ci/deploy-*.yml` (copie par Nicolas),
  généré dans `.env`, liste blanche runtime, jamais
  `runtimeConfig.public`, jamais journalisée, en-tête
  `x-goog-api-key` (jamais dans l'URL).
- **IA locale prioritaire, Gemini repli conditionnel** (précision
  Nicolas 2026-12-19 : « Gemini tu l'utilise que [si] l'ia local n'est
  pas disponible et que le toggle est activé dans les préférences !
  Et laisse tout le temps activé le toggle ») : un seul bouton, celui
  du moteur réellement utilisé ; Gemini uniquement si IA locale
  indisponible ET toggle activé ; toggle désactivé = aucune IA,
  aucun appel Gemini. Toggle **toujours activable**, même sans modèle
  local téléchargé. L'en-tête de réponse nomme le moteur.
- **Documentation : connecté + activé, sinon classique** (précision
  Nicolas 2026-12-19) : aucune UI IA dans la documentation pour un
  visiteur déconnecté ou toggle désactivé ; garde client (session
  `/api/auth/session`) et serveur (`requireSession` sur
  `/api/ai/search`, tous usages, 401 déconnecté).
- **Contexte borné et sources non inventables** : socle partagé
  `shared/saas/aiSearch.ts` (présélection, prompts par usage,
  réponse JSON `{answer, sources: [indices]}` validée) réutilisé par
  Gemini et l'IA locale. Aide/paramètres présélectionnés côté
  serveur ; docs/blocs fournis par le navigateur mais validés/bornés
  côté serveur et revalidés côté client.
- **Streaming relayé, repli complet** : le serveur extrait
  progressivement le champ `answer` du JSON streamé et relaie du
  texte ; échec avant fragment = réponse JSON complète ; erreur
  franche (clé absente, limite) sans second appel.
- **Protection du quota** : limite de débit par IP en mémoire,
  question et extraits bornés, timeout.

### Conséquences

- Chaque recherche Gemini consomme le quota Google de Nicolas et
  envoie question + extraits à Google (dit dans l'interface) ;
  `store: false` limite la conservation côté Google.
- Sans secret posé (ou avant copie des workflows par Nicolas), le
  repli Gemini répond 503 proprement et les mots-clés prennent le
  relais : aucun faux fonctionnement.
- L'endpoint exige une session (documentation incluse) ; la limite
  par IP reste par instance, pas un compteur partagé.

### Autres options

- **generateContent classique** : écarté, Nicolas a testé
  Interactions et Google la recommande pour le nouveau code.
- **SDK `@google/genai`** : écarté, REST direct suffit et évite une
  dépendance ; les formats sont testés avec API simulée.
- **Remplacer l'IA locale / Gemini principal** : écarté par Nicolas
  le 2026-12-19, l'IA locale reste prioritaire quand elle est
  disponible ; Gemini ne sert qu'en repli conditionnel.
- **Bascule silencieuse entre moteurs** : écartée, le bouton et
  l'en-tête de réponse nomment toujours le moteur réellement utilisé.

## Contraintes et limites

Aucune vraie clé manipulée ; validation réelle avec la clé de Nicolas
après pose des secrets, copie des workflows et déploiement manuel.
Jamais de cartes imbriquées.

## Validation

Tests unitaires/composants/e2e avec API simulée (complète et
streaming), validations complètes, CI PR #112 job par job, captures.

## Références

[SPEC-85](../specifications/85-ia-gemini-serveur-interactions-streaming.md) ·
[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) ·
[ADR-0040](0040-ia-locale-chrome-languagemodel-sans-serveur.md) ·
[Variables d'environnement](../technique/variables-environnement-saas.md)
