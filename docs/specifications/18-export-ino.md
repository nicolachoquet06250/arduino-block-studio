---
id: SPEC-18
titre: "SPEC-18 — Copier et télécharger le sketch `.ino`"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-18 — Copier et télécharger le sketch `.ino`

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

En démo, le code reste visible et les lignes renvoient aux blocs. Les boutons de copie et de téléchargement sont absents. La sélection, le menu contextuel, la copie, la coupe et le glisser-déposer du texte sont bloqués dans cet aperçu. Le composable refuse aussi les appels directs.

Avec un compte, l’onglet Code propose « Copier » et « Télécharger .ino ». Le composable `useCodeExport()` écrit le code généré au presse-papier ou construit un Blob puis déclenche un téléchargement local nommé `sketch_arduino.ino`.

### Données et règles métier

La copie est asynchrone via `navigator.clipboard.writeText(code)` ; le téléchargement utilise `URL.createObjectURL`, un lien temporaire cliqué puis supprimé, et `URL.revokeObjectURL` dans un bloc `finally`.

### Erreurs et cas limites

En cas de refus d’accès au clipboard, un toast d’erreur apparaît ; le navigateur doit prendre en charge Blob et object URLs. Aucun transfert à la carte n’est possible.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester manuellement la copie (contexte sécurisé) et le contenu du fichier téléchargé ; `CodePanel.vue` réutilise toujours la même valeur calculée.

## Références

[useCodeExport.ts](../../app/composables/useCodeExport.ts) · [CodePanel.vue](../../app/components/CodePanel.vue)
