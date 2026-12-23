---
id: ADR-0022
titre: "ADR-0022 — Import `.ino` et `.hex` uniquement à la création de projet"
type: adr
statut: adopté
mise_a_jour: "2026-12-23"
---

# ADR-0022 — Import `.ino` et `.hex` uniquement à la création de projet

## Contexte

L'import `.ino` ([SPEC-66](../specifications/66-import-ino.md)) et l'import `.hex` ([SPEC-67](../specifications/67-import-hex.md)) introduisent du contenu extérieur dans le Studio. La question du point d'entrée se posait : autoriser l'import dans un projet déjà ouvert (avec fusion ou remplacement du contenu), ou le restreindre à la création d'un nouveau projet. Décision de Nicolas, 2026-12-10 : l'import se fait uniquement au moment de la création d'un nouveau projet.

## Objectifs

Consigner la contrainte « import uniquement à la création de projet », ses raisons et ses conséquences sur l'interface.

## Description

### Décision constatée

Un import `.ino` ou `.hex` crée toujours un nouveau projet. Il ne remplace ni ne fusionne les blocs du projet ouvert. L’import est réservé aux comptes Maker, Classe & Pro et propriétaire. La démo et Découverte ne permettent pas cette opération.

### Justification

- **Pas d'écrasement ni de fusion avec un travail en cours** : un import dans un projet ouvert obligerait à choisir entre remplacer le contenu (destruction potentielle d'un travail non sauvegardé ailleurs que dans le stockage local) et fusionner (collisions de noms de variables, de constantes et de fonctions, conflits de types au sens de [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md), broches déjà utilisées). La création d'un projet neuf élimine ces cas : l'arbre importé est le seul contenu du projet.
- **Pas de conflit avec l'historique undo/redo** ([SPEC-57](../specifications/57-historique-undo-redo.md)) : un remplacement ou une fusion massive constituerait une entrée d'historique exceptionnelle (tout l'arbre en une fois), difficile à annuler proprement et à rejouer. Un projet neuf démarre avec un historique vide.
- **Simplicité du modèle** : l'import n'a qu'un seul invariant à garantir — l'arbre reconstruit est valide à lui seul — au lieu de devoir garantir la validité d'un arbre composite. La validation (types, chaînes `if → else_if → else`, unicité des symboles) s'applique une fois, sur un arbre vide au départ.
- **Cohérence avec l'import JSON existant** : `importProject` dans `app/stores/projects.ts` crée déjà un projet neuf avec un nouvel identifiant au lieu d'écraser le projet courant ([SPEC-56](../specifications/56-gestion-projets.md)). L'import `.ino` / `.hex` suit la même règle.
- **Réversibilité sans risque** : si l'import ne convient pas, l'utilisateur supprime simplement le projet créé ; son travail antérieur n'a jamais été touché.

### Conséquences

- [Mes projets](../../app/components/ProjectsModal.vue) affiche une prévisualisation et attend la confirmation. Le [dashboard](../../app/components/saas/ImportSketchModal.vue) reconstruit le fichier dans le navigateur avec [reconstructSketchImport](../../app/services/sketchImport.ts). Après validation, il envoie le nom et le contenu du projet à `POST /api/me/projects` avec `importSketch: true`. Le [serveur](../../server/api/me/[...path].ts) contrôle les droits avant la création.
- **Flux utilisateur** : pour reprendre un sketch dans un projet existant, l'utilisateur crée un projet importé puis y recopie manuellement ce qui lui manque, ou repart du projet importé. Cette friction est assumée : elle est le prix de l'absence de perte de données.
- Dans l’éditeur, `createProjectFromIno` et `createProjectFromHex` créent le projet local. Le dashboard refuse les traductions partielles avant tout appel de création.
- **Tests** : les tests d'import portent sur la création (modale, store des projets) et jamais sur la mutation d'un workspace existant.

### Autres options

- **Bouton d'import dans l'éditeur avec remplacement du contenu** (rejetée) : destructeur par nature ; un clic accidentel suivi d'une sauvegarde automatique écraserait le projet courant, sans recours autre que l'historique.
- **Bouton d'import dans l'éditeur avec fusion dans le workspace existant** (rejetée) : exige de résoudre les collisions de symboles, les conflits de types, les broches en double et l'ordre des déclarations globales ; la fusion partielle (lignes non traduisibles) deviendrait ambiguë — faut-il fusionner quand même ? — et la complexité dépasserait le bénéfice pour une première version.
- **Import depuis le panneau de code** (rejetée) : le panneau de code est une vue en lecture du code généré ([SPEC-17](../specifications/17-generation-arduino.md)) ; y ajouter une entrée reviendrait au même problème de remplacement/fusion, avec un point d'entrée supplémentaire à maintenir.

## Contraintes et limites

Les deux interfaces partagent la règle de création. Seul l’éditeur permet de confirmer une traduction partielle du C++ après lecture du rapport.

## Validation

Vérifier la prévisualisation dans [projectsImport](../../tests/components/projectsImport.test.ts), le refus des reconstructions incomplètes dans [sketchImport](../../tests/unit/sketchImport.test.ts) et la conservation du projet initial après import.

## Références

[SPEC-66](../specifications/66-import-ino.md) · [SPEC-67](../specifications/67-import-hex.md) · [SPEC-56](../specifications/56-gestion-projets.md) · [SPEC-57](../specifications/57-historique-undo-redo.md) · [SPEC-46](../specifications/46-validation-stricte-types-valeurs.md) · [Modale projets](../../app/components/ProjectsModal.vue) · [Store projets](../../app/stores/projects.ts)
