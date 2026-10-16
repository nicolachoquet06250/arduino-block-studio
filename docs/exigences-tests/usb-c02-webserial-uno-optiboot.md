---
id: "USB-C02"
titre: "Exigence de test — component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port

## Contexte

ArduinoBlock Studio utilise l'API Web Serial du navigateur pour téléverser sur Arduino Uno R3 un firmware réellement compilé, à travers le bootloader Optiboot compatible STK500v1. Les connexions et opérations doivent être sûres, vérifiables et explicites.

## Objectifs

Vérifier le scénario **USB-C02** : component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port.

## Description

### Comportement vérifié

Le test confirme : **component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port**.

### Test automatisé lié

- Fichier de test : [`tests/components/usbUploader.test.ts`](../../tests/components/usbUploader.test.ts)
- Nom / identification : `component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port`
- Identifiant : `USB-C02`
- Préconditions : Store Pinia et composants Vue isolés avec port Web Serial simulé.
- Résultat attendu : le transfert réel ne commence jamais sans carte autorisée, firmware valide et action utilisateur. Les réponses et erreurs du protocole restent observables.

### Traçabilité

Cette exigence est associée à [SPEC-49](../specifications/49-televersement-usb-arduino-uno.md).

## Contraintes et limites

Les tests logiciels utilisent un faux port STK500v1 pour ne jamais programmer une vraie carte par CI. L'intégration est ciblée sur la carte Arduino Uno R3 avec ATmega328P et bootloader Optiboot 115200 bauds. Sur une carte réelle, disponibilité du pilote USB-série, droits du navigateur et fonctionnement du bootloader restent à vérifier.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check`, `npm run typecheck` et `npm run test:coverage`. Les E2E Chromium s'exécutent dans GitHub Actions avec le rapport HTML.

## Références

[SPEC-49](../specifications/49-televersement-usb-arduino-uno.md) · [Fichier de test](../../tests/components/usbUploader.test.ts) · [Registre](README.md)
