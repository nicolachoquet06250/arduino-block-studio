---
id: ADR-0017
titre: "ADR-0017 — Fonctions par onglets et références stables"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0017 — Fonctions par onglets et références stables

## Contexte

Les fonctions user doivent permettre des paramètres, un Return et des appels synchronisés, tout en préservant la structure Setup/Loop déjà présente.

## Objectifs

Isoler chaque corps de fonction dans l'arbre de blocs et garantir que ses renommages et les évolutions de sa signature ne rompent pas les appels existants.

## Description

### Décision constatée

Chaque fonction utilisateur est un conteneur racine `function_def` identifié par un ID stable, affiché via son propre onglet. Setup est un onglet permanent distinct. Le bloc `param` définit un argument s'il est enfant direct du conteneur de fonction ; dans un conteneur interne ou déposé comme expression, il représente implicitement une **Utilisation**, sélectionnée parmi les paramètres déclarés de la même fonction. Les paramètres déclarés exposent un ID stable utilisé comme clé d'argument `arg_<ID>` dans chaque bloc `function_call`. Les types acceptés sont `bool`, `byte`, `char`, `short`, `unsigned short`, `int`, `unsigned int`, `long`, `unsigned long`, `float` et `double`. Un bloc `function_return` termine le corps. Une référence de paramètre est une expression typée locale à sa fonction. Le bloc Fonction est réutilisable comme valeur : l'expression contient l'identifiant stable de la fonction ainsi que ses arguments sous forme de sous-expressions. Les références sont mises à jour lorsque les paramètres de la fonction changent.

### Conséquences

La signature de chaque appel est synchronisée avec la définition lors d'ajouts, renommages et suppressions de paramètres ; les paramètres supprimés n'exposent plus d'arguments. La génération Arduino émet les noms de paramètres tels que définis dans le blueprint pour les prototypes, les corps et les expressions : l'identifiant stable (`parameterId`) sert uniquement à résoudre le nom au moment de générer le code. Les noms sont validés contre la syntaxe et les mots-clés C++/Arduino. Le simulateur empile des portées de paramètres et termine la fonction sur Return. L'imbrication est limitée à 16 appels pour éviter les boucles récursives incontrôlées dans le simulateur.

### Autres options

Ne pas utiliser les noms de fonctions ni de paramètres comme identifiants relationnels, car ils peuvent être modifiés par l'utilisateur : utiliser des IDs pour les relations, et les **noms métier lisibles** lors de la génération du C++. Ne pas recopier le corps des fonctions à chaque appel.

## Contraintes et limites

Une fonction générée retourne un `float` ; ses arguments ont les types Arduino numériques et booléens sélectionnés. Le `return 0;` implicite est omis si un `return` explicite termine déjà directement le corps de la fonction, mais conservé lorsqu'un chemin conditionnel peut ne pas retourner. Setup reste compatible avec les exemples existants, mais l'onglet n'est pas un élément supprimable.

## Validation

Unit tests, composants Vue, Playwright E2E, vérification de traçabilité et couverture V8.

## Références

[Modèle](../../shared/types/blocks.ts) · [Store](../../app/stores/workspace.ts) · [UI](../../app/components/WorkspaceCanvas.vue) · [Générateur](../../app/services/arduinoCode.ts) · [Simulateur](../../app/stores/simulator.ts)
