---
id: "SPEC-44"
titre: "SPEC-44 — Bloc Param utilisé en valeur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-44 — Bloc Param utilisé en valeur

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre bloc param utilisé en valeur de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le bloc Param peut être glissé depuis la palette, sa déclaration ou son bloc en mode Utilisation dans un champ de valeur, clé ou index compatible à l'intérieur de sa fonction, y compris dans un opérande d'expression arithmétique et la valeur du bloc Return. Le dépôt passe implicitement en Utilisation et affiche un `select` avec tous les paramètres déclarés de la fonction courante.

### Données et règles métier

Le dépôt crée une référence structurée `{kind:'parameter',functionId,parameterId}` ; son mode Utilisation est verrouillé mais le paramètre sélectionné peut être changé via le menu déroulant. La portée est locale à sa fonction et le bloc source n'est jamais déplacé. La génération convertit chaque référence interne en **nom du paramètre défini dans le blueprint**, y compris dans `return`, les calculs imbriqués, les conditions, les champs Arduino et les arguments d'appels ; la simulation résout la valeur de l'argument actif. Les noms peuvent donc changer sans reconstruire les références.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

### Validation stricte des types (SPEC-46)

Le sélecteur de paramètres d'une expression est filtré sur le type attendu par la destination (Return, variable, constante ou argument imbriqué) ; une référence de Param d'un autre type est refusée côté store, même sans interface.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
