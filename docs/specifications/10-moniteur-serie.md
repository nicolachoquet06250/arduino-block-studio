---
id: SPEC-10
titre: "SPEC-10 — Messages et moniteur série virtuel"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-10 — Messages et moniteur série virtuel

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

`serial_begin` offre 9600 ou 115200 bauds. `serial_print` prend un message, par défaut « Bonjour Arduino! ». L’interface affiche une console et un bouton Effacer.

### Données et règles métier

Au sketch, `Serial.begin(baud)` et `Serial.println(expression)` sont produits. Chaque occurrence de `{A0}` dans un message devient une expression `String(analogRead(A0))`. Le simulateur remplace `{A0}` par la valeur virtuelle `potValue` et conserve au maximum 250 messages.

### Erreurs et cas limites

Le débit choisi n’affecte pas la console virtuelle ; celle-ci ne communique avec aucun port série physique. Effacer la console n’arrête pas la simulation.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester interpolation `{A0}` et effacement/rotation des lignes (`arduinoCode.test.ts`, `simulator.test.ts`).

## Références

[simulator.ts](../../src/stores/simulator.ts) · [ArduinoSimulator.vue](../../src/components/ArduinoSimulator.vue) · [arduinoCode.ts](../../src/services/arduinoCode.ts)
