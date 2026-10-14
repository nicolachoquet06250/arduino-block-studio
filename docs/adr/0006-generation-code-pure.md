---
id: ADR-0006
titre: "ADR-0006 — Service indépendant pour la génération C++"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0006 — Service indépendant pour la génération C++

## Contexte

L’export doit dépendre exclusivement des blocs, non du DOM ou du simulateur.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Implémenter `generateArduinoCode(blocks)` dans un service TypeScript pur, consommé par une propriété calculée de `CodePanel.vue`.

### Conséquences

Rendu du sketch prévisible ; tests unitaires ; includes, déclarations et initialisations sont inférés des blocs.

### Autres options

Aucune compilation C++ ni validation de carte Arduino ne se produit dans le navigateur.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Tester les 7 cas de `arduinoCode.test.ts` et vérifier la compilation sur une chaîne Arduino distincte.

## Références

[Service](../../src/services/arduinoCode.ts) · [Panneau](../../src/components/CodePanel.vue)
