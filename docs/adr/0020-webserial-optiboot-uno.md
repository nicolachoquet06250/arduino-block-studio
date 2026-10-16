---
id: "ADR-0020"
titre: "ADR-0020 — Programmation sécurisée de l'Arduino Uno par Web Serial et Optiboot"
type: adr
statut: adopté
mise_a_jour: 2026-10-16
---

# ADR-0020 — Programmation sécurisée de l'Arduino Uno par Web Serial et Optiboot

## Contexte

La compilation AVR WebAssembly fonctionne dans le navigateur, mais nécessitait auparavant un outil extérieur pour écrire le firmware Intel HEX sur la carte USB.

## Objectifs

Utiliser les API intégrées des navigateurs Chromium en HTTPS sans serveur ni binaire natif local, avec une interaction explicitement consentie et une validation stricte du matériel et du firmware.

## Description

### Décision

Adopter Web Serial pour accéder au port USB-série après `requestPort()` ; implémenter en TypeScript le sous-ensemble STK500v1 d'Optiboot (reset DTR, sync, signature, load address, prog page, read page, leave). Programmer uniquement les pages de flash de l'application, vérifier chaque page relue, puis rendre le port au navigateur.

### Justification

La carte Uno R3 utilise un convertisseur USB-série vers le bootloader Optiboot. WebUSB brut ne fournit pas un chemin universel pour la famille Uno/CH340. STK500v1 est le protocole implémenté par le bootloader officiel. La vérification ATmega328P avant écriture évite de modifier une autre famille de cartes par erreur. Le contrôle de validité est ajouté au store plutôt qu'à un bouton seulement.

### Alternatives écartées

Téléchargement HEX + Arduino IDE reste une solution de repli, mais ne répond pas au transfert direct. `avrdude` en serveur ou un agent natif échouent à la contrainte « depuis l'app web sans installation auxiliaire ». Un simple USB VID/PID est insuffisant pour identifier un bootloader.

### Conséquences

Web Serial requiert le consentement du navigateur. La communication est exclusivement limitée à Uno R3 / ATmega328P avec Optiboot 115200. La disponibilité d'un port autorisé est observée, mais le branchement ne déclenche pas de flash.

## Contraintes et limites

Certains navigateurs et mobiles ne proposent pas Web Serial ; les outils qui occupent déjà le port peuvent faire échouer son ouverture. L'E2E utilise un port émulé ; seul un essai sur carte réelle validera définitivement le protocole dans les conditions USB réelles.

## Validation

Tests `tests/unit/unoSerial.test.ts`, `tests/unit/usbUploader.test.ts`, `tests/components/usbUploader.test.ts`, `tests/e2e/usbUpload.spec.ts`, puis CI TypeScript/Vitest/Playwright. Vérification physique séparée requise.

## Références

[SPEC-49](../specifications/49-televersement-usb-arduino-uno.md) · [Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [Optiboot](https://github.com/Optiboot/optiboot/blob/master/Wiki/HowOptibootWorks.md)
