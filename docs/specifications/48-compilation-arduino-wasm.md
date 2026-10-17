---
id: "SPEC-48"
titre: "SPEC-48 — Compilation Arduino Uno WebAssembly"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# SPEC-48 — Compilation Arduino Uno WebAssembly

## Contexte

ArduinoBlock Studio pouvait générer et exporter le C++ mais ne compilait aucun firmware sur le navigateur. Le package fourni `arduino-wasm-compiler.zip` contient une façade TypeScript compilée dans `dist/` ; il requiert `@horang-corp/avr-gcc-wasm@0.2.0` et ses ressources WASM/Arduino à charger par HTTP.

## Objectifs

Ajouter un bouton **Compiler** à côté de **Simuler** sans refondre l'en-tête ; compiler réellement le sketch C++ depuis le navigateur, proposer les firmwares Intel HEX et BIN au téléchargement manuel après compilation réussie, et présenter les logs ou erreurs dans une modale.

## Description

### Installation

- `vendor/cpp-compiler/` contient le `dist` fourni ainsi que son package npm local, renommé `cpp-compiler`.
- `package.json` résout `cpp-compiler` avec `file:vendor/cpp-compiler`. Son backend externe est fixé à `@horang-corp/avr-gcc-wasm@0.2.0`.
- `npm run prepare:compiler` copie les ressources `tools/` et `assets/` depuis le package npm installé dans `public/arduino-toolchain/`, exclu de Git.
- `npm run dev` et `npm run build` déclenchent cette préparation ; le build Vite inclut ensuite `dist/arduino-toolchain/` (y compris son `manifest.json` et les modules `.wasm`).
- `src/services/firmwareCompiler.ts` charge dynamiquement `cpp-compiler`, construit une URL absolue à partir de `import.meta.env.BASE_URL` et compile uniquement `arduino:avr:uno`.

### Interface

- `src/components/AppHeader.vue` contient le bouton `#btn-compile` immédiatement après `#btn-run`; il est désactivé durant la compilation.
- `src/stores/compiler.ts` capture le code généré, l'état, les messages et le résultat, en évitant toute exécution concurrente.
- `src/components/CompilationModal.vue` montre les étapes, le résultat, les erreurs du backend et les boutons de téléchargement lorsque le firmware est valide.
- Après une erreur réseau réessayable (HTTP 429, HTTP 5xx, erreur fetch), la modale présente un bouton principal **↻ Réessayer**, qui relance explicitement la compilation du code courant. Il disparaît pendant la compilation et après succès. Les erreurs GCC et les ressources manquantes (HTTP 404) ne déclenchent pas ce bouton.
- Une compilation réussie ne déclenche aucun téléchargement. Le dialogue propose les boutons de téléchargement manuel `arduino-uno-firmware.hex` et `arduino-uno-firmware.bin`.
- Le téléchargement est une action explicite et indépendante du succès de la compilation ; une erreur de téléchargement n'invalide pas le firmware compilé.

### Diagnostics détaillés du Worker

Le backend tiers `@horang-corp/avr-gcc-wasm@0.2.0` pouvait remplacer une exception du Worker par le seul libellé `Firmware worker failed` lorsque le navigateur transmettait un événement sans `message`. Le package local `cpp-compiler` utilise maintenant son propre Worker (`vendor/cpp-compiler/dist/worker.js`) qui charge dynamiquement la chaîne `buildFirmware()` dans un bloc `try/catch` et émet des messages structurés `progress`, `success` et `error`.

Le client restitue l'étape réellement connue (`module-import`, `avr-toolchain`, `worker-start`), le message d'exception et la pile Worker lorsqu'ils existent. Les réponses `stderr` du compilateur sont relayées. Pour une erreur GCC mentionnant `/build/HorangFirmware.cpp:ligne[:colonne]`, les diagnostics affichent les lignes correspondantes du sketch C++ généré. Les erreurs de chargement des ressources incluent l'URL lorsqu'elle peut être construite à partir du message de fetch. Le client traite séparément les erreurs JavaScript `error`, `messageerror`, création de Worker, transmission de message et dépassement de temps.

**Limitation fondamentale :** lorsqu'un `ErrorEvent` est masqué par le navigateur, sa cause exacte demeure inconnue. La modale le précise et indique d'examiner le réseau/la console au lieu d'imputer artificiellement l'échec au code C++.

### Validation du firmware

La façade parse et vérifie les enregistrements Intel HEX ; l'application refuse un résultat vide ou hors budget de flash. Elle ne construit pas d'artefact de remplacement lorsque le backend échoue. Le code est généré par `generateArduinoCode(workspace.blocks)`, sans serveur ni stockage du sketch.

### Tests

- `tests/unit/compilerWorkerDiagnostics.test.ts` et `tests/unit/compilerDiagnostics.test.ts` : diagnostic complet, erreurs Worker et extrait de source C++.
- `tests/e2e/compiler.spec.ts` : capture de l'erreur réseau et panne du chargement du Worker dans Chromium.

- `tests/unit/firmwareCompiler.test.ts` : API, URL des ressources, validité et formats.
- `tests/unit/compilerStore.test.ts` : états, logs, erreurs, doublons et téléchargements.
- `tests/components/compiler.test.ts` : ordre du bouton, modale, progression et erreurs.
- `tests/e2e/compiler.spec.ts` : véritable compilation et téléchargement manuel du firmware HEX dans Chromium, cas de ressources manquantes et bouton responsive.

## Contraintes et limites

- **Cible exclusive : Arduino Uno R3 (ATmega328P).** Ni Mega, Nano, ESP32 ni compilation universelle ne sont annoncés compatibles.
- La façade du ZIP ne fournit pas de flux de logs détaillés de succès : la modale affiche les étapes et métriques connues ; les erreurs du backend contiennent éventuellement son stderr. Aucun message de sortie du compilateur n'est inventé.
- Le moteur tiers utilise des objets Arduino précompilés et des bibliothèques limitées. Les sketches nécessitant une bibliothèque absente (p. ex. LedControl) peuvent échouer, et l'erreur est montrée.
- Le firmware `.hex` reste exportable comme solution de repli ; le téléversement direct sur Uno R3 est disponible via [SPEC-49](49-televersement-usb-arduino-uno.md). Le firmware `.hex` est prévu pour un outil de flash AVR compatible. Le `.bin` représente une image mémoire contiguë et **n'est pas un protocole de téléversement USB**.
- Le backend embarque des composants GCC/binutils sous GPL et des objets tiers. Examiner les [notices du fournisseur](https://github.com/horang-corp/avr-gcc-wasm/blob/main/THIRD_PARTY_NOTICES.md) et les obligations de mise à disposition des sources correspondantes avant distribution publique/commerciale.
- Le poids des fichiers externes est de l'ordre de 55 Mo ; le premier chargement navigateur peut être plus long.

## Validation

Exécuter `npm install`, `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:requirements:check`, `npm run test:coverage`, `npm run build`, `npm run test:e2e`. La CI vérifie la présence des ressources `dist/arduino-toolchain/` avant publication.

## Références

[Package local](../../vendor/cpp-compiler/package.json) · [Service](../../src/services/firmwareCompiler.ts) · [Store](../../src/stores/compiler.ts) · [Modal](../../src/components/CompilationModal.vue) · [Upstream](https://github.com/horang-corp/avr-gcc-wasm) · [Exigences](../exigences-tests/README.md)
