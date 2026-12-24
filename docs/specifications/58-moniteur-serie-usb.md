---
id: "SPEC-58"
titre: "SPEC-58 — Moniteur série USB réel"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Moniteur série USB réel

## Contexte

Le téléversement Optiboot et la console virtuelle ne doivent pas être confondus avec le moniteur série matériel.

## Objectifs

Ouvrir un port série autorisé, recevoir des lignes et envoyer des commandes au programme installé. Éviter toute ouverture concurrente avec le téléversement.

## Description

L’onglet « Série USB » nécessite une session vérifiée, dès le plan Découverte. En démo, [RightSidebar](../../app/components/RightSidebar.vue) masque les deux onglets série et ramène un onglet matériel actif sur le code. La console virtuelle du simulateur reste disponible sans port physique. Voir [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md).

Onglet « Série USB » dans l'inspecteur existant, sélection d'un port préalablement autorisé, débit configurable, flux de lecture continu, journal borné, messages entrants/sortants datés, commande avec fin de ligne configurable, fermeture explicite et arrêt en cas d'erreur/déconnexion.

## Contraintes et limites

Fonctionne sous Web Serial (Chromium et contexte sécurisé). Les tests avec des ports simulés ne prouvent pas les timings d'une carte physique.

## Validation

Vérifier [le mode démo](../../tests/components/editorDemo.test.ts) puis contrôler la présence de l’onglet avec un compte Découverte.

Tests unitaires du décodage fragmenté UTF-8, de la limitation mémoire et de l'exclusion du téléversement ; test composant de la navigation vers l'onglet. Contrôler la CI et Playwright avant fusion. Vérification matérielle à effectuer séparément.

## Références

[Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [USB existant](../../app/stores/usbUploader.ts)
