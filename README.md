---
id: GUIDE-ACCUEIL
titre: "ArduinoBlock Studio — application Vue 3"
type: guide
statut: implémenté
mise_a_jour: 2026-10-14
---

# ArduinoBlock Studio — application Vue 3

## Contexte

ArduinoBlock Studio est un éditeur visuel pédagogique de programmes Arduino. Cette base est une application Vue ; le dépôt ne contient pas de version HTML autonome dans un répertoire `legacy/`.

## Objectifs

Démarrer, contribuer et retrouver toutes les informations techniques, les décisions et les spécifications fonctionnelles.

## Description

### Stack et démarrage

- Vite 6, Vue 3 (`<script setup lang="ts">`), TypeScript strict, Pinia 3 (setup stores).
- CSS Modules locaux aux SFC (`<style module>`) et CSS Modules partagés (`*.module.css`) ; pas de Tailwind ni de PostCSS déclarés comme dépendances.
- Vitest 3, jsdom, @vue/test-utils, couverture V8.

```bash
npm install
npm run dev
```

### Vérification et production

```bash
npm run typecheck
npm run test:unit        # tests de logique métier
npm run test:components  # tests Vue et CSS Modules
npm test                 # unitaires + composants
npm run test:coverage  # rapport V8 : terminal, HTML, LCOV, JSON
npm run build
npm run preview
```

### Trois suites de tests

| Catégorie | Répertoire | Commande |
|---|---|---|
| Tests unitaires | [tests/unit/](tests/unit/) | `npm run test:unit` |
| Tests de composants | [tests/components/](tests/components/) | `npm run test:components` |
| Tests E2E (Playwright) | [tests/e2e/](tests/e2e/) | `npm run test:e2e` |

`npm test` exécute les **deux** suites Vitest ; `npm run test:coverage` collecte leur couverture V8 sans inclure Playwright. Les suites peuvent aussi être surveillées avec `npm run test:unit:watch` et `npm run test:components:watch`, ou mesurer leur couverture séparément via `npm run test:unit:coverage` et `npm run test:components:coverage`.

Pour un E2E par profil : `npm run test:e2e:desktop`, `npm run test:e2e:tablet` et `npm run test:e2e:mobile`. Playwright nécessite Chromium (`npx playwright install chromium`) et la distribution Vite (`npm run build`). `npm run test:requirements:check` vérifie les **291 exigences** reliées aux suites.

### Compatibilité stricte des types C++

Variables, constantes, paramètres et types de retour des fonctions acceptent les onze types Arduino. Pour les valeurs déclarées `T`, seuls les symboles, paramètres et appels dont le type correspond **exactement à `T`** sont proposés et acceptés. Les mutations Pinia et drops incompatibles sont refusés, y compris dans les expressions imbriquées. Le générateur conserve les types choisis dans le C++. Voir [SPEC-46](docs/specifications/46-validation-stricte-types-valeurs.md).

### Programmation directe de l'Arduino Uno par USB

Depuis la modale **Compiler**, le bouton **Connecter un Arduino** demande l'autorisation Web Serial puis **Téléverser sur l’Arduino** transfère le firmware compilé par USB, sans téléchargement local obligatoire. Le programme est écrit via Optiboot/STK500v1 à 115200 bauds puis relu et vérifié page par page. L'en-tête indique la présence d'une carte autorisée et déjà branchée. Le transfert doit être lancé explicitement ; une connexion seule ne programme jamais la carte. Un firmware périmé ou incohérent et une carte qui ne répond pas comme ATmega328P sont refusés.

**Compatibilité :** Arduino Uno R3 / ATmega328P, bootloader Optiboot 115200, Chrome ou Edge sur ordinateur, HTTPS ou localhost. Les clones avec adaptateur USB-série peuvent être sélectionnés, mais leur compatibilité doit être confirmée par le bootloader. Les ports USB inconnus ne sont pas inspectables avant permission du navigateur. Il faut libérer le port (Arduino IDE fermé) avant le transfert. Les tests automatisés émulent l'USB et **ne remplacent pas un test matériel**. Voir [SPEC-49](docs/specifications/49-televersement-usb-arduino-uno.md) et [ADR-0020](docs/adr/0020-webserial-optiboot-uno.md).

