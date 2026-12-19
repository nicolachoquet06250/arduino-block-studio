---
id: SPEC-05
titre: "SPEC-05 — Édition typée des champs"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-05 — Édition typée des champs

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Chaque bloc d’instruction affiche les champs définis dans le catalogue : `<select>`, `<input type=text>`, `<input type=number>` ou grille de matrice. Les modifications mettent à jour le store et le sketch réactif.

Lorsque plusieurs champs éditables sont visibles dans un bloc, chacun dispose d'un **libellé explicite juste au-dessus** de son contrôle (par exemple « Entrée gauche », « Limite (exclue) », « Fréquence », « Min. entrée », « Max. sortie »). Les blocs à champ unique conservent leur présentation compacte. Les champs conditionnels (Buzzer, logique, etc.) n'affichent pas de légende isolée quand ils sont masqués. Les noms des paramètres sont repris dans les appels de fonctions. Les expressions composées (fonctions, opérations et builtin) présentent également des libellés au-dessus de leurs entrées multiples. Les légendes sont en 10 px, avec une couleur suffisamment contrastée et un retour à la ligne des groupes de champs sur les petits écrans. Les valeurs, le drag-and-drop et le code C++ généré restent inchangés.

Les champs mesurables indiquent leur unité **juste à droite du contrôle** (10 px, même taille et contraste que les libellés) : `ms` pour les durées et références du chronomètre, `Hz` pour la fréquence du buzzer, `°` pour l'angle du servomoteur, et `bauds` pour la sélection du débit série. L'unité reste hors des valeurs stockées, de l'entrée et du code généré. Les unités ne sont pas ajoutées aux broches ni aux plages PWM sans unité physique. Les unités sont également visibles si le champ contient une expression imbriquée, et suivent la visibilité des champs conditionnels.

### Données et règles métier

`BlockFields` convertit les options numériques en `number`; les inputs numériques sont bornés par `min`/`max` quand fournis. Toute option de sélection portant une valeur non vide doit présenter un libellé lisible : les libellés métier existants sont conservés (par exemple « Initialisation »), mais lorsqu'aucun texte spécifique n'est défini, le texte affiché est identique à la valeur de l'option. Cette règle s'applique aussi aux listes dynamiques des expressions. Le store ne modifie que les champs déclarés pour le type de bloc. Les tableaux sont clonés.

### Erreurs et cas limites

Champs inconnus et blocs inexistants sont refusés. Le générateur revalide indépendamment les bornes numériques.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester la mise à jour d’un champ et le recalcul du code ; vérifier les contrôles directement dans `BlockFields.vue`.

## Références

[BlockFields.vue](../../app/components/BlockFields.vue) · [blocks.ts](../../shared/data/blocks.ts) · [workspace.ts](../../app/stores/workspace.ts)
