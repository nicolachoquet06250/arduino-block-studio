---
id: SPEC-06
titre: "SPEC-06 — Conteneurs Setup et Loop"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# SPEC-06 — Conteneurs Setup et Loop

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

« Initialisation (Setup) » et « Boucle Infinie (Loop) » sont les deux chapeaux du programme. Avec les autres conteneurs en C, ils affichent récursivement leurs enfants et proposent une action d’ajout interne. La cavité s’allonge au fur et à mesure des imbrications. Les champs et les boutons restent des contrôles HTML.

Le registre `blockPieces` associe les 75 clés des 20 catégories à cinq rôles et 17 fonds SVG exportés de Figma. Les 34 expressions emploient désormais les mêmes pièces de puzzle que les instructions. Elles gardent leur libellé et peuvent toujours être déposées dans un champ compatible. Les tenons et les encoches gardent leurs proportions quelle que soit la largeur. La zone de montage adopte le thème du compte ou le choix local en mode démo. Les couleurs de famille restent stables. Un contour turquoise signale la sélection, une pastille rouge indique un point d’arrêt et les conflits de broches affichent un diagnostic sur le bloc concerné.

### Données et règles métier

Au sketch, les enfants des Setup racines sont émis dans `setup()`, ceux des Loop racines dans `loop()`. Les blocs racines hors conteneur sont ajoutés implicitement à `loop()`. Le simulateur exécute Setup une fois au démarrage, puis boucle sur les instructions Loop/racines.

Le bouton de désactivation grise le bloc et enregistre `disabled: true` dans le projet. Le programme actif exclut ses descendants et, pour une condition suspendue, ses branches Sinon si et Sinon. La désactivation s’applique au code, à la navigation C++, aux diagnostics et à la simulation. La réactivation rétablit les mêmes identifiants et valeurs. Les définitions et paramètres de fonctions et les déclarations de variables ou constantes ne proposent pas cette commande.

### Erreurs et cas limites

Setup et Loop restent à la racine. Plusieurs conteneurs racines du même type sont agrégés à la génération.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester le catalogue, les modes actif et désactivé et les projets avec `tests/unit/blockPieces.test.ts`. Comparer l’ordre de Blink et émission des fonctions Arduino (`arduinoCode.test.ts`).

## Références

[workspace.ts](../../app/stores/workspace.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [useSimulationClock.ts](../../app/composables/useSimulationClock.ts)
