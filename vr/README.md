# ArduinoBlock Studio VR — prototype IWSDK

Cette branche contient une interface immersive distincte de l'éditeur Vue 2D. Rien n'est fusionné dans `main`.

## Démarrage

Depuis la racine du dépôt :

```bash
npm install
npm run vr:dev
```

Ouvrir l'URL affichée par Vite, puis « Entrer en VR » sur un casque WebXR compatible ou utiliser l'émulation Meta Quest 3 du plugin IWSDK. `npm run vr:build` produit `dist-vr/` sans modifier le build 2D.

## Conception

Le runtime utilise **@iwsdk/core** (WebXR / ECS / Three.js) et les **stores Pinia existants** (projets, espace de travail, historique, simulation, débogueur). Les données restent enregistrées par la même clé `localStorage` lorsque la version VR est servie sous la même origine que l'éditeur 2D.

Deux ambiances sont produites dans une seule session XR : accueil (sélection des projets), puis atelier Arduino. Les commandes spatiales sont activables à la souris, au rayon des manettes, ou par les interactions des mains prises en charge par IWSDK.

L'atelier propose édition spatiale des blocs, ajout et suppression, réordonnancement, paramètres numériques/listes, code C++, commandes de simulation, sorties série et diagnostics de câblage. Les interfaces 2D avancées (édition textuelle libre, téléversement USB, compilation, import/export, etc.) restent disponibles via l'éditeur classique et **ne sont pas encore reproduites entièrement en interaction immersive**. Il s'agit d'un prototype fonctionnel et non d'une parité exhaustive.

L'exécution du code est une simulation pédagogique, pas une émulation réelle du microcontrôleur. La compatibilité et l'ergonomie doivent être validées sur un casque Meta Quest avant d'être considérées comme acquises.
