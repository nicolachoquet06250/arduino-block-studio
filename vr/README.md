---
id: "GUIDE-VR-IWSDK"
titre: "Atelier VR Meta Immersive Web SDK"
type: "guide"
statut: "prototype"
mise_a_jour: "2026-10-20"
---

# ArduinoBlock Studio VR — prototype Meta IWSDK

## Contexte

La version 2D utilise Vue 3, Vite 6 et Pinia ; ce prototype utilise le SDK Meta IWSDK et Vite 7 de façon isolée dans `vr/` pour préserver l'éditeur classique. La phase initiale est dans `main` ; l'intégration FBX et les corrections de démarrage sont développées dans la branche `feat/vr-fbx-workshop-chair` (PR #72) jusqu'à validation.

## Objectifs

Permettre de sélectionner les projets enregistrés dans un accueil immersif, puis de charger un atelier avec une carte Arduino et une programmation visuelle spatiale tout en réutilisant les stores et services 2D.

## Description

### Installation et lancement

À la racine du dépôt :

```sh
npm install
npm run vr:install
npm run vr:typecheck
npm run vr:build
npm run vr:dev
```

La **scène initiale** est désormais l'atelier 3D fourni par l'utilisateur (FBX dans `vr/public/models/Atelier_Electronique.fbx`). Les grands panneaux spatiaux précédents ne s'affichent plus à l'entrée : les commandes compactes « Afficher les blocs », « Mes projets » et « S'asseoir » restent disponibles dans la pièce. « Voir les blocs » active désormais une texture Canvas interactive sur la dalle noire incurvée du FBX, avec 2/3 d’éditeur (palette, blocs, champs, glisser-déposer) et 1/3 de débogage / Code C++ (onglets commutables). La barre de commandes reste indépendante de l’écran. Les coordonnées raycast des contrôleurs WebXR, souris et toucher sont projetées via les UV réels du mesh. Les champs numériques et texte focalisent un champ HTML pour demander le clavier système du Quest ; les options `select` sont proposées dans une liste déroulante VR. « Masquer les blocs » déclenche sur **PC comme sur Meta Quest** une extinction CRT de 380 ms (image compressée en hauteur, faisceau bleu-blanc qui se rétracte au centre, puis écran noir) directement sur le matériau WebGL de la dalle incurvée. Le shader est animé par la boucle du navigateur et celle de WebXR ; une fois l’effet terminé, le verre noir d’origine est restauré. La fermeture n’interrompt pas le Pointer Lock PC. La réouverture avant la fin interrompt proprement l’animation. « Mes projets » permet de revenir à la bibliothèque.

**Développement local :** depuis la branche `feat/vr-fbx-workshop-chair`, exécuter `npm run vr:dev`, puis ouvrir la **racine du runtime** `https://localhost:5173/` (ou le port HTTPS affiché par Vite). Le plugin IWSDK ne lance plus automatiquement le workspace natif `/__iwsdk/workspace` : celui-ci peut échouer à initialiser ses services réseau en local et ne représente pas la vue applicative. Il reste accessible explicitement à `https://localhost:5173/__iwsdk/workspace` si besoin. Pour réactiver son ouverture automatique, définir `IWSDK_DEV_OPEN=true` avant le lancement. En cas de vieux rendu, vérifier la branche courante, fermer toutes les instances Vite et actualiser la racine du runtime.

Le SDK nécessite Node.js 22 (ou une version prise en charge par Vite 7). Sur **casque VR compatible**, activer **« Entrer en VR » dans la carte de l'application**. Sur **PC et téléphone**, ce bouton est masqué : l'atelier s'utilise directement en mode navigateur, sans session immersive. Le bouton « Enter VR » supplémentaire que certains runtimes ou émulateurs injectent au centre de la page est automatiquement masqué, sans modifier le mécanisme natif d'entrée/sortie de l'immersion. L'émulateur Meta Quest IWER est réservé aux essais explicites sur l'hôte local `iwer.localhost` : il n'est plus injecté dans les builds de production et ne démarre pas sur le `localhost` standard. Cela évite que l'émulateur détourne la souris, le clavier et les commandes tactiles sur PC/mobile. `npm run vr:build` produit localement `dist-vr/` ; ce dossier n'est pas déployé seul.

### Rendu immersif et performances sur casque

En mode WebXR, **IWSDK garde la maîtrise de la boucle de rendu, des deux vues stéréoscopiques et du suivi de tête**. Avant d’entrer en VR, le renderer utilise une résolution de framebuffer XR de 0,8 sur le navigateur du casque uniquement, pour limiter les surcharges GPU ; la résolution PC/mobile n'est pas affectée. Le vitrage conserve une transparence et de légers reflets avec un matériau alpha-blend `MeshStandardMaterial`, sans passe de réfraction `transmission` incompatible avec certaines voies de rendu stéréoscopiques. Le CSS critique ne masque plus tous les derniers `div` du DOM : seuls les boutons d'entrée VR doublons sont ciblés, afin de ne pas cacher de conteneur interne IWSDK.

**Vérification sur Quest :** ouvrir l'atelier, activer « Entrer en VR », tourner la tête dans toutes les directions, vérifier que le décor reste animé, en perspective stéréo et sans bandes noires, puis quitter la VR et vérifier le retour navigateur. Les tests de CI vérifient les invariants et le build, mais ne peuvent pas confirmer physiquement la fréquence d'affichage ni le suivi HMD réel.

### Réticule de l’éditeur sur l’écran incurvé

Sur **PC**, quand « Voir les blocs » est actif, le réticule réduit sa taille au-dessus de la dalle réellement courbe (raycast UV sur le FBX) et suit la souris lorsque le pointeur est libre ; le curseur système n'est masqué **que** sur cette surface. En Pointer Lock, le réticule reste au centre du regard. Sur **mobile et tablette**, il suit le doigt actif au-dessus de l'écran, puis revient au point de visée de la navigation une fois le geste terminé. Sur les zones réellement cliquables ou focusables (blocs, champs, onglets, dropdowns, catégories), il tourne et pulse ; un champ de saisie est également signalé par une lueur verte. Il reste compact et non animé au-dessus d'un espace vide. Ces changements ne s'appliquent pas au mode immersif natif du casque.

### Navigation à la première personne sans casque

Sur **PC**, cliquer sur la scène 3D verrouille la souris via Pointer Lock. Déplacer la souris oriente la caméra : lacet horizontal sans limite, inclinaison verticale limitée entre −60° et +60°. Appuyer sur **Échap** libère le pointeur. Les touches **Z/W pour avancer, S pour reculer, Q/A pour aller à gauche, D pour aller à droite**, ainsi que **les quatre flèches directionnelles**, déplacent le personnage horizontalement selon l'orientation de la caméra (sans voler en regardant vers le haut ou le bas). Plusieurs directions se combinent sans accélération diagonale.

Sur **téléphone et tablette**, glisser le doigt sur la scène pour regarder autour de soi et utiliser le **joystick virtuel analogique, situé en bas à gauche** pour marcher librement, y compris en diagonale. Le déplacement s'adapte à la distance du pouce au centre et s'arrête au relâchement. Le déplacement et le regard sont multitouch, sans perturber les contrôles PC ni les manettes du casque. Les contrôles sont désactivés en session WebXR et le casque conserve ses joysticks et son suivi de tête. Le système PC/mobile est centralisé dans `vr/src/browserNavigation.ts`, avec des limites de déplacement dans l'atelier autour des murs et du bureau. Le `browserControls` natif IWSDK est désactivé pour éviter un second déplacement simultané depuis le clavier. Le runtime WebXR n'offre pas automatiquement de session : seul le bouton affiché sur un véritable casque l'ouvre. Le joueur PC/mobile apparaît en retrait du bureau pour pouvoir avancer dès son arrivée. Les événements de la scène (clic et toucher) sont interceptés avant les handlers IWSDK pour garantir le verrouillage et le glissement.

Les tests Playwright sur PC, tablette et téléphone chargent désormais **le vrai site assemblé** (incluant `dist/vr/`) et vérifient l'activation effective de la navigation dans la scène WebGL. Les tests du contrôleur isolé seuls ne suffisaient pas à détecter une session XR injectée lors du build.

### Publication GitHub Pages (2D + VR)

Le pipeline `.github/workflows/coverage.yml` produit et valide **indépendamment** `dist/` (2D) et `dist-vr/` (VR). Le job `assemble-site` récupère les deux artefacts, place la VR sous `dist/vr/`, vérifie les scènes et chaque ressource VR référencée, puis archive un seul site GitHub Pages complet. La base Vite de production de la VR est `/arduino-block-studio/vr/` et celle de la 2D reste `/arduino-block-studio/`.

Une fois la fonctionnalité fusionnée sur `main` et **uniquement si les builds, la couverture, les tests Playwright et l'assemblage réussissent**, le job `publish-build` publie ce site conjointement sur `gh-pages`. Une PR, y compris celle de la branche VR actuelle, **ne publie rien**.

- **2D :** https://nicolachoquet06250.github.io/arduino-block-studio/
- **VR :** https://nicolachoquet06250.github.io/arduino-block-studio/vr/

Ces URL sont les destinations **préparées** par le pipeline ; la route VR ne sera disponible en production qu'après fusion sur `main` et réussite de son déploiement. Le bouton de retour de la VR renvoie à la racine 2D sur la même origine, permettant le partage du stockage local des projets.

### Loader de la scène immersive

À l'ouverture de la route VR, **le même style d'écran de chargement que sur l'application 2D** est affiché immédiatement dans `vr/index.html` (pictogramme officiel copié dans `vr/public/brand/`, identité Arduino Block - ICARE **Studio VR**, fond sombre, barre teal animée, durée minimale d'une seconde). Le texte du loader 2D reste **Studio**. Il reste au-dessus du rendu IWSDK pendant l'initialisation du monde, le chargement du niveau d'atelier, le téléchargement du FBX et le chargement de ses textures. L'overlay ne disparaît qu'une fois le modèle instancié, rendu visible et les premières images calculées.

