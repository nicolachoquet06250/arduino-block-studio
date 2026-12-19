---
id: SPEC-67
titre: "SPEC-67 — Import d'un firmware `.hex` vers les blocs"
type: specification
statut: en cours
mise_a_jour: 2026-12-18
---

# SPEC-67 — Import d'un firmware `.hex` vers les blocs

## Contexte

La compilation WebAssembly ([SPEC-48](48-compilation-arduino-wasm.md)) produit un firmware Intel HEX pour Arduino Uno, téléchargeable depuis la modale de compilation (`arduino-uno-firmware.hex`). Un fichier `.hex` est du code machine AVR : il ne contient plus ni noms de variables, ni structure de blocs, ni commentaires. Reconstruire des blocs à partir du seul binaire exigerait une décompilation, ce qui est hors de portée d'une application 100 % front-end et statique.

Cette spécification définit donc l'import `.hex` en deux phases : une phase 1, implémentée, fondée sur l'embarquement explicite du modèle de blocs dans le firmware au moment de la compilation ; et une phase 2, la décompilation d'un `.hex` externe, documentée comme hors périmètre, avec un message explicite dans l'interface quand aucune métadonnée embarquée n'est trouvée.

Le flux d'entrée est contraint par [ADR-0022](../adr/0022-import-creation-projet-uniquement.md) : l'import n'a lieu qu'à la création d'un nouveau projet, comme l'import `.ino` ([SPEC-66](66-import-ino.md)).

## Objectifs

- Permettre l'aller-retour exact d'un projet du Studio via son firmware `.hex` : compiler, récupérer le `.hex`, puis recréer un projet identique à partir de ce `.hex`.
- Embarquer le modèle de blocs dans le firmware de façon explicite et optionnelle, sans modifier les firmwares existants.
- Rejeter proprement tout `.hex` qui ne contient pas de métadonnées embarquées, avec un message explicite, sans tentative de décompilation silencieuse ou partielle.
- Documenter la décompilation d'un `.hex` externe comme hors périmètre de cette implémentation.
- N'offrir l'import que dans le flux de création de projet, jamais dans un projet déjà ouvert.

## Description

### Comportement

#### Point d'entrée unique : la création de projet

L'import est proposé uniquement dans la modale « Mes projets » (`app/components/ProjectsModal.vue`), dans la zone de création, à côté de « projet vide » et des exemples : le même bouton unique « Importer .ino/.hex » et le même champ fichier que l'import sketch ([SPEC-66](66-import-ino.md), demande Nicolas 2026-12-18). L'extension `.hex` du fichier choisi déclenche l'import firmware décrit ici ; `.ino` déclenche l'import sketch ; toute autre extension est refusée avec une erreur claire. Un seul fichier, 2 Mo maximum comme l'import JSON de [SPEC-56](56-gestion-projets.md) ; réservé aux plans Maker et Classe & Pro (désactivé et gardé en démo et en Découverte).

Le déroulement est le suivant :

