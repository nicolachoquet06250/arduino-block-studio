---
id: ADR-0005
titre: "ADR-0005 — CSS Modules au lieu de Tailwind/PostCSS"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0005 — CSS Modules au lieu de Tailwind/PostCSS

## Contexte

La migration conserve une identité visuelle précise pour chaque bloc et panneau.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Utiliser `<style module>` dans les SFC, `blockColors.module.css` pour les couleurs métier et `global.css` pour les tokens.

### Conséquences

Les sélecteurs sont locaux aux composants, les styles de couleurs se partagent explicitement et `package.json` ne déclare ni Tailwind ni PostCSS.

### Autres options

Le reset et les tokens sont globaux volontairement ; CSS Modules n’empêchent pas tous les conflits liés à des règles globales.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Inspecter les 12 SFC et `tests/components/cssModules.test.ts`.

## Références

[global.css](../../app/assets/css/global.css) · [blockColors.module.css](../../app/assets/css/blockColors.module.css) · [Tests](../../tests/components/cssModules.test.ts)