Si le chargement échoue, l'écran reste visible avec l'erreur et un bouton **Réessayer** ; on ne dévoile pas d'environnement VR vide ou partiellement chargé. Le même loader réapparaît si l'utilisateur retourne à un projet depuis la bibliothèque, même si la scène FBX est déjà en cache. Si aucun projet n'existe encore, il se ferme après le chargement de la bibliothèque afin de permettre la création d'un projet.

Le module `vr/src/loading.ts` réutilise la durée de chargement minimale déclarée par `src/services/appLoading.ts`. La barre de chargement est volontairement indéterminée (aucun pourcentage inventé). Des tests de régression couvrent les succès, les erreurs, le retour à l'atelier et la concurrence des chargements.

### Atelier FBX et déplacement assis (phase 1)

Le modèle source `Atelier_Electronique.fbx` (fourni par l'utilisateur) doit être placé dans `vr/public/models/` avant de lancer `npm run vr:dev` ou `npm run vr:build`. Le chargeur FBX conserve la géométrie et les matériaux Blender, convertit les centimètres en mètres et extrait la chaise ergonomique indépendante.

Dans l'atelier, viser ou toucher la chaise — ou activer « S’asseoir » — installe le joueur sur son siège. Assis, le **joystick droit** déplace la chaise et l'origine du joueur sur le sol ; une nouvelle poussée **vers l'avant du joystick gauche** permet de se lever. L'accélération est bornée, le bureau et les murs sont protégés, et les actions de locomotion standard sont restaurées en mode debout. En hand tracking, la sélection de la chaise et les commandes « S'asseoir / Se lever » restent accessibles au pincement / toucher ; les joysticks ne sont disponibles que lorsque les manettes sont utilisées.

La scène FBX est chargée dès le démarrage, puis mise en cache lors des passages entre l'accueil et l'atelier. **Les murs ne sont plus générés en dur** : les collisions des murs reposent sur les maillages architecturaux présents dans le FBX, avec leurs coordonnées réelles. Le plancher et le volume du bureau restent des collisions statiques indépendantes. Pour modifier ou refermer la pièce, il suffit de mettre à jour le fichier FBX et de relancer la VR, sans créer de mur supplémentaire au milieu de l'atelier. Le maillage historique **« Mur avant | masque pour la vue ouverte »**, utilisé pour la prévisualisation Blender, est maintenant masqué au chargement et exclu des collisions : il était à l'origine du grand panneau gris en plein milieu de la pièce. Cette exclusion cible uniquement ce nom ; elle ne fait rien si le mur a déjà été retiré dans Blender. Le nouveau mur avant de fermeture et les autres murs de la pièce restent visibles et collidables. Les changements d'interface de l'écran de PC et les prises/câbles manipulables seront traités dans des phases ultérieures. Le moteur ne simule pas encore la dynamique physique des roulettes ; le déplacement est une translation contrôlée avec collision approximative pour le confort VR.

### Architecture

- `vr/src/main.ts` démarre `World.create`, initialise Pinia et partage les stores 2D.
- `vr/public/scenes/home.iwsdk.scene.json` est l'accueil, `vr/public/scenes/workshop.iwsdk.scene.json` l'atelier. Le changement passe par `world.loadLevel`.
- `vr/src/spatial.ts` construit des panneaux et cibles interactives ECS avec `RayInteractable` et `PokeInteractable`.
- `vr/src/textMetrics.ts` dimensionne chaque texture Canvas selon le ratio réel de son plane et une densité en pixels/mètre, avec troncature contrôlée et retour à la ligne : les textes ne sont plus étirés horizontalement.
- `vr/src/spatialLayout.ts` rapproche et réduit tous les panneaux, textes, boutons et zones cliquables avec une transformation homogène, propre à l’accueil et à l’atelier.
- `vr/src/floor.ts` crée un plancher 3D quadrillé de 24 × 24 m, surface à `y = 0`, avec `LocomotionEnvironment` statique et entité persistante : le joueur ne traverse pas le sol et le collider demeure lors des appels `world.loadLevel`.
- `vr/src/projection.ts` expose une projection pure de l'arbre de blocs et du câblage.
- Les projets sont locaux et communs aux deux expériences **uniquement si elles sont chargées depuis la même origine** (protocole, domaine et port).
- `VITE_EDITOR_URL` permet de fournir l'URL de l'application 2D classique depuis le panneau VR ; sans elle, le bouton « Éditeur 2D complet » vise `/editor/` à côté de la base VR (`vr/src/editorUrl.ts`), la racine du site servant la landing page (SPEC-68).

L'atelier offre en immersion la visualisation Arduino, la palette de blocs, les paramètres numériques et à listes, un clavier texte simplifié, la liste réordonnable par boutons et par saisie/déplacement gestuel, l'édition/suppression, le C++ exportable en .ino, la simulation pédagogique et sa console série, les exemples, les avertissements et broches du câblage, les points d'arrêt, l'historique, le choix des bibliothèques et l'import/export JSON des projets.

## Refonte ergonomique de l'interface

L'accueil présente une bibliothèque de projets en cartes sur deux colonnes, avec commandes d'accès rapides et pagination. L'atelier conserve la palette, les blocs, le code C++, la simulation, le câblage, le debug et les autres panneaux derrière une navigation compacte ; le panneau de blocs et ses réglages sont regroupés en deux colonnes. Les cibles interactives IWSDK sont redimensionnées au même facteur que les surfaces visibles, pour conserver leur alignement en VR.

Pour valider l'aspect sur casque, vérifier l'absence d'étirement des glyphes, la netteté des étiquettes, la distance et la lisibilité de chaque bouton, ainsi que la sélection des projets et des blocs au rayon et au toucher. Le navigateur et l'émulateur peuvent avoir une perception d'échelle différente d'un casque réel.

## Contraintes et limites

**Parité fonctionnelle encore partielle.** Le prototype ne reproduit pas la totalité des fenêtres avancées de l'éditeur 2D : compilation AVR, téléversement Web Serial/USB, import/export, documentation complète, graphiques et certains éditeurs spécialisés nécessitent le retour à l'interface 2D. Les blocs VR sont sélectionnés puis réordonnés par commandes ou saisie gestuelle verticale, sans système de connexion magnétique par emboîtement comme Horizon Worlds. Une validation sur Meta Quest est nécessaire avant toute revendication de compatibilité matérielle.

L'application n'émule pas le micrologiciel Arduino : le simulateur est pédagogique.

## Validation

Vérifier également dans le navigateur (émulateur Quest) et dans le casque : le joueur doit apparaître debout au centre du plancher, pouvoir se déplacer dessus sans tomber, puis conserver la collision lorsqu’il ouvre un projet et revient à l’accueil. Les tests automatiques protègent la géométrie et la persistance mais ne simulent pas un casque réel.

`npm run vr:typecheck`, `npm run vr:build`, `npm run test:unit`, `npm run test:requirements:check` et validation en casque Quest. Le build VR refusera volontairement de s'exécuter tant que le FBX original manque dans `vr/public/models/`. Le workflow valide les deux builds et leur assemblage dans `dist/vr/` sur les PR ; seul le push sur `main` déclenche la publication du site 2D + VR sur `gh-pages`.

## Références

[Code VR](src/main.ts) · [Spécification](../docs/specifications/72-atelier-vr-iwsdk.md) · [Test de projection](../tests/unit/vrProjection.test.ts) · [Documentation Meta IWSDK](https://developers.meta.com/vr/documentation/iwsdk/)
