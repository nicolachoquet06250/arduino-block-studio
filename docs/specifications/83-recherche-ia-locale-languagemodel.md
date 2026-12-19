---
id: "SPEC-83"
titre: "Recherche par IA locale Chrome LanguageModel : téléchargement du modèle et toggle en Préférences, RAG Aide/Support, recherche paramètres et documentation"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# Recherche par IA locale Chrome LanguageModel : téléchargement du modèle et toggle en Préférences, RAG Aide/Support, recherche paramètres et documentation

## Contexte

Demandes Nicolas du 2026-12-19 : « Intégrer si disponible dans mon
navigateur une fonctionnalité de recherche par IA locale via l’API
chrome LanguageModel ! Si elle est disponible, propose moi un bouton
de téléchargement du modèle dans mes préférences puis en dessous un
bouton toggle pour l'activer ou désactiver la fonctionnalité (le
toggle reste désactivé tant que le modèle n'est pas téléchargé. Si
elle est compatible (mon navigateur respecte les contraintes),
laisser le bouton de téléchargement actif. Sinon désactive le et
explique les contraintes pour lesquelles l'utilisateur n'y a pas
accès. » Précision du même jour : « La recherche sera aussi bien une
recherche RAG dans Aide et support que une recherche dans les
paramètres ! » Décision d'architecture :
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).

API vérifiée sur les sources officielles Chrome le 2026-12-19
([Prompt API](https://developer.chrome.com/docs/ai/prompt-api),
mise à jour 2026-10-21 ;
[Get started with built-in AI](https://developer.chrome.com/docs/ai/get-started),
mise à jour 2026-12-02) : `LanguageModel.availability()` renvoie
`unavailable` / `downloadable` / `downloading` / `available` ;
`LanguageModel.create({ monitor })` déclenche le téléchargement du
modèle Gemini Nano avec événements `downloadprogress` (`loaded`
0..1) et exige une activation utilisateur quand le modèle n'est pas
encore téléchargé ; session puis `prompt()`, `destroy()` pour
libérer. Prompt API disponible pour le web depuis Chrome 148
(extensions : Chrome 138), français pris en charge en entrée/sortie
texte (`expectedInputs`/`expectedOutputs`).

> **Articulation 2026-12-19** : l'IA locale reste **prioritaire**
> quand elle est disponible ; Gemini côté serveur n'est utilisé qu'en
> repli si l'IA locale n'est pas disponible **et** que le toggle des
> Préférences est activé, toggle **toujours activable** même sans
> modèle téléchargé ([SPEC-85](85-ia-gemini-serveur-interactions-streaming.md)
> / [ADR-0042](../adr/0042-ia-gemini-serveur-interactions-streaming.md)).

## Objectifs

- Préférences du dashboard : section plate « Recherche par IA
  locale » sous les cartes de thème (jamais de carte imbriquée),
  bouton de téléchargement du modèle actif si le navigateur est
  compatible, désactivé avec les contraintes officielles expliquées
  sinon ; en dessous, toggle d'activation désactivé tant que le
  modèle n'est pas téléchargé. Aucun téléchargement sans clic
  explicite, progression visible, erreurs claires, état « Modèle
  prêt ».
- Trois usages, uniquement quand modèle téléchargé **et** toggle
  activé, repli propre par mots-clés sinon, aucune donnée envoyée à
  un serveur pour ces recherches :
  1. **RAG Aide / Support** : réponses fondées sur le contenu réel
     de l'aide existante, sources citées (section d'origine), aucun
     contenu inventé ; question hors contenu = dit honnêtement.
  2. **Recherche dans les paramètres** : retrouver un réglage du
     dashboard (profil, abonnement, factures, sécurité,
     préférences…) en langage naturel et naviguer vers lui.
  3. **Recherche documentation / blocs** : réponse du modèle local
     fondée sur des extraits réels du catalogue déjà présent dans le
     navigateur, liens sources réels uniquement.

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

## Description

### Préférences : états et contraintes

```mermaid
stateDiagram-v2
  [*] --> checking: montage (availability seule)
  checking --> unsupported: pas d'API LanguageModel
  checking --> unavailable: incompatible
  checking --> downloadable: compatible, modèle absent
  checking --> downloading: téléchargement en cours dans Chrome
  checking --> available: modèle prêt
  downloadable --> downloading: clic « Télécharger le modèle » (create + monitor)
  downloading --> available: progression 100 %, session fermée
  unsupported --> [*]: bouton désactivé + contraintes
  unavailable --> [*]: bouton désactivé + contraintes
  available --> [*]: toggle activable
```

- Au montage, seule `availability()` est appelée : jamais de
  `create()`, donc jamais de téléchargement sans clic.
- Compatible (`downloadable`/`downloading`) : bouton actif. Au
  chargement, l'état `downloadable` affiche exactement (libellé
  Nicolas 2026-12-19) : « Votre navigateur prend en charge l’IA
  locale. Chrome vérifiera si le modèle peut être installé. » —
  `availability()` prouve la prise en charge de l'API, pas que le
  modèle pourra s'installer (espace disque notamment). Le clic
  appelle `create()` avec `monitor`/`downloadprogress`, affiche la
  progression (barre + %), puis ferme la session et revérifie
  `availability()` ; « Modèle prêt » quand `available`.
