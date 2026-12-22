---
id: DOC-REDESIGN-FIGMA
titre: Refonte SaaS maquettes Figma
type: documentation
statut: implemente
mise_a_jour: 2026-12-22
---

## Contexte
Refonte graphique SaaS depuis les maquettes Figma, branche feat/saas-nuxt4, PR 112.

## Objectifs
Tokens light/dark, blocs puzzle version A, pages home prix dashboard admin editeur.

## Description
# Refonte SaaS — suivi maquettes Figma

Branche feat/saas-nuxt4, PR #112, main gelee, aucun merge ni deploiement.

### Lot 1 (dd9ca0e)
- Tokens Figma light/dark dans app/assets/css/redesign.css (Inter, Fira Code, brand #00979d, teal #14b8a6, fond sombre #0a0f1e, slate #0f172a, muted #64748b, line #e2e8f0, fond clair #f6f8fb, amber #d97706, 11 couleurs de blocs).
- SaasShell aligne sur ces tokens (dashboard, admin, auth, prix).
- Blocs puzzle version A: encoche haute, languette basse, slot Si vide/rempli a marges egales (12px), lecture seule preservee.
- Tableaux, focus visible, cibles tactiles mobiles, reduced-motion, cartes non imbriquees (ombre supprimee en imbrication).
- Typecheck et build verts dans le codespace avant push.

### Contrôles du lot 1 sur mobile
Home dark + light, abonnements, connexion (redirection dashboard), editeur/blocs. Dashboard/admin authentifies non verifies sans compte de test: donnees reelles preservees, aucun compte cree.

### Limites du lot 1
- Pixel perfect desktop non verifiable dans ce navigateur portrait; comparaison faite sur mobile et tokens.
- Les sections existantes (hero, fonctionnalites, prix, FAQ, footer complet, NuxtLink) sont conservees et restylees, pas reecrites.
- Icones SVG formats et donnees factices de maquette: non ajoutees quand le fonctionnel reel existe deja.

### Accueil et navigation sur `feat/figma-pixel-perfect`

Le travail part de `feat/saas-nuxt4` à la révision `250217e`. Les parties gauches des captures de référence [ordinateur](docs/redesign-paires/home-desktop-light.png) et [mobile](docs/redesign-paires/home-mobile-light.png) montrent l’accueil en thème clair.

- [Accueil](app/pages/index.vue) et [tarifs](app/components/landing/PricingSection.vue) reprennent la composition des deux captures. Les polices Inter et Fira Code sont servies localement. Les icônes de formats sont en SVG.
- Les cartes et le tableau affichent les prix, quotas et droits du catalogue. La FAQ conserve la question sur le prorata. Les cinq réponses sont visibles sur l’accueil. La page des abonnements propose un accordéon exclusif.
- Les [espaces connectés](app/components/saas/SaasShell.vue) suivent le thème choisi, y compris si le système utilise l’autre thème. Le pied de page reste accessible au-dessus de la barre mobile.
- Dans [le tableau de bord](app/pages/dashboard.vue) et [l’administration](app/pages/admin.vue), le mobile reprend les entrées autorisées du menu latéral. La section admin active suit l’URL. Les graphiques et l’export CSV de la vue d’ensemble utilisent les indicateurs du serveur.

## Contraintes et limites
La branche principale reste gelée. Le dépôt ne contient que les deux captures de l’accueil. La comparaison avec les calques Figma, les variantes sombres et les autres écrans reste à faire.

La marque garde les dimensions partagées de SPEC-91. L’accueil omet la promesse « Sans compte » conformément à SPEC-68. Les captures de l’éditeur et les données commerciales restent celles du produit. Ces écarts modifient notamment la hauteur des sections tarifs et FAQ.

## Validation
Vérifier la compilation Nuxt, les tests Vitest, les exigences et les règles du dépôt. Les parcours [landing](tests/e2e/landing.spec.ts) et [SaaS](tests/e2e/saasSmoke.spec.ts) vérifient notamment les largeurs intermédiaires, le menu, les thèmes, les liens du pied de page, le changement de période et les droits des comptes de démonstration.

## Références
Maquettes Figma SaaS ArduinoBlock Studio Redesign, PR 112.
