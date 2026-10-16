---
id: "SPEC-49"
titre: "SPEC-49 — Téléversement Arduino Uno par USB depuis le navigateur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# SPEC-49 — Téléversement Arduino Uno par USB depuis le navigateur

## Contexte

La conversation partagée demande un transfert direct du firmware compilé vers l'Arduino USB, sans téléchargement intermédiaire. La réponse technique de cette conversation partagée n'est pas accessible ; la présente implémentation repose sur Web Serial, le firmware Intel HEX émis par `cpp-compiler` et le bootloader Optiboot/STK500v1 de l'Arduino Uno R3.

## Objectifs

Détecter les ports série déjà autorisés ; permettre la sélection d'une carte après consentement explicite ; transférer et vérifier le firmware compilé sur une Arduino Uno R3 (ATmega328P / Optiboot à 115200 bauds) ; afficher progrès, confirmation d'installation et erreurs exploitables, sans serveur et sans téléchargement local obligatoire.

## Description

### Accès à la carte

- `navigator.serial.getPorts()` recense **uniquement les ports déjà autorisés** par cet utilisateur et cette origine, à l'ouverture de l'application et aux événements `connect`/`disconnect`. Le navigateur ne permet pas de lire la liste des cartes USB arbitraires sans permission.
- Le bouton **Arduino USB** dans l'en-tête ouvre la modale de compilation. Le bouton **Connecter un Arduino** appelle `requestPort()` directement à partir du clic pour obtenir l'autorisation de l'utilisateur. Les adaptateurs USB-série clones (CH340, FTDI, CP210x) peuvent être proposés par le navigateur ; l'identité affichée est indicative, jamais une preuve.
- Les permissions du navigateur demeurent sous son contrôle ; aucune permission permanente ni clé n'est stockée dans l'application.
- Web Serial exige un navigateur compatible (Chrome/Edge sur ordinateur) et un contexte sécurisé HTTPS ou localhost. Certains appareils mobiles, Safari et Firefox ne proposent pas l'API ; la modale donne alors une explication et maintient le téléchargement `.hex`.

### Source du firmware

- Le téléversement utilise directement `useCompilerStore().result` après une compilation **réussie et validée**.
- Le store conserve une empreinte logique via le **C++ généré à l'instant du build**. Si les blocs ont changé et produisent un autre C++, le bouton de téléversement est désactivé : l'utilisateur doit recompiler.
- Le logiciel reparse chaque enregistrement Intel HEX (checksums inclus), exige une image commençant à `0x0000`, vérifie sa correspondance exacte avec `bin`, puis découpe l'image en pages de 128 octets complétées avec `0xFF`.
- Aucune écriture n'est permise dans la zone de bootloader : mémoire applicative maximale `32256` octets (`0x0000–0x7DFF`). Un firmware provenant d'une autre carte ou dont les métadonnées sont incohérentes est refusé **avant ouverture du port**.

### Transfert Optiboot STK500v1

- Ouverture du port à `115200` bauds, impulsion de réinitialisation par contrôle DTR, tentative de synchronisation STK500v1 `GET_SYNC (0x30)`.
- Lecture de la signature `READ_SIGN (0x75)` : seuls les trois octets `1E 95 0F`, correspondant à l'ATmega328P, autorisent l'écriture. Si le bootloader ne répond pas ou renvoie une autre signature, aucune page n'est écrite.
- Programmation de la mémoire flash : `LOAD_ADDRESS (0x55)` en **adresses de mots AVR**, puis `PROG_PAGE (0x64)`, blocs de 128 octets en mémoire `F`.
- **Vérification complète** : `READ_PAGE (0x74)` pour chaque page écrite ; chaque octet est comparé. Toute divergence produit une erreur avec l'adresse de flash correspondante et interdit l'état « installé ».
- Après vérification, émission de `LEAVE_PROGMODE (0x51)` pour relancer le programme. Le port série est systématiquement libéré, y compris en cas d'échec, refus, déconnexion ou timeout.

### Interface et retour utilisateur

- La modale `CompilationModal.vue` présente la carte sélectionnée, le bouton de connexion et **Téléverser sur l’Arduino**. Il reste désactivé pendant une compilation, si aucune carte n'est autorisée ou si le résultat est absent/périmé.
- Affichage du pourcentage de transfert, des étapes de synchronisation, d'écriture et de relecture, ainsi que des journaux d'erreur. Le bouton de téléchargement `.hex` est maintenu comme alternative.
- Un utilisateur doit explicitement demander le téléversement. **Le branchement USB seul ne démarre jamais la programmation.** Le transfert écrase le firmware applicatif déjà présent.
- Le moniteur série Arduino IDE ou tout autre processus maintenant le port ouvert doit être fermé avant téléversement.

### Validation et traçabilité

- `tests/unit/unoSerial.test.ts` : framing STK500v1, signature, pages, écriture, vérification, erreurs, fermeture.
- `tests/unit/usbUploader.test.ts` : permissions, connexion/déconnexion, firmware récent, progression et blocages.
- `tests/components/usbUploader.test.ts` : indicateur, modale, boutons, messages et état.
- `tests/e2e/usbUpload.spec.ts` : compilation du vrai Blink dans Chromium, suivie d'un **port série simulé** représentant Optiboot, refus d'une autre signature et protections contre un firmware périmé.

## Contraintes et limites

Les tests GitHub Actions n'ont **pas accès à une carte physique** : ils prouvent la conformité des échanges au protocole STK500v1 contre un simulateur, mais ne certifient pas encore les timings et pilotes d'une Arduino Uno réelle. Prévoir un test manuel sur Arduino Uno R3 officielle et clone compatible.

Le protocole implémenté est celui d'**Optiboot à 115200 bauds** et de l'ATmega328P. Les anciens bootloaders à 57600 bauds, les cartes Mega/Nano, ESP32, cartes avec bootloader différent ou Uno R4 ne sont pas prises en charge. La reconnaissance VID/PID USB est indicative ; la signature du bootloader est le garde-fou technique. Il ne s'agit pas d'une prise de contrôle USB automatique ni d'un protocole HID/WebUSB générique.

Il faut un navigateur autorisant `navigator.serial`, un pilote USB-série fonctionnel, un câble de données USB et un bootloader intact. Lorsque l'API est absente, le téléchargement HEX reste accessible.

## Validation

Exécuter `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:requirements:check`, `npm run test:coverage`, `npm run build` et `npm run test:e2e`. Le job GitHub Actions Playwright exporte également l'artefact HTML. Réaliser **séparément** une validation manuelle sur vraie Arduino Uno avant d'annoncer la compatibilité matérielle vérifiée.

## Références

[Web Serial (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [Arduino Uno Optiboot STK500](https://github.com/arduino/ArduinoCore-avr/blob/master/bootloaders/optiboot/stk500.h) · [Optiboot — protocole](https://github.com/Optiboot/optiboot/blob/master/Wiki/HowOptibootWorks.md) · [Implémentation](../../src/services/unoSerial.ts) · [SPEC-48](48-compilation-arduino-wasm.md) · [Exigences](../exigences-tests/README.md)
