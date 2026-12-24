---
id: "SPEC-46"
titre: "SPEC-46 — Validation stricte des types de valeurs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-15"
---

# SPEC-46 — Validation stricte des types de valeurs

## Contexte

Les variables, constantes, paramètres et retours possèdent des types C++ déclarés, mais leurs champs de valeur pouvaient précédemment accepter des références et des appels de fonction d'un autre type. Le filtrage de l'interface ne suffit pas si le store accepte les mêmes connexions via le drag-and-drop.

## Objectifs

Prévenir les connexions incompatibles dès l'édition, sans changement de design, et conserver les types exacts dans les signatures et déclarations Arduino C++.

## Description

### Types pris en charge

Les onze types sont : `bool`, `byte`, `char`, `short`, `unsigned short`, `int`, `unsigned int`, `long`, `unsigned long`, `float`, `double`. Ils sont distincts, y compris `int` / `unsigned int` et `float` / `double`. Aucune conversion implicite de référence n'est effectuée.

### Règles de connexion

- **Variable ou constante** : la valeur d'initialisation ou d'assignation accepte exclusivement les références de variables et constantes ayant le même type déclaré, les paramètres locaux de ce type et les appels de fonctions dont le retour correspond exactement.
- **Return** : son type attendu provient du champ `returnType` de la définition de fonction englobante (initialement `float` pour compatibilité).
- **Arguments de fonction** : chaque slot `arg_<parameterId>` hérite du `dataType` de la déclaration Param correspondante, indépendamment des autres arguments et du type de retour.
- **Expressions imbriquées** : les types attendus se propagent aux opérandes d'arithmétique ; les arguments d'un appel imbriqué reprennent toujours leurs propres types déclarés. Les références de Param restent confinées à la fonction courante.
- **Drag-and-drop** : un bloc source incompatible est refusé, sans copie de valeur ni substitution par une autre déclaration du même genre. Un bloc générique issu de la palette peut choisir la première déclaration compatible disponible.
- **Sélecteurs** : les références de symboles, paramètres et appels de fonction utilisés en valeur n'affichent que les cibles de type compatible.
- **Mutations** : les API Pinia valident aussi les mises à jour programmatiques, ajouts initiaux et changements de types, afin de ne pas invalider des expressions existantes.
- **Littéraux** : les nombres saisis sont contextuels ; les types entiers attendent un entier fini, `bool` accepte 0 ou 1, `float` et `double` acceptent un nombre fini. Cette règle ne s'applique pas aux blocs référencés.

### Génération Arduino C++

Le générateur reproduit le type exact dans les déclarations de variables, les constantes, les paramètres et le type de retour de la signature de fonction. Les appels conservent leurs identifiants et arguments.

## Contraintes et limites

Le contrôle est volontairement plus strict que certaines conversions numériques automatiques du compilateur C++. Il s'applique aux destinations explicitement typées ; les champs Arduino historiques sans type de déclaration propre conservent leur comportement antérieur. Le type `void` n'est pas une valeur et n'est pas proposé comme retour utilisable dans un slot scalaire.

## Validation

Tests unitaires `tests/unit/valueTypes.test.ts`, composants `tests/components/typeValidation.test.ts`, Playwright `tests/e2e/desktop.spec.ts`, validation de toutes les exigences `npm run test:requirements:check`, contrôle TypeScript `npm run typecheck`, tests et couverture V8 `npm run test:coverage`, et build `npm run build`.

## Références

[Définition des types](../../shared/types/blocks.ts) · [Service de compatibilité](../../app/services/valueTypes.ts) · [Store](../../app/stores/workspace.ts) · [C++](../../app/services/arduinoCode.ts) · [Exigences](../exigences-tests/README.md)
