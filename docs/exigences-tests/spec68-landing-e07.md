---
id: "SPEC68-LANDING-E07"
titre: "Exigence de test — E2E-LAND-07"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-07

## Contexte

Demande Nicolas 2026-12-20 : en mode mobile sur la home, placer le toggle
de thème couleur dans le menu burger et adapter la largeur de la vignette
profil pour que rien ne dépasse horizontalement, pseudo en ellipsis à
l'intérieur.

## Objectifs

Vérifier le comportement défini par SPEC-68 dans un vrai navigateur, avec
un pseudo volontairement très long (session simulée par interception de
`/api/auth/session`, aucune donnée réelle).

## Description

Le test combine un nom affiché long et un suffixe d’établissement de 40 caractères sans espace. À 320, 390, 801, 960 et 1101 px, le bouton de déconnexion doit rester entièrement dans la vignette et le pied de page doit pouvoir couper le nom sans provoquer de défilement horizontal.

Aucun
débordement horizontal (`scrollWidth` du document et du body ≤ largeur du
viewport), vignette entièrement dans l'écran et ≤ 280 px, pseudo
réellement tronqué (`scrollWidth > clientWidth`, `text-overflow:
ellipsis`, `nowrap`, `overflow: hidden`), déconnexion visible ≥ 44 px et
dans l'écran. À 390 et 320 px : toggle desktop masqué, toggle mobile
masqué menu fermé puis visible et fonctionnel dans le burger ouvert
(Sombre → `data-theme="dark"`, Clair → `light`, Système → `system`),
toujours sans débordement. À 1440 px : desktop inchangé (toggle dans
l'en-tête, absent de la navigation). Déconnexion cliquée à 320 px :
navigation vers `/connexion?deconnecte=1`.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-07: mobile theme toggle in the burger menu and long pseudo ellipsised inside the chip`
- Identifiant : `SPEC68-LANDING-E07`

## Contraintes et limites

Session et déconnexion simulées par interception réseau ; le parcours
d'authentification réel reste couvert par les specs SaaS connectées.

## Validation

Exécuter le test lié (build + Playwright) et
`npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [COMP-LANDING-12](comp-landing-12.md) · [Registre](README.md)