1. Lecture du fichier en local (`File.text()`), sans envoi réseau.
2. Analyse Intel HEX et recherche des métadonnées embarquées (voir « Lecture du `.hex` »).
3. Si des métadonnées valides sont trouvées : écran de prévisualisation (nom du projet d'origine, nombre de blocs, bibliothèques utilisées, date de compilation si présente), puis confirmation (« Créer le projet ») : un projet neuf est créé via `app/stores/projects.ts` (nouvel identifiant, nom repris des métadonnées ou dérivé du nom de fichier), pré-rempli avec les blocs décodés, puis ouvert.
4. Si aucune métadonnée n'est trouvée : message explicite dans la modale (voir « `.hex` externe : hors périmètre »), aucun projet créé, aucune tentative de décompilation.

Il n'existe aucun bouton d'import dans l'éditeur, le panneau de code, l'en-tête, le simulateur ou la modale de compilation d'un projet déjà ouvert. Un projet existant n'est jamais modifié, fusionné ni écrasé par un import.

#### Phase 1 — Embarquement du modèle de blocs (opt-in)

Au moment de la compilation, le modèle de blocs du projet courant peut être embarqué dans le firmware, uniquement si l'utilisateur l'active explicitement :

- La modale de compilation (`app/components/CompilationModal.vue`) propose une case à cocher « Inclure le modèle de blocs dans le firmware (pour réimporter ce `.hex` plus tard) », **décochée par défaut**.
- Quand elle est cochée, le service de compilation (`app/services/firmwareCompiler.ts`, fonction `compileFirmware`) ajoute au sketch compilé une constante en section dédiée contenant le modèle sérialisé, avant de lancer la compilation. Quand elle est décochée, rien ne change : le sketch compilé et le firmware produit sont identiques à aujourd'hui.
- Le modèle embarqué réutilise la sérialisation de projet existante (`serializeProject` / `parseProjectFile` dans `app/stores/projects.ts`) : un seul schéma de projet, pas de second format à maintenir. Il contient l'arbre de blocs, la fonction active et les bibliothèques utilisées (`app/services/arduinoLibraries.ts`).

Format embarqué (forme de travail, à confirmer à l'implémentation selon les possibilités de la chaîne avr-gcc WASM) :

- Section dédiée nommée `.abs_model` (nom de travail), déclarée par une constante avec attribut de section, par exemple `const char ABS_MODEL[] __attribute__((used, section(".abs_model"))) = "...";` placée dans le sketch avant compilation, de sorte que l'éditeur de liens la conserve dans l'image flash.
- **Référence opaque obligatoire** (constat d'implémentation, vérifié en e2e le 2026-12-10) : `__attribute__((used))` seul ne protège **pas** la section contre `--gc-sections` dans la chaîne avr-gcc WASM — sans référence, le modèle est absent du `.hex` produit. L'embarquement injecte donc aussi une variable volatile `ab_modelSink` et, en première instruction de `setup()`, une référence opaque à l'adresse du modèle : `ab_modelSink = (char)((uintptr_t)ABS_MODEL & 0xFF);`. Cette écriture force le linker à conserver la section ; elle n'a aucun effet observable sur le programme (une écriture volatile d'un octet au démarrage).
- Contenu : marqueur magique `ABS1` (4 octets ASCII), numéro de version (1 octet, valeur `1`), longueur du JSON sur 4 octets little-endian, JSON UTF-8 compact du projet, puis CRC32 (IEEE, 4 octets) calculé sur les octets du JSON.
- Le JSON est le même que celui exporté en `.abs.json` par [SPEC-56](56-gestion-projets.md) ; sa validation à l'import est donc la même que celle de `importProject` (schéma, types, invariants de l'arbre).

Contraintes de l'embarquement :

- **Taille** : le modèle embarqué consomme de la flash (ATmega328P : 32 Ko). La vérification existante `verifyFirmware` (`app/services/firmwareCompiler.ts`, budget `fitsTarget` / `flashLimitBytes`) s'applique avec le modèle inclus : si le firmware avec modèle dépasse le budget, la compilation est refusée avec un message explicite (« modèle de blocs trop volumineux pour être embarqué »), sans troncature du modèle et sans compilation partielle.
- **Aucun effet sur l'exécution** : la section ne contient que des données ; elle n'est jamais exécutée et ne modifie ni `setup()`, ni `loop()`, ni les broches, ni la temporisation du programme — à l'exception d'une écriture volatile d'un octet en première instruction de `setup()` (la référence opaque qui conserve la section, voir ci-dessus), sans effet observable.
- **Aucun effet quand l'option est désactivée** : le sketch compilé, le firmware et sa taille sont identiques à une compilation sans l'option.
- **Aucune donnée personnelle** : le modèle embarqué ne contient que le projet (blocs, noms de symboles) ; il ne contient ni identifiant de navigateur, ni horodatage personnel au-delà d'une éventuelle date de compilation.

#### Lecture du `.hex`

Le service à créer `app/services/hexImport.ts` expose des fonctions pures (noms de travail ; l'agent d'implémentation confirme les noms dans le code) :

1. **Analyse Intel HEX** : lecture des enregistrements `:LLAAAATT[DD...]CC` avec vérification de la somme de contrôle de chaque ligne. Types supportés : `00` (données), `01` (fin de fichier), `04` (adresse linéaire étendue). Tout autre type d'enregistrement, toute somme de contrôle invalide, toute ligne mal formée ou tout fichier vide entraîne un rejet explicite avec motif, sans projet créé.
2. **Reconstruction de l'image flash** : les données sont replacées à leurs adresses dans une image de 32 Ko initialisée à `0xFF`. Les octets hors de la plage flash de l'ATmega328P sont rejetés avec motif.
3. **Recherche du marqueur** : balayage de l'image à la recherche du magique `ABS1`. Si plusieurs occurrences sont trouvées, la première valide (version, longueur cohérente, CRC32 correct) est retenue ; les autres sont ignorées.
4. **Décodage et validation** : extraction du JSON, vérification du CRC32, puis validation par le même code que l'import JSON de projet (`parseProjectFile`). Un CRC invalide, une longueur incohérente, un JSON invalide ou un projet invalide entraînent un rejet explicite avec motif (« métadonnées corrompues »), sans projet créé.
5. **Reconstruction** : les blocs décodés sont utilisés tels quels (ce sont les blocs d'origine, pas une reconstruction approximative) ; les identifiants de blocs sont conservés ; un nouvel identifiant de projet est attribué par le store.

L'aller-retour est exact par construction : les blocs décodés sont les blocs compilés. La vérification consiste à comparer l'arbre décodé à l'arbre d'origine, bloc par bloc (identifiants, clés, champs, ordre des enfants), et à régénérer le code avec `generateArduinoCode(blocks)` pour confirmer l'identité du sketch.

#### Phase 2 — `.hex` externe via décompilation : hors périmètre

Un fichier `.hex` qui ne provient pas du Studio (compilé dans l'IDE Arduino, téléchargé ailleurs, ou compilé par le Studio sans l'option d'embarquement) ne contient pas de modèle de blocs. Sa conversion en blocs exigerait de désassembler le code machine AVR puis de reconnaître des motifs de haut niveau (décompilation), typiquement avec un outil comme Ghidra :

- Il n'existe pas de version WASM distribuable de Ghidra utilisable dans le navigateur ; l'intégrer contredirait le déploiement statique sur GitHub Pages et la contrainte 100 % front-end ([ADR-0019](../adr/0019-compilateur-avr-wasm-local.md) pour le précédent WASM accepté, qui reste un cas limite justifié par l'absence d'alternative).
- Une décompilation côté serveur exigerait un backend, exclu par l'architecture du projet.
- Même avec un désassembleur, la reconstruction serait approximative (noms perdus, structures inférées, bibliothèques non identifiables) et contredirait l'exigence de non-perte silencieuse de [SPEC-66](66-import-ino.md).

La phase 2 n'est donc **pas implémentée**. Quand un `.hex` sans métadonnées embarquées est sélectionné, la modale affiche explicitement, par exemple : « Ce fichier `.hex` ne contient pas de modèle de blocs ArduinoBlock Studio. Seuls les firmwares compilés par le Studio avec l'option “Inclure le modèle de blocs” peuvent être réimportés. Pour récupérer un projet, recompilez-le depuis le Studio avec cette option activée, ou importez le sketch `.ino` d'origine. » Aucune décompilation, même partielle, n'est tentée.

### Données et règles métier

- Formats acceptés : un seul fichier `.hex` (extension `.hex`, texte Intel HEX), 2 Mo maximum. Le format `.bin` (image mémoire contiguë, voir [SPEC-48](48-compilation-arduino-wasm.md)) n'est pas accepté en import dans cette version : il ne porte pas d'enregistrement structuré et son analyse n'est pas spécifiée.
- Le nom du projet créé est repris des métadonnées embarquées quand il existe, sinon dérivé du nom du fichier sans extension (mêmes règles de troncature à 80 caractères que `createProject`).
- Les métadonnées embarquées sont versionnées (version `1`) : une version future inconnue est rejetée avec motif, jamais interprétée comme la version 1.
- L'option d'embarquement est un choix par compilation, pas un réglage persistant : elle est décochée à chaque ouverture de la modale de compilation. (Point ouvert pour l'agent d'implémentation : confirmer que le store du compilateur `app/stores/compiler.ts` ne persiste pas ce choix.)
- L'import `.hex` ne modifie jamais le fichier source et ne déclenche ni téléversement ni simulation.

### Erreurs et cas limites

- Fichier `.hex` vide, non-HEX, somme de contrôle invalide, enregistrement de type non supporté, adresse hors flash : rejet explicite avec motif, aucun projet créé.
- Marqueur `ABS1` présent mais CRC32 invalide, longueur incohérente ou JSON invalide : rejet explicite (« métadonnées corrompues »), aucun projet créé.
- Marqueur `ABS1` présent avec une version inconnue : rejet explicite, aucun projet créé.
- `.hex` valide mais sans marqueur (cas standard d'un `.hex` externe ou compilé sans l'option) : message explicite de la phase 2 hors périmètre, aucun projet créé.
- Projet décodé invalide selon `parseProjectFile` (arbre incohérent, type inconnu) : rejet explicite, aucun projet créé.
- Firmware avec modèle dépassant le budget flash : compilation refusée avec message explicite, aucun firmware produit.
- Section `.abs_model` non conservée par l'éditeur de liens (risque identifié à l'implémentation, **confirmé puis résolu** le 2026-12-10) : sans référence au modèle, la chaîne avr-gcc WASM collecte la section (`--gc-sections` ignore `__attribute__((used))`) et le `.hex` ne contient pas le marqueur. La référence opaque `ab_modelSink` (voir ci-dessus) résout le cas ; le test aller-retour e2e (SPEC67-E01) décode l'image flash et vérifie la présence du marqueur, donc une régression serait détectée, jamais silencieuse.

## Contraintes et limites

- **Import uniquement à la création d'un projet** ([ADR-0022](../adr/0022-import-creation-projet-uniquement.md)). Aucune action d'import n'existe dans un projet déjà ouvert ou contenant des blocs : pas de bouton dans l'éditeur, le panneau de code, l'en-tête, le simulateur ou la modale de compilation. La modale de nouveau projet est le seul point d'entrée.
- **Embarquement explicite et opt-in** : l'option est décochée par défaut et ne modifie pas les firmwares existants. Un firmware compilé sans l'option est bit pour bit identique à celui compilé avant cette fonctionnalité (à code source égal).
- **Cible exclusive : Arduino Uno R3 (ATmega328P)**, comme la compilation ([SPEC-48](48-compilation-arduino-wasm.md)). Aucune autre carte n'est visée.
- La phase 2 (décompilation d'un `.hex` externe, Ghidra ou équivalent) est **hors périmètre** de cette implémentation : pas de version WASM de Ghidra, pas de serveur, pas de décompilation partielle.
- L'import est 100 % front-end, sans serveur : le fichier est lu localement et n'est jamais téléversé.
- La limite de 50 projets locaux et de 2 Mo par fichier importé ([SPEC-56](56-gestion-projets.md)) s'applique aussi à l'import `.hex`.
- Le modèle embarqué augmente la taille du firmware ; un projet volumineux peut dépasser le budget flash avec l'option activée alors qu'il compilait sans elle.

## Validation

- Tests unitaires à créer dans `tests/unit/hexImport.test.ts` (voir `docs/exigences-tests/spec67-u01.md` à `spec67-u06.md`) : aller-retour exact du modèle embarqué via Intel HEX, rejet explicite d'un firmware sans métadonnées, rejet des enregistrements Intel HEX mal formés, embarquement opt-in désactivé par défaut, refus en cas de dépassement du budget flash, marqueur falsifié non confondu avec un modèle.
- Test de composant à créer dans `tests/components/projectsImport.test.ts` (voir `docs/exigences-tests/spec67-c01.md`) : la modale de compilation propose l'option d'embarquement, décochée par défaut.
- Test E2E à créer dans `tests/e2e/import.spec.ts` (voir `docs/exigences-tests/spec67-e01.md`) : compilation avec embarquement puis import du `.hex` produit et recréation du projet.
- Validation par aller-retour : compiler un projet (par exemple Blink) avec l'option activée, importer le `.hex` produit, comparer l'arbre décodé à l'arbre d'origine bloc par bloc et régénérer le code avec `generateArduinoCode(blocks)` pour confirmer l'identité du sketch.
- Les tests ci-dessus n'existent pas encore au moment de la rédaction de cette spécification : aucun succès de test n'est affirmé ici. Exécuter `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:requirements:check`, `npm run build` et `npm run test:e2e` après implémentation.

## Références

[Compilation WASM](../../app/services/firmwareCompiler.ts) · [Store compilateur](../../app/stores/compiler.ts) · [Modale de compilation](../../app/components/CompilationModal.vue) · [Store projets](../../app/stores/projects.ts) · [Modale projets](../../app/components/ProjectsModal.vue) · [Bibliothèques](../../app/services/arduinoLibraries.ts) · [Générateur](../../app/services/arduinoCode.ts) · [SPEC-48](48-compilation-arduino-wasm.md) · [SPEC-56](56-gestion-projets.md) · [SPEC-66](66-import-ino.md) · [ADR-0019](../adr/0019-compilateur-avr-wasm-local.md) · [ADR-0022](../adr/0022-import-creation-projet-uniquement.md) · [Exigences](../exigences-tests/README.md)