### Compilation du firmware Arduino Uno dans le navigateur

Le bouton **Compiler**, à côté de **Simuler**, utilise une dépendance npm locale `cpp-compiler` (le `dist` fourni par l'utilisateur, rangé dans `vendor/cpp-compiler/`). Après génération du sketch C++, il compile réellement pour **Arduino Uno R3** au moyen du compilateur AVR WebAssembly `@horang-corp/avr-gcc-wasm@0.2.0`. Une modale affiche le statut, les messages et les éventuelles erreurs ; si la compilation réussit, les versions `.hex` et `.bin` sont proposées en téléchargement manuel dans la modale, sans téléchargement automatique.

Les assets du compilateur (environ 55 Mo) sont copiés depuis `node_modules` vers `public/arduino-toolchain/` par `npm run prepare:compiler`, exécuté automatiquement avant `npm run dev` et `npm run build`. Leur poids n'est pas inclus dans Git. Le build les embarque dans `dist/` pour GitHub Pages. Cette implémentation ne prend pas en charge toutes les cartes ou bibliothèques : seul **`arduino:avr:uno`** est prévu. Le `.hex` doit être téléversé avec un outil compatible avec le bootloader AVR ; le téléchargement ne programme pas la carte USB.

Les erreurs du compilateur sont maintenant transmises par un **Worker de diagnostic** : étapes d'exécution, stderr GCC, erreurs de téléchargement de ressources et pile JavaScript lorsqu'elle est disponible. Les erreurs C++ comprenant une ligne de `HorangFirmware.cpp` montrent aussi le contexte dans le sketch généré ; un problème de chargement du Worker n'est plus présenté comme une erreur C++.

**Attention à la distribution du moteur :** les composants GCC/binutils et certaines ressources relèvent de licences GPL/tiers. Vérifier les obligations de mise à disposition des sources correspondantes avant mise en production. Voir [SPEC-48](docs/specifications/48-compilation-arduino-wasm.md) et [ADR-0019](docs/adr/0019-compilateur-avr-wasm-local.md).

### Préparation de GitHub Pages

Sur chaque push vers `main`, le workflow [Tests et couverture V8](.github/workflows/coverage.yml) vérifie les instructions des agents, les types, les tests avec couverture V8 et le build Vite. **Uniquement si tout réussit**, il transfère le contenu de `dist/` à la racine de la branche dédiée `gh-pages` (sans publier le code source). Les pull requests effectuent les validations mais ne poussent jamais la branche.

Vite utilise `base: '/arduino-block-studio/'`, adapté à l'adresse prévue `https://nicolachoquet06250.github.io/arduino-block-studio/`. Pour activer effectivement GitHub Pages, sélectionner **Settings → Pages → Build and deployment → Deploy from a branch → gh-pages → /(root)**. La création de la branche ne constitue pas, à elle seule, l'activation du service Pages. **Attention :** les pushes effectués avec `GITHUB_TOKEN` ne déclenchent pas les builds Pages. Pour automatiser ultérieurement le déploiement, prévoir un workflow GitHub Pages avec `actions/deploy-pages` (ou un jeton adapté aux événements `push`) plutôt que de supposer que la sélection de branche suffira. Le job de publication nécessite le droit `contents: write` du `GITHUB_TOKEN` et peut être limité par les permissions ou règles du dépôt.

Voir la [procédure technique](docs/technique/exploitation.md) et [ADR-0011](docs/adr/0011-branche-build-github-pages.md).

### Éditeurs de valeurs typés

Les valeurs `bool` apparaissent sous forme de switch (checkbox), les nombres entiers avec pas unitaire, les types `float`/`double` en décimal et les valeurs `char` en saisie d'un caractère ASCII. Les blocs Si/Sinon Si adaptent automatiquement la saisie de l'opérande libre au type de la référence comparée (variable, constante, paramètre ou retour de fonction). Les styles et la structure visuelle existants sont conservés ; voir [SPEC-47](docs/specifications/47-editeurs-valeurs-types.md).

### Qualité et seuils V8

Les tests Vitest intègrent les cas unitaires de composables (déplacement tactile, corbeille, notifications, export et simulation). La CI exige au minimum **80 % d'instructions, branches, fonctions et lignes couvertes**. Les scénarios Playwright exécutés séparément protègent les parcours desktop, mobile et tablette. La validation de traçabilité contrôle les exigences documentées.

### Couverture des tests

`npm run test:coverage` génère des rapports V8 sous `coverage/` (notamment `index.html`, `lcov.info`, `coverage-summary.json`). Le répertoire est ignoré dans Git. `npm run test:coverage:watch` permet de recalculer la couverture en développement. Le périmètre inclut les fichiers TypeScript et Vue SFC de `src/`, y compris ceux sans tests ; aucun seuil chiffré n'est fixé avant une première mesure vérifiée. Voir la [stratégie de validation](docs/technique/tests-et-validation.md).

### Fonctions principales

Les nouveaux blocs de lecture analogique/numérique, boucles For et While, comparaison, opérations logiques, conversion Map, chronomètre millis, lecture série et buzzer complètent les blocs initiaux et acceptent les compositions typées. Voir [SPEC-50](docs/specifications/50-blocs-avances-arduino.md).


Palette et catégories, hiérarchie Setup/Loop, déplacement et édition des blocs, matrice LED 8×8 personnalisable, exemples, génération/export `.ino`, simulateur pédagogique, moniteur série et notifications.

### Développement piloté par agents IA

### Édition mobile / tablette et tests E2E

Sur les écrans jusqu'à 1024 px, les panneaux Blocs et Simulateur/Code deviennent des tiroirs repliables ; les gestes tactiles (Pointer Events) permettent de créer, déplacer et imbriquer les blocs sans changer les styles desktop. Les interactions souris HTML5 restent disponibles. Sur mobile et tablette, le glisser-déposer ne s'active qu'après **1 seconde d'appui sans mouvement** ; le défilement immédiat reste naturel. Lors du déplacement d'un bloc existant, une **zone de suppression temporaire** apparaît près de la corbeille : seul un relâchement dedans supprime le bloc.

```bash
npm install
npx playwright install chromium
npm run build
npm run test:e2e
npm run test:requirements:check
```

Le pipeline GitHub Actions exécute Playwright sur **desktop, tablette et mobile** et ne publie `dist/` sur `gh-pages` que si la vérification Vitest/coverage, le build et les E2E passent. Le [registre des exigences de tests](docs/exigences-tests/README.md) lie individuellement chaque cas aux tests Vitest ou Playwright ; consulter les [spécifications responsive](docs/specifications/22-sidebar-gauche-responsive.md).


Les assistants compatibles lisent [`AGENTS.md`](AGENTS.md), qui centralise les invariants applicatifs, le workflow et les responsabilités. Les adaptateurs natifs (Claude Code, Gemini CLI, Copilot, Cursor, Windsurf, Cline, Roo, Continue, Kiro, Junie, Aider) et agents spécialisés sont détaillés dans le [guide d’agentification](docs/agents/README.md) et le [routage](docs/agents/ROUTING.md).

```bash
npm run agents:check  # valide la structure des instructions multi-orchestrateurs
```

### Documentation

- [Sommaire](docs/README.md)
- [Template commun](docs/TEMPLATE.md)
- [Documentation technique](docs/technique/architecture.md)
- [Décisions architecturales](docs/adr/0001-application-vue-vite-typescript.md)
- [Spécifications](docs/specifications/01-demarrage-application.md)
- [Captures et références visuelles](docs/README.md#references-visuelles)

## Contraintes et limites

- Pas d’API serveur, d’authentification, de projet sauvegardé, de persistance ou de connexion matérielle Arduino dans le code fourni.
- Le simulateur interprète les blocs supportés ; il n’émule ni le microcontrôleur ni l’exécution C++.
- Un sketch matriciel généré nécessite la bibliothèque `LedControl` dans l’environnement Arduino ; les sketches servo utilisent `Servo.h`.
- Les captures historiques du HTML source sont des références visuelles, pas une version legacy exécutable.

## Validation

Les scripts existent dans `package.json`. L’état des exécutions antérieures est **non certifié** : aucun résultat de CI ou de `npm test` exécuté n’est attesté dans cette livraison. Exécuter les commandes ci-dessus sur un environnement où npm est accessible.

## Références

[package.json](package.json) · [Entrée Vue](src/main.ts) · [Vue racine](src/App.vue) · [Tests](tests/)
