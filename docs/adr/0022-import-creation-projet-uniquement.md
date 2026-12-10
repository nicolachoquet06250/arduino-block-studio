---
id: ADR-0022
titre: "ADR-0022 — Import `.ino` et `.hex` uniquement à la création de projet"
type: adr
statut: adopté
mise_a_jour: 2026-12-10
---

# ADR-0022 — Import `.ino` et `.hex` uniquement à la création de projet

## Contexte

L'import `.ino` ([SPEC-66](../specifications/66-import-ino.md)) et l'import `.hex` ([SPEC-67](../specifications/67-import-hex.md)) introduisent du contenu extérieur dans le Studio. La question du point d'entrée se posait : autoriser l'import dans un projet déjà ouvert (avec fusion ou remplacement du contenu), ou le restreindre à la création d'un nouveau projet. Décision de Nicolas, 2026-12-10 : l'import se fait uniquement au moment de la création d'un nouveau projet.

## Objectifs

Consigner la contrainte « import uniquement à la création de projet », ses raisons et ses conséquences sur l'interface.

## Description

### Décision constatée

Le choix d'importer un fichier `.ino` ou `.hex` se présente uniquement dans le flux de création de projet (modale « Mes projets », `src/components/ProjectsModal.vue`, à côté de « projet vide » et des exemples). L'import crée un projet neuf pré-rempli avec les blocs reconstruits. Il n'existe aucune action d'import dans un projet déjà ouvert ou contenant des blocs : pas de bouton dans l'éditeur, le panneau de code, l'en-tête ou le simulateur.

### Justification

- **Pas d'écrasement ni de fusion avec un travail en cours** : un import dans un projet ouvert obligerait à choisir entre remplacer le contenu (destruction potentielle d'un travail non sauvegardé ailleurs que dans le stockage local) et fusionner (collisions de noms de variables, de constantes et de fonctions, conflits de types au sens de [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md), broches déjà utilisées). La création d'un projet neuf élimine ces cas : l'arbre importé est le seul contenu du projet.
- **Pas de conflit avec l'historique undo/redo** ([SPEC-57](../specifications/57-historique-undo-redo.md)) : un remplacement ou une fusion massive constituerait une entrée d'historique exceptionnelle (tout l'arbre en une fois), difficile à annuler proprement et à rejouer. Un projet neuf démarre avec un historique vide.
- **Simplicité du modèle** : l'import n'a qu'un seul invariant à garantir — l'arbre reconstruit est valide à lui seul — au lieu de devoir garantir la validité d'un arbre composite. La validation (types, chaînes `if → else_if → else`, unicité des symboles) s'applique une fois, sur un arbre vide au départ.
- **Cohérence avec l'import JSON existant** : `importProject` dans `src/stores/projects.ts` crée déjà un projet neuf avec un nouvel identifiant au lieu d'écraser le projet courant ([SPEC-56](../specifications/56-gestion-projets.md)). L'import `.ino` / `.hex` suit la même règle.
- **Réversibilité sans risque** : si l'import ne convient pas, l'utilisateur supprime simplement le projet créé ; son travail antérieur n'a jamais été touché.

### Conséquences

- **Interface** : un seul point d'entrée, dans la modale de nouveau projet. Les choix « Importer un fichier `.ino` » et « Importer un fichier `.hex` » y sont présentés au même niveau que « projet vide » et les exemples, avec une prévisualisation (blocs reconstruits + rapport d'import) avant confirmation.
- **Flux utilisateur** : pour reprendre un sketch dans un projet existant, l'utilisateur crée un projet importé puis y recopie manuellement ce qui lui manque, ou repart du projet importé. Cette friction est assumée : elle est le prix de l'absence de perte de données.
- **Implémentation** : le store des projets expose une création à partir d'un import (`createProjectFromIno` / `createProjectFromHex`, noms de travail) ; aucune méthode de fusion ou de remplacement n'est ajoutée au store du workspace (`src/stores/workspace.ts`).
- **Tests** : les tests d'import portent sur la création (modale, store des projets) et jamais sur la mutation d'un workspace existant.

### Autres options

- **Bouton d'import dans l'éditeur avec remplacement du contenu** (rejetée) : destructeur par nature ; un clic accidentel suivi d'une sauvegarde automatique écraserait le projet courant, sans recours autre que l'historique.
- **Bouton d'import dans l'éditeur avec fusion dans le workspace existant** (rejetée) : exige de résoudre les collisions de symboles, les conflits de types, les broches en double et l'ordre des déclarations globales ; la fusion partielle (lignes non traduisibles) deviendrait ambiguë — faut-il fusionner quand même ? — et la complexité dépasserait le bénéfice pour une première version.
- **Import depuis le panneau de code** (rejetée) : le panneau de code est une vue en lecture du code généré ([SPEC-17](../specifications/17-generation-arduino.md)) ; y ajouter une entrée reviendrait au même problème de remplacement/fusion, avec un point d'entrée supplémentaire à maintenir.

## Contraintes et limites

Cette ADR consigne une décision prise avant implémentation : l'interface décrite n'existe pas encore au moment de la rédaction. La décision ne préjuge pas d'une éventuelle fusion assistée dans une version future ; si elle était envisagée, elle ferait l'objet d'une nouvelle ADR et d'une spécification dédiée.

## Validation

Tests de composant dans `tests/components/projectsImport.test.ts` (voir `docs/exigences-tests/spec66-c01.md` et `spec67-c01.md`) : la modale de création propose l'import, et aucun contrôle d'import n'apparaît dans l'éditeur d'un projet ouvert. Les tests n'existent pas encore : aucun succès n'est affirmé ici.

## Références

[SPEC-66](../specifications/66-import-ino.md) · [SPEC-67](../specifications/67-import-hex.md) · [SPEC-56](../specifications/56-gestion-projets.md) · [SPEC-57](../specifications/57-historique-undo-redo.md) · [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md) · [Modale projets](../../src/components/ProjectsModal.vue) · [Store projets](../../src/stores/projects.ts)
