---
id: TECH-SIMULATION
titre: "Moteur de simulation et cycle de vie"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Moteur de simulation et cycle de vie

## Contexte

Simulation pédagogique de périphériques virtuels, pilotée par des blocs.

## Objectifs

Expliquer l’ordonnancement, la gestion des délais et l’état affiché.

## Description

### Démarrage

`useSimulationClock.start()` arrête une exécution précédente, exécute à l’initialisation les enfants des blocs racines `setup`, puis construit le cycle à partir des enfants `loop` et des autres blocs racines. L’aplatissement est récursif et pré-ordre.

Un `setTimeout` déclenche la première instruction immédiatement ; après chaque instruction ordinaire, le cycle attend 250 ms. Un bloc `delay` reporte l’étape suivante selon `ms` (borné à `0..60000`). La séquence reprend au début en fin de liste ; vide, elle retente après 100 ms.

### Arrêt et modifications

`stop()` annule le timeout, marque `running=false`, journalise l’arrêt s’il était en cours, puis remet à zéro LED, servo et matrice. Une observation profonde des blocs redémarre la simulation si le programme est modifié. `onScopeDispose` nettoie la temporisation à la destruction du composable.

### Évaluation arithmétique

Le simulateur résout récursivement les `FieldOperation` (addition, soustraction, multiplication, division et modulo), y compris les variables/constantes déclarées. Une division ou un modulo par zéro retourne zéro. Le modulo entier tronque ses deux opérandes. Les calculs sont utilisés par les conditions et les valeurs de périphériques.

### Périphériques

Le store `simulator` reconnaît `digital_write` sur broches 13 et 9, `analog_write` sur 9, `serial_print` (`{A0}`), `servo_write`, `matrix_draw`, `matrix_custom`. `potValue` commence à 512. Les messages série sont limités à 250 lignes. `reset()` ne vide pas la console, ne réinitialise pas le potentiomètre et ne modifie pas les blocs.

### Appels et retours de fonctions

Les appels entrent dans un nouveau cadre d'exécution avec les valeurs des paramètres évaluées au moment de l'appel. Les références `FieldParameterReference` utilisent la portée de paramètres courante, qui est libérée lorsque le corps se termine ou rencontre un bloc Return. Les appels depuis Setup restent immédiats ; les fonctions atteintes par la boucle utilisent les frames de l'horloge et leurs délais. La profondeur maximale est bornée à 16.

## Contraintes et limites

Ce n’est pas un émulateur Arduino, ni une exécution du C++ produit. `pin_mode`, `serial_begin` et d’autres instructions non reconnues n’ont pas d’effet simulé direct. Les changements de programme pendant la simulation redémarrent le cycle.

## Validation

[simulator.test.ts](../../tests/unit/simulator.test.ts) valide les sorties et l’état ; aucun test intégré de précision temporelle de l’horloge n’est attesté dans cette suite.

## Références

[Horloge](../../src/composables/useSimulationClock.ts) · [Store](../../src/stores/simulator.ts) · [Vue périphériques](../../src/components/ArduinoSimulator.vue)
