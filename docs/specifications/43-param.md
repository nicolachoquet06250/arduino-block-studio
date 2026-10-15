---
id: "SPEC-43"
titre: "SPEC-43 — Bloc Param : déclaration des paramètres"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-43 — Bloc Param : déclaration des paramètres

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre bloc param : déclaration des paramètres de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le bloc Param est **implicitement en mode Définition** lorsqu'il est inséré directement dans la fonction : il définit le nom et le type du paramètre. Lorsqu'il est placé à l'intérieur d'un conteneur d'instructions de cette fonction (par exemple dans un Si), il est **implicitement en mode Utilisation** et propose les paramètres déclarés de cette fonction dans un `select`. Aucun contrôle manuel du mode n'est proposé.

Types Arduino disponibles : `bool`, `byte`, `char`, `short`, `unsigned short`, `int`, `unsigned int`, `long`, `unsigned long`, `float` et `double`. Le code C++ reprend exactement le type **et le nom déclaré dans le blueprint** de chaque paramètre, dans les prototypes et les définitions (exemple : `float calcul(float distance)`), sans identifiant de bloc `ab_param_...`. Chaque ajout, suppression ou renommage se répercute immédiatement sur les blocs Fonction ciblant cette définition.

### Données et règles métier

Les paramètres déclarés possèdent un identifiant stable, mais **cet ID reste interne** : les signatures et les expressions C++ affichent le nom déclaré. Lors d'un renommage, la référence conserve l'ID et la prochaine génération reflète automatiquement le nouveau nom. Les paramètres sont ordonnés par leur position. Les Param en mode Utilisation ne créent aucune nouvelle déclaration : ils stockent l'identifiant du paramètre choisi. Leurs noms sont uniques dans la même fonction. Les champs d'argument correspondants gardent leur valeur lors d'un renommage du paramètre.

### Erreurs et cas limites

Les noms doivent être des identifiants C++ valides (`[A-Za-z_][A-Za-z0-9_]*`), distincts dans une fonction, hors mots-clés C++, noms réservés et macros usuelles Arduino (`HIGH`, `Serial`, etc.). Un renommage non valide est refusé ; un nom initial invalide revient à une valeur par défaut valide. Les fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

### Validation stricte des types (SPEC-46)

Quand un Param est inséré comme expression, sa déclaration `dataType` doit être identique au type attendu par le champ cible. Les arguments des appels de fonctions appliquent eux aussi cette règle à leur propre paramètre et non au type global de la fonction.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
