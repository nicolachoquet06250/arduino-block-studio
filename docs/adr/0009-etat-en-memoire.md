---
id: ADR-0009
titre: "ADR-0009 — État temporaire sans persistance"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0009 — État temporaire sans persistance

## Contexte

Aucune couche de sauvegarde ou import de projet n’existe dans le code courant.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Conserver les blocs, les notifications, les tabs et les périphériques dans des refs Pinia en mémoire ; charger Blink par défaut à l’ouverture si vide.

### Conséquences

Complexité de stockage et de migration nulle pour l’instant ; rechargement de page = perte du programme modifié.

### Autres options

Ce constat décrit la version actuelle, et non un refus définitif de persistance dans les versions futures.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Rechercher l’absence de stockage dans `app/` et valider la condition de démarrage dans `App.vue`.

## Références

[App.vue](../../app/pages/editor.vue) · [Store](../../app/stores/workspace.ts)
