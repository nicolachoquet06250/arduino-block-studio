---
id: "USB-U13"
titre: "Exigence de test — USB-U13: upload is forbidden before compilation and when the workspace changed afterwards"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — USB-U13: upload is forbidden before compilation and when the workspace changed afterwards

## Contexte

ArduinoBlock Studio utilise l'API Web Serial du navigateur pour téléverser sur Arduino Uno R3 un firmware réellement compilé, à travers le bootloader Optiboot compatible STK500v1. Les connexions et opérations doivent être sûres, vérifiables et explicites.

## Objectifs

Vérifier le scénario **USB-U13** : USB-U13: upload is forbidden before compilation and when the workspace changed afterwards.

## Description

### Comportement vérifié

Le test confirme : **USB-U13: upload is forbidden before compilation and when the workspace changed afterwards**.

### Test automatisé lié

- Fichier de test : [`tests/unit/usbUploader.test.ts`](../../tests/unit/usbUploader.test.ts)
- Nom / identification : `USB-U13: upload is forbidden before compilation and when the workspace changed afterwards`
- Identifiant : `USB-U13`
- Préconditions : Protocole STK500v1 et/ou permission Web Serial simulés de manière déterministe.
- Résultat attendu : le transfert réel ne commence jamais sans carte autorisée, firmware valide et action utilisateur. Les réponses et erreurs du protocole restent observables.

### Traçabilité

Cette exigence est associée à [SPEC-49](../specifications/49-televersement-usb-arduino-uno.md).

## Contraintes et limites

Les tests logiciels utilisent un faux port STK500v1 pour ne jamais programmer une vraie carte par CI. L'intégration est ciblée sur la carte Arduino Uno R3 avec ATmega328P et bootloader Optiboot 115200 bauds. Sur une carte réelle, disponibilité du pilote USB-série, droits du navigateur et fonctionnement du bootloader restent à vérifier.

## Validation

Exécuter `npm run test:unit`, puis `npm run test:requirements:check`, `npm run typecheck` et `npm run test:coverage`. Les E2E Chromium s'exécutent dans GitHub Actions avec le rapport HTML.

## Références

[SPEC-49](../specifications/49-televersement-usb-arduino-uno.md) · [Fichier de test](../../tests/unit/usbUploader.test.ts) · [Registre](README.md)