- **Absence de progression** (Nicolas 2026-12-19) : si, après le
  clic, Chrome ne signale aucune progression (aucun événement
  `downloadprogress` en augmentation) pendant 30 s
  (`LOCAL_AI_NO_PROGRESS_TIMEOUT_MS`, réarmé à chaque progression
  réelle), la tentative est annulée via `AbortSignal`, l'interface
  est débloquée et un message plat (jamais de carte imbriquée)
  invite à vérifier l'espace libre (22 Go exigés) avec un bouton
  « Réessayer le téléchargement » qui relance un `create()` propre.
  Une résolution tardive de la tentative annulée est ignorée ;
  l'interface ne reste jamais bloquée indéfiniment sur un `create()`
  silencieux.
- Incompatible (`unsupported` = API absente, `unavailable` = modèle
  impossible sur l'appareil, `error`) : bouton désactivé et
  **indicateur par critère** (demande Nicolas 2026-12-19 : « les
  barres seront rouge ou verte selon si le critère est OK ou non »),
  liste plate sans carte imbriquée. Cinq critères, barre remplie en
  proportion du seuil, **verte** si le critère est OK, **rouge**
  sinon, **grise sans verdict** si le navigateur ne permet pas de le
  mesurer ou de conclure :
  1. **Navigateur et système** (mesuré : `userAgentData` haute
     entropie, repli user-agent) — Chrome 148+ sur ordinateur
     (Windows 10/11, macOS 13+, Linux, ChromeOS plateforme 16389.0.0+
     sur Chromebook Plus ; Android, iOS et ChromeOS hors Chromebook
     Plus exclus). La version macOS du user-agent réduit étant figée
     à 10.15.7, elle est non concluante sans `userAgentData`.
  2. **Espace de stockage** (non mesurable) — 22 Go libres exigés sur
     le volume du profil Chrome (modèle retiré sous 10 Go libres),
     barre grise « non mesurable dans le navigateur » avec renvoi à
     l'explorateur de fichiers. Jamais de barre calculée depuis
     `storage.estimate()` : depuis Chrome 148 son quota rapporté est
     artificiel (usage + 10 Gio au plus), donc quota moins usage
     vaudrait presque toujours ~10 Go, sous les 22 Go requis — rouge
     en permanence même avec 500 Go libres.
  3. **Mémoire vive, voie CPU** (estimation) — 16 Go de RAM face au
     palier `navigator.deviceMemory` (arrondi en puissance de 2,
     libellé « palier navigateur, environ ») : vert si palier ≥ 16,
     rouge si palier ≤ 8, absent (hors Chromium) non mesurable.
  4. **Cœurs, voie CPU** (mesuré) — 4 cœurs face à
     `navigator.hardwareConcurrency` (cœurs logiques déclarés).
  5. **Carte graphique, voie GPU** (non mesurable) — GPU strictement
     plus de 4 Go de VRAM : la VRAM n'est exposée par aucune API web
     (WebGL donne au mieux le nom du GPU, affiché quand disponible),
     donc barre grise hachurée sans verdict ni remplissage.
  La connexion illimitée/non mesurée exigée pour le téléchargement
  initial est citée comme non mesurable. Aucun verdict global ne se
  déduit des barres (GPU ou CPU est un OU, seul
  `LanguageModel.availability()` tranche) ; si tout le mesurable est
  vert et que Chrome bloque, l'interface dit que le blocage vient
  d'un critère non mesurable (disque ou VRAM), sans désigner lequel. **Honnêteté** : l'API ne dit
  pas quelle contrainte bloque (`unavailable` sans détail) ;
  l'interface le dit, les indicateurs sont mesurés/estimés localement
  sans aucun envoi réseau, jamais présentés comme un diagnostic de
  Chrome, et aucun chiffre n'est inventé.
- Toggle (interrupteur `role="switch"`) sous le bouton, désactivé
  tant que l'état n'est pas `available`. Préférence persistée en
  `localStorage` de ce navigateur (le modèle vit dans le navigateur,
  pas dans le compte : un autre appareil peut ne pas l'avoir),
  événement local + `storage` pour synchroniser les écrans.

### Les trois recherches

Présélection locale commune (`selectLocalAiCandidates`) : scoring
titre/chemin/contenu avec mots vides français retirés, au plus 6
extraits bornés envoyés au modèle local dans un prompt qui exige une
réponse JSON `{answer, sources: [indices]}` fondée uniquement sur
les extraits. Seuls les indices d'extraits réellement fournis sont
acceptés : le modèle ne peut pas inventer une source, les liens et
onglets affichés viennent des catalogues réels. Réponse affichée en
texte brut, jamais en HTML. Session éphémère fermée après chaque
recherche, délai maximal 60 s, erreur = message clair + repli
mots-clés conservé à l'écran.

- **Aide / Support** (`HelpSupportPanel`) : le contenu vit dans
  `shared/saas/helpContent.ts`, source unique du panneau (cartes de
  démarrage, FAQ, contact) et du RAG. Recherche en tête du panneau :
  mots-clés toujours, bouton « Demander à l’IA locale » si prêt.
  Aucun extrait correspondant = « le contenu d’aide ne couvre pas
  cette question », modèle non appelé. Sources citées avec section
  et navigation vers l'onglet lié quand il existe.
- **Paramètres** (`DashboardSettingsSearch`, en tête du contenu du
  dashboard) : catalogue `shared/saas/settingsCatalog.ts` des
  onglets réels, filtré aux onglets visibles du compte (classe
  masquée hors Classe & Pro). Mots-clés toujours, IA si prête,
  boutons « Ouvrir « … » » qui naviguent vers l'onglet du réglage.
- **Documentation / blocs** (page `/docs`) : bouton « Rechercher
  avec l’IA locale » sous chaque champ de recherche existant quand
  prêt ; extraits du catalogue Markdown déjà chargé dans le
  navigateur ; sources = pages réelles du catalogue. Sinon,
  recherche par mots-clés existante inchangée.

## Contraintes et limites

- Chrome uniquement en pratique (Prompt API web depuis Chrome 148) ;
  les autres navigateurs voient l'état incompatible expliqué, et
  toutes les recherches par mots-clés continuent de fonctionner.
- Petit modèle local : réponses courtes, qualité inférieure à un
  modèle serveur, fenêtre de contexte bornée (d'où les extraits
  limités). La présélection par mots-clés peut manquer un synonyme
  éloigné : l'IA ne voit que les extraits présélectionnés.
- Le modèle peut disparaître (espace libre sous 10 Go, nettoyage
  Chrome) : les écrans revérifient `availability()` et retombent
  proprement sur les mots-clés avec un message.
- Préférence locale au navigateur, pas au compte (choix assumé,
  ADR-0040). Aucune donnée de recherche IA n'est envoyée au serveur ;
  seul le téléchargement du modèle, déclenché par Chrome au clic,
  utilise le réseau.
- Vérification réelle limitée : l'environnement de développement
  n'a pas de Chrome avec modèle Gemini Nano ; tous les états sont
  testés avec une API `LanguageModel` simulée (voir Validation).
  Le vrai téléchargement reste à valider par Nicolas dans son
  Chrome.

## Validation

Unitaires `UNIT-SAAS-IA-01..11` (états sans téléchargement,
compatibilité/bouton/toggle, contraintes, progression, préférence
locale, présélection, parsing anti-source-inventée, RAG aide,
catalogue paramètres, indicateurs rouge/vert/gris par critère,
collecte locale des signaux), composants `COMP-SAAS-IA-01..14` (sans
API, incompatible, téléchargeable + progression + prêt, toggle
persisté, échec de téléchargement, recherche documentation branchée
et repli, RAG aide + source citée, hors contenu honnête + repli,
paramètres IA + navigation, paramètres mots-clés, barres
rouge/verte/grise sur signaux simulés, libellé téléchargeable exact
au chargement, aucune progression signalée pendant 30 s simulées
avec message espace libre et réessai fonctionnel, réarmement du délai
à chaque progression réelle), e2e `E2E-SAAS-35..37` et `E2E-SAAS-44`
(sans progression, horloge Playwright) (API
simulée : téléchargement, toggle, documentation ; incompatible +
barres rouge/verte vérifiées en couleurs calculées + repli ; RAG
aide + paramètres + navigation). Captures des états principaux des
Préférences, dont incompatible avec barres rouges/vertes, vérifiées
visuellement. Suites complètes et CI de la PR #112.

## Références

[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md) ·
[SPEC-75](75-dashboard-client.md) ·
`shared/saas/localAiSearch.ts` · `shared/saas/helpContent.ts` ·
`shared/saas/settingsCatalog.ts` · `app/services/localAiSearch.ts` ·
`app/composables/useLocalAiReady.ts` ·
`app/components/saas/LocalAiSearchPreference.vue` ·
`app/components/saas/DashboardSettingsSearch.vue` ·
`app/components/saas/HelpSupportPanel.vue` · `app/pages/docs/[[...slug]].vue` ·
https://developer.chrome.com/docs/ai/prompt-api ·
https://developer.chrome.com/docs/ai/get-started
