---
id: "IO-C01"
titre: "Exigence de test — component: simulated I/O controls present digital, serial and buzzer states"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — component: simulated I/O controls present digital, serial and buzzer states

## Contexte

Les trois premiers modules du bloc « Composants Externes Connectés » correspondent aux entrées numériques simulées, au port série entrant et à l'état du buzzer.

## Objectifs

Garantir une présentation distincte et lisible des trois modules sans régression des interactions Pinia ou de leur accessibilité.

## Description

### Exigence et résultat attendu

Le composant possède trois sections identifiables : `digital`, `serial` et `buzzer`. Les boutons D2/D3 exposent `aria-pressed` et affichent correctement LOW/HIGH. La saisie série reste envoyable par formulaire. La fréquence et la broche du buzzer sont mises à jour réactivement.

### Réalisation automatisée

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: simulated I/O controls present digital, serial and buzzer states`
- Identifiant : `IO-C01`
- Niveau : Vitest / Vue Test Utils
- Préconditions : store Pinia isolé
- Résultat attendu : contrôles présents, état numérique mis à jour, réception série correcte et fréquence du buzzer visible

### Traçabilité

[Spécification SPEC-50](../specifications/50-blocs-avances-arduino.md).

## Contraintes et limites

La fréquence affichée ne constitue pas une restitution audio réelle. L'interface conserve un défilement naturel sur les petits écrans et ne modifie pas les autres composants externes.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et Playwright.

## Références

[Simulateur](../../src/components/ArduinoSimulator.vue) · [Test](../../tests/components/interactions.test.ts) · [Spécification](../specifications/50-blocs-avances-arduino.md) · [Registre](README.md)
