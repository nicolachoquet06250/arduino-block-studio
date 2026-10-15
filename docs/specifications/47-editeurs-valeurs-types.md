---
id: "SPEC-47"
titre: "SPEC-47 — Éditeurs de valeurs adaptés aux types Arduino"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-16"
---

# SPEC-47 — Éditeurs de valeurs adaptés aux types Arduino

## Contexte

Les types des variables, constantes, paramètres et retours sont validés strictement dans le store (SPEC-46), mais les champs natifs continuaient à afficher une saisie numérique pour les booléens et à proposer les mêmes contrôles indépendamment du type.

## Objectifs

Adapter les champs de saisie et les comparaisons à leur type effectif sans changer le design général ni les formats stockés/générés.

## Description

### Contrôles selon le type

- `bool` : `input[type=checkbox][role=switch]` ; désactivé = 0 / activé = 1.
- `byte`, `short`, `unsigned short`, `int`, `unsigned int`, `long`, `unsigned long` : `input[type=number]` avec `step=1`, clavier numérique et bornes Arduino AVR.
- `float` et `double` : `input[type=number]` avec `step=any` et clavier décimal.
- `char` : `input[type=text]` limité à un caractère ASCII imprimable (codes 32–126) ; la valeur reste stockée sous forme numérique (code ASCII), utilisable par le générateur Arduino C++ et le simulateur.
- Champ numérique historique sans type déclaré : pas numérique conservé ; restrictions spécifiques du bloc (`min`/`max`) maintenues.

Les contrôles utilisent les classes CSS Modules existantes pour les champs ; seul le style minimal du switch natif est ajouté (taille et couleur du thème).

### Comparaisons et propagation

Les blocs Si et Sinon Si résolvent le type effectif d'un opérande depuis l'autre opérande, qu'il s'agisse d'une Variable, Constante, d'un Param ou d'un appel de fonction utilisé en valeur. Les valeurs de type connu prennent la priorité sur les littéraux numériques sans type. Les contrôles des opérandes restants se mettent à jour lorsque la référence change.

Les arguments d'appels de fonctions et les expressions imbriquées utilisent le type du paramètre ou du champ de destination, pas nécessairement celui du type de retour de la fonction englobante.

### Persistance

Les switches produisent des nombres `0` / `1` ; les champs char des codes ASCII. Les champs entiers ne valident pas les nombres à virgule ; les champs décimaux acceptent les fractions. Les valeurs hors bornes des contrôles sont bornées sans conversion de types de blocs référencés.

## Contraintes et limites

Les bornes `int`/`long`/signées sont celles d'une cible Arduino Uno AVR de référence : elles pourront être adaptées lorsque l'application proposera explicitement des profils de cartes. Le type `char` utilise ici les caractères ASCII imprimables seulement. Les comparaisons sans opérande typé conservent leurs contrôles numériques.

Les types sont représentés en entier/virgule/code ASCII dans l'état du workspace : pas d'introduction de booléens JavaScript ou de chaînes à un caractère qui modifieraient le modèle existant.

## Validation

Tests `tests/unit/valueEditors.test.ts`, `tests/components/valueEditors.test.ts`, `tests/e2e/desktop.spec.ts` ; exécuter `npm run test:requirements:check`, `npm run typecheck`, `npm run test:coverage`, `npm run test:e2e` et `npm run build`.

## Références

[SPEC-46](46-validation-stricte-types-valeurs.md) · [Store](../../src/stores/workspace.ts) · [Service de contrôles](../../src/services/valueEditors.ts) · [BlockFields](../../src/components/BlockFields.vue) · [ExpressionValue](../../src/components/ExpressionValue.vue)
