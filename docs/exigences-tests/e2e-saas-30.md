---
id: "E2E-SAAS-30"
titre: "Exigence de test — canal vocal optionnel en fenêtre séparée, carrés initiales, parole entourée, refus hors session, fermeture à la désactivation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — canal vocal optionnel en fenêtre séparée, carrés initiales, parole entourée, refus hors session, fermeture à la désactivation

## Contexte

SPEC-82 : canal vocal de classe strictement optionnel, fenêtre séparée, carrés initiales aux couleurs des blocs, contour blanc gras quand on parle, aucun enregistrement.

## Objectifs

Vérifier le comportement décrit par le cas de test associé, y compris les refus serveur et l'absence d'accès micro sans clic explicite.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/voiceChannel.spec.ts`](../../tests/e2e/voiceChannel.spec.ts)
- Nom / identification : `E2E-SAAS-30: canal vocal optionnel en fenêtre séparée, carrés initiales, parole entourée, refus hors session, fermeture à la désactivation`
- Sur ordinateur et tablette, l’enseignant suit le lien « Ma classe » du menu latéral. Sur téléphone, il utilise le raccourci de la barre inférieure.
- Le lien pointe vers `/dashboard/classe` et indique la page active. Après rechargement, la même page reste sélectionnée et l’enseignant peut désactiver la session sans nouvelle navigation.
- Le test vérifie les refus hors session, l’accès au microphone sur demande, les indicateurs de parole et la fermeture du canal à la désactivation. Chaque format conserve sa propre capture dans le répertoire de résultats Playwright.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), médias simulés en e2e (oscillateur WebAudio), aucune donnée réelle, aucun enregistrement audio.

## Validation

Suites Vitest unitaires/composants, build puis Playwright pour l'e2e, sur le fichier associé.

## Références

[SPEC-82](../specifications/82-canal-vocal-classe.md) · [ADR-0039](../adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md) · [Index des exigences](README.md)
