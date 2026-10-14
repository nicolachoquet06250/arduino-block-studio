# ArduinoBlock Studio — Vite + Vue 3 + TypeScript

Migration de `ICARE-ide_arduino_blocs_visuels.html` vers une application Vue réelle.

## Stack

- **Vite** + **Vue 3** (`<script setup lang="ts">`, Composition API), **TypeScript** strict
- **Pinia** (setup stores / Composition API)
- **Vitest** + **jsdom** + **@vue/test-utils** pour tests de logique et d'interface
- **CSS Modules** (`<style module>` dans chaque SFC, `*.module.css` pour les couleurs partagées), **Font Awesome** installé via npm

## Démarrage

```bash
npm install
npm run dev
```

## Vérifications

```bash
npm run typecheck
npm test
npm run test:coverage
npm run build
npm run preview
```

## Organisation

```text
src/
  components/     # Header, palette, espace de travail récursif, champs, matrice, simulateur, code, modales
  composables/    # useBlockDnD, useSimulationClock, useCodeExport, useToast
  stores/         # workspace, simulator, ui — tous en setup syntax
  services/       # arduinoCode : génération du sketch .ino (sans DOM)
  data/           # blocs, exemples, motifs de matrice
  types/          # types TS des blocs et payloads DnD
  App.vue
  main.ts
  styles/         # global.css (reset/tokens) + blockColors.module.css (palette métier)
tests/              # stores, générateur, simulateur, composants Vue
```

## Fonctionnalités

- Palette filtrable, clic pour ajouter et glisser-déposer pour insérer/imbriquer/réordonner
- Blocs Setup/Loop, sorties numériques/PWM, délais, série, servo, matrice pré-définie et personnalisable (64 LEDs)
- Exemples Blink, potentiomètre, matrice, servo, moniteur série
- Simulation réactive des LEDs, du potentiomètre, du servo, de la matrice et du moniteur série
- Génération de code `.ino` téléchargeable ou copiable
- Ajout d'instructions dans un conteneur via dialogue, compteur récursif et notifications

### Génération Arduino

Les déclarations globales `Servo.h` et `LedControl.h` sont désormais générées lorsque nécessaires. L'installation de la bibliothèque **LedControl** dans l'IDE Arduino est requise pour les projets contenant un MAX7219. Le simulateur est volontairement une **simulation de blocs pédagogique**, et non un émulateur matériel Arduino complet. Les broches virtuelles correspondent à celles de la page initiale.

Les changements se font via les stores (pas de manipulation `innerHTML`, pas de fonctions globales et pas d'`onclick` HTML). Les timers sont nettoyés à la destruction des composants.

## Validation dans l’environnement de génération

La résolution DNS vers le registre npm était indisponible au moment de la création :
`npm install`, `npm run build` et `npm test` **n’ont donc pas pu être exécutés**.
Les scripts TypeScript ont passé un contrôle syntaxique par le compilateur TS global,
et les parcours métiers (exemples, mouvements de blocs, simulation et génération C++)
ont passé des vérifications d’exécution isolées, sans dépendances npm.
Relancer les commandes ci-dessus après avoir installé les dépendances pour la validation complète.


## Fidélité des couleurs des blocs

Les familles de blocs sont référencées par clés sémantiques dans `src/data/blocks.ts` et stylées dans `src/styles/blockColors.module.css` :
ambre (Setup), orange (Loop), turquoise (broches), rouge (Pause), gris ardoise (Série),
violet (Servomoteur), rose (Matrice 8×8). Les classes `bg-slate-900` présentes à côté des
classes de catégorie sur les cartes empêchaient certaines couleurs de s'afficher.
Les composants `BlockPalette.vue` et `WorkspaceBlock.vue` n'imposent désormais plus
ce fond générique et conservent les bordures sombres. Un test protège chaque famille.

## Architecture CSS (sans Tailwind/PostCSS)

- Chaque composant `.vue` déclare son CSS dans un bloc **`<style module>`** : classes injectées via `$style`.
- Les fonds et bordures de catégories proviennent de `styles/blockColors.module.css`, importé dans la palette et les cartes du workspace.
- `styles/global.css` contient exclusivement le reset, les variables de design et les propriétés partagées.
- Les états interactifs utilisent des classes CSS Modules, pas des utilitaires.
- Les deux fichiers de configuration historiques et les dépendances de l’ancienne chaîne de styles sont supprimés. La compilation CSS Modules utilise le support natif de Vite.

### Vérification de la version CSS Modules

Les **12 composants Vue** possèdent un `<style module>`. Un contrôle de syntaxe CSS et TypeScript a été effectué. Une vérification visuelle a été effectuée avec Chromium et un adaptateur de prévisualisation local. Les fonds des blocs et les largeurs de panneaux (288 et 384 px) ont été contrôlés dans le navigateur.

**Limite de validation :** l’environnement ne permet toujours pas de résoudre le registre npm. Aucun build Vite complet, `vue-tsc` ni passage réel de Vitest n’a pu être certifié sur cette livraison. Installer les dépendances puis exécuter les commandes de vérification ci-dessus.

### Espacements internes des cartes

Les cartes de la palette et du canvas utilisent des `gap` explicites (8 à 10 px) entre icônes, titres et champs. Les cartes du simulateur séparent les contrôles et libellés de 3 à 12 px selon leur hiérarchie. Les espacements extérieurs (palette 8 px, montage 12 px, barre de navigation 12 px) sont conservés. Ces règles restent dans les CSS Modules des SFC, sans Tailwind ni PostCSS.
