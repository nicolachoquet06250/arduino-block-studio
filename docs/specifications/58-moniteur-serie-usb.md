---
id: "SPEC-58"
titre: "SPEC-58 — Moniteur série USB réel"
type: "specification"
statut: "implémenté"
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

Tests unitaires du décodage fragmenté UTF-8, de la limitation mémoire et de l'exclusion du téléversement ; test composant de la navigation vers l'onglet. Contrôler la CI et Playwright avant fusion. Vérification matérielle à effectuer séparément.

## Références

[Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [USB existant](../../src/stores/usbUploader.ts)
