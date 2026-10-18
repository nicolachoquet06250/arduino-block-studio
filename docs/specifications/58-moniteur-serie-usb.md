---
id: "SPEC-58"
titre: "SPEC-58 — Moniteur série USB réel"
type: "specification"
statut: "en cours"
mise_a_jour: "2026-10-18"
---

# Moniteur série USB réel

## Contexte

Le téléversement Optiboot et la console virtuelle ne doivent pas être confondus avec le moniteur série matériel.

## Objectifs

Ouvrir un port série autorisé, recevoir des lignes et envoyer des commandes au programme installé. Éviter toute ouverture concurrente avec le téléversement.

## Description

Onglet « Série USB » dans l'inspecteur existant, sélection d'un port préalablement autorisé, débit configurable, flux de lecture continu, journal borné, messages entrants/sortants datés, commande avec fin de ligne configurable, fermeture explicite et arrêt en cas d'erreur/déconnexion.

## Contraintes et limites

Fonctionne sous Web Serial (Chromium et contexte sécurisé). Les tests avec des ports simulés ne prouvent pas les timings d'une carte physique.

## Validation

Tests unitaires du tampon et des ressources USB ; test composant du panneau ; CI et Playwright.

## Références

[Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [USB existant](../../src/stores/usbUploader.ts)
