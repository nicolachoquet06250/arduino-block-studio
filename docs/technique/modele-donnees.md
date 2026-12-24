---
id: TECH-MODELE_DONNEES
titre: "Modèle métier et invariants"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Modèle métier et invariants

## Contexte

Le programme est une liste de blocs racines pouvant contenir des enfants.

## Objectifs

Décrire la forme des données et les validations réellement appliquées.

## Description

### Structures TypeScript

```ts
type FieldValue = string | number | number[] | FieldReference
interface Block {
  id: string
  key: BlockKey
  parentId: string | null
  fields: Record<string, FieldValue>
  children: Block[]
}
```

`BlockKey` inclut Setup/Loop, Si/Sinon Si/Sinon, Variable/Constante et les instructions Arduino. Les catégories sont `all`, `structure`, `io`, `display`, `control`, `serial`. `BlockDefinition` fournit catégorie, titre, couleur, champs et option `type: 'container'`.

### Invariants en magasin

- `getTarget(null)` désigne les racines ; une cible enfant doit avoir `type: 'container'`.
- Les conteneurs `setup` et `loop` ne peuvent pas être insérés dans un autre conteneur par `addBlock()` ni y être déplacés par `moveBlock()`.
- `moveBlock()` empêche une auto-parenté et un cycle ; les indices de déplacement dans la même liste sont compensés.
- `blockCount` compte récursivement tous les blocs.
- Les champs tableaux sont clonés lors de leur initialisation et mise à jour.
- `togglePixel()` n’agit que sur `matrix_custom` et les indices 0 à 63.
- `loadExample()` remplace entièrement l’arbre par une nouvelle instance.
- Les chaînes conditionnelles valides sont `if → elseif* → else?`, sans bloc intermédiaire : insertion et déplacement refusent toute rupture, et la suppression d'un `if` retire toutes ses branches associées.
- `declaredSymbols('variable' | 'constant')` recense récursivement, sans doublons, les symboles initialisés par un bloc du type concerné ; le mode `use` et les références de champs sont limités à cette liste.

Les valeurs de champs sont bornées côté input (`BlockFields.vue`) pour les nombres ; le générateur réapplique ses propres bornes et normalisations.

### Fonctions utilisateur

Les conteneurs `function_def` sont des racines du workspace. L'onglet actif est identifié par `activeFunctionId` (null représente Setup). Les paramètres sont des enfants directs `param` de la fonction et sont référencés par ID immuable. Les champs dynamiques `arg_<parameterId>` des blocs `function_call` sont synchronisés via `syncCallArguments`. Les blocs `function_return` sont limités à une fonction ; les `FieldParameterReference` ne sont valides qu'au sein de leur fonction d'origine.

## Contraintes et limites

Aucune sérialisation/import/export de projet n’est fournie. Le store ne vérifie pas intégralement la forme des données TypeScript injectées manuellement ; le typage ne remplace pas une validation runtime générique.

## Validation

[workspace.test.ts](../../tests/unit/workspace.test.ts) couvre le comptage, la copie de grilles, les déplacements, les indices, la prévention des cycles et les suppressions.

## Références

[Types](../../shared/types/blocks.ts) · [Définitions](../../shared/data/blocks.ts) · [Store workspace](../../app/stores/workspace.ts)
