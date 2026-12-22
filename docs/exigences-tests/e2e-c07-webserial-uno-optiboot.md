---
id: "E2E-C07"
titre: "Exigence de test — wrong MCU signature is rejected without claiming a successful flash"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — wrong MCU signature is rejected without claiming a successful flash

## Contexte

ArduinoBlock Studio utilise l'API Web Serial du navigateur pour téléverser sur Arduino Uno R3 un firmware réellement compilé, à travers le bootloader Optiboot compatible STK500v1. Les connexions et opérations doivent être sûres, vérifiables et explicites.

## Objectifs

Vérifier le scénario **E2E-C07** : wrong MCU signature is rejected without claiming a successful flash.

## Description

### Comportement vérifié

Le test confirme : **wrong MCU signature is rejected without claiming a successful flash**.

### Test automatisé lié

- Fichier de test : [`tests/e2e/usbUpload.spec.ts`](../../tests/e2e/usbUpload.spec.ts)
- Nom / identification : `wrong MCU signature is rejected without claiming a successful flash`
- Identifiant : `E2E-C07`
- Préconditions : Chromium connecté avec accès à la compilation et utilisant un port série simulé, jamais une carte physique.
- Résultat attendu : le transfert réel ne commence jamais sans carte autorisée, firmware valide et action utilisateur. Les réponses et erreurs du protocole restent observables.

### Traçabilité

Cette exigence est associée à [SPEC-49](../specifications/49-televersement-usb-arduino-uno.md).

## Contraintes et limites

Les tests logiciels utilisent un faux port STK500v1 pour ne jamais programmer une vraie carte par CI. L'intégration est ciblée sur la carte Arduino Uno R3 avec ATmega328P et bootloader Optiboot 115200 bauds. Sur une carte réelle, disponibilité du pilote USB-série, droits du navigateur et fonctionnement du bootloader restent à vérifier.

## Validation

Exécuter `npm run test:e2e`, puis `npm run test:requirements:check`, `npm run typecheck` et `npm run test:coverage`. Les E2E Chromium s'exécutent dans GitHub Actions avec le rapport HTML.

## Références

[SPEC-49](../specifications/49-televersement-usb-arduino-uno.md) · [Fichier de test](../../tests/e2e/usbUpload.spec.ts) · [Registre](README.md)
