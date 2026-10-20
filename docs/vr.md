# ArduinoBlock Studio VR (expérimental)

Cette branche ajoute un point d'entrée WebXR à l'application Vue/Pinia avec **Meta Immersive Web SDK**.

## Démarrage

```bash
npm install
npm run dev
```

Ouvrir `http://localhost:5173/arduino-block-studio/vr/`. Le bouton du runtime IWSDK propose l'entrée en VR dans un navigateur WebXR compatible. Prévoir HTTPS sur un casque distant.

## Ce qui est partagé

La bibliothèque de projets, la sauvegarde locale, le modèle de blocs, la génération du code C++, les bibliothèques sélectionnées et les diagnostics de câblage utilisent exactement les mêmes stores et services que l'éditeur 2D. Les blocs et composants sont projetés comme objets 3D saisissables. Les formulaires HTML accessibles restent visibles en mode navigateur desktop.

## État et limites actuelles

- L'accueil, le choix/création de projet, l'ajout/suppression/réorganisation de blocs et la modification de champs de base sont présents.
- Le modèle de carte Arduino est géométrique, et non un modèle CAD fidèle.
- Les blocs ne sont pas encore emboîtés par détection spatiale; l'imbrication se fait via le panneau de sélection.
- Les panneaux HTML et la liste de projets **ne sont pas des panneaux WebXR spatiaux**. Leur rendu immersif reste à implémenter.
- La simulation, la compilation AVR, l'upload USB et l'édition avancée du câblage restent disponibles dans l'éditeur 2D lié, **pas directement à l'intérieur du casque**.
- Le runtime WebXR et la préhension doivent encore être validés sur casque Meta Quest réel.
- Il n'y a ni PR ni fusion vers main sur cette branche.

Le SDK est installé via `@iwsdk/core` et la variante `super-three` recommandée par Meta.
