---
id: DOC-REDESIGN-FIGMA
titre: Refonte SaaS maquettes Figma
type: documentation
statut: implemente
mise_a_jour: 2026-12-21
---

## Contexte
Refonte graphique SaaS depuis les maquettes Figma, branche feat/saas-nuxt4, PR 112.

## Objectifs
Tokens light/dark, blocs puzzle version A, pages home prix dashboard admin editeur.

## Description
# Refonte SaaS — suivi maquettes Figma

Branche feat/saas-nuxt4, PR #112, main gelee, aucun merge ni deploiement.

## Lot 1 (dd9ca0e)
- Tokens Figma light/dark dans app/assets/css/redesign.css (Inter, Fira Code, brand #00979d, teal #14b8a6, fond sombre #0a0f1e, slate #0f172a, muted #64748b, line #e2e8f0, fond clair #f6f8fb, amber #d97706, 11 couleurs de blocs).
- SaasShell aligne sur ces tokens (dashboard, admin, auth, prix).
- Blocs puzzle version A: encoche haute, languette basse, slot Si vide/rempli a marges egales (12px), lecture seule preservee.
- Tableaux, focus visible, cibles tactiles mobiles, reduced-motion, cartes non imbriquees (ombre supprimee en imbrication).
- Typecheck et build verts dans le codespace avant push.

## Pages verifiees visuellement (mobile, navigateur)
Home dark + light, abonnements, connexion (redirection dashboard), editeur/blocs. Dashboard/admin authentifies non verifies sans compte de test: donnees reelles preservees, aucun compte cree.

## Ecarts honnetes
- Pixel perfect desktop non verifiable dans ce navigateur portrait; comparaison faite sur mobile et tokens.
- Les sections existantes (hero, fonctionnalites, prix, FAQ, footer complet, NuxtLink) sont conservees et restylees, pas reecrites.
- Icones SVG formats et donnees factices de maquette: non ajoutees quand le fonctionnel reel existe deja.

## Contraintes et limites
Main gelee, aucun merge, aucun deploiement, pas de workflows.

## Validation
Typecheck, build, unit, composants, agents, requirements, CI.

## Références
Maquettes Figma SaaS ArduinoBlock Studio Redesign, PR 112.
