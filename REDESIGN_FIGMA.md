---
id: DOC-REDESIGN-FIGMA
titre: Refonte SaaS maquettes Figma
type: documentation
statut: implemente
mise_a_jour: 2026-12-22
---

# ArduinoBlock Studio — suivi de la refonte Figma

## Contexte

La branche `feat/figma-pixel-perfect` part de `feat/saas-nuxt4` à la révision `250217e`. La branche principale reste gelée. Le travail utilise les huit pages du [fichier de conception](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3/Maquettes-SaaS-ArduinoBlock-Studio-Redesign).

## Objectifs

Adapter les vues existantes à la maquette sur ordinateur et téléphone dans les thèmes clair, sombre et système. Conserver les liens directs, les autorisations, les données du compte et les opérations disponibles dans le produit.

## Description

| Page Figma claire / sombre | Écrans du produit | Comportement |
| --- | --- | --- |
| `0:1` / `14:3939` | [Accueil](app/pages/index.vue), [abonnements](app/pages/abonnements.vue), [documentation](app/pages/docs/[[...slug]].vue) | Sélecteur de thème, présentation des blocs et du câblage, prix mensuels et annuels, FAQ, recherche et sommaire |
| `1:4` / `14:182` | [Espace client](app/pages/dashboard.vue) | Vue d’ensemble, projets, classe, profil, abonnement, changement d’offre, factures, sécurité, préférences et assistance |
| `1:5` / `14:1876` | [Administration](app/pages/admin.vue) | Indicateurs, clients, paiements, plans, promotions, fonctionnalités, projets, modération, rôles, audit, paramètres et confirmation des actions sensibles |
| `13:2` / `14:4421` | [Éditeur](app/pages/editor.vue) | Blocs et emboîtements, recherche de blocs et de bibliothèques, palette repliable et panneaux mobiles |

### Vérification des écrans

Les 25 vues principales ont une référence en clair et sombre pour chaque largeur de 1 440 et 390 px. Les variantes annuelles à 760 px et les exemples de blocs à 1 440 px sont des extraits de composants. Ils se comparent sur leurs contrôles et les blocs communs. Les textes, le nombre de projets, les historiques et les états de compte restent variables.

En recherche de blocs, la saisie non vide affiche la palette, le résumé du programme actuel et les bibliothèques Arduino activables. Le canevas reste monté. La fermeture et le glisser-déposer rendent l’éditeur complet. Hors recherche, l’utilisateur conserve les outils de simulation, de câblage et de code.

### Correspondances vérifiées

Les dimensions sont en pixels CSS. Les mesures proviennent du rendu Chromium de Nuxt. Le bandeau de navigation du prototype et les cadres d’annotation sont exclus.

| Repère | Référence | Mesure ou contrôle |
| --- | --- | --- |
| Accueil clair à 1 440 px | `3:2` | En-tête 88, introduction 1 075, fonctionnalités 350, câblage 658, pied de page 113 |
| Accueil sombre à 1 440 px | `14:3940` | Fond `#0a0f1e`, fonctionnalités `#0b1220` sur 366, cartes `#141e33` |
| Accueil à 390 px | `3:304` / `14:4241` | En-tête 140, marges de 24, introduction 689, pied de page 188 |
| Documentation | `97:320` / `97:398` | En-tête 76, début du lecteur à 116, sommaire de 380, article à 444, espace de 24 entre les deux |
| Tarifs mensuels | `3:89` / `3:342` / `14:4026` / `14:4279` | Section de 2 134 px sur ordinateur et 3 369 px sur mobile avec le catalogue de démo et les quatre réponses visibles |
| Documentation mobile | `97:360` / `97:438` | En-tête de 93 px, sommaire de 702 px si le viewport le permet, article à 835 px puis pied de page à 1 432 px dans la vue de référence |
| Client | `4:2` / `14:183` | En-tête 136 et menu 264 sur ordinateur. Largeur de contenu 358 à 390. Les rangées de projets de la vue d’ensemble ont un pas de 101 px. La grille des projets débute à 487 px sur ordinateur et la liste à 496 px sur mobile |
| Administration | `5:2` / `14:1877` | Bandeau de 51 sur ordinateur et 33 sur mobile. Les 14 sections accessibles au propriétaire incluent les pages légales existantes |
| Éditeur | `6:5` / `14:4425`, `97:476` / `97:583` | En recherche, palette de 340 × 487 px à (32, 106) sur ordinateur et de 358 × 487 px à (16, 68) sur mobile. Programme et bibliothèques visibles ensemble |

### Historique

Les premières étapes ont utilisé les captures [ordinateur](docs/redesign-paires/home-desktop-light.png) et [mobile](docs/redesign-paires/home-mobile-light.png) de l’accueil clair.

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

## Contraintes et limites

La collecte REST de `figma-pixel-perfect` et les téléchargements de ressources Figma ont renvoyé un refus HTTP 403. Les calques, styles, interactions et captures de référence ont été consultés par le connecteur Figma. Les images du produit et les pictogrammes disponibles dans le dépôt sont réutilisés. La comparaison des rendus et des styles ne constitue pas une certification pixel par pixel.

- La marque garde les dimensions partagées de SPEC-91. Les en-têtes gardent la déconnexion et les raccourcis utiles. Le menu mobile donne accès aux destinations autorisées.
- L’accueil conserve les liens de démonstration et la page des abonnements. Les textes « Sans compte » et le bandeau « Éditeur gratuit » retirés à la demande du projet restent absents, y compris dans la variante sombre.
- Les cartes et le tableau suivent le catalogue de prix, les plafonds, la disponibilité de l’essai et les droits. La FAQ regroupe les précisions sur le prorata et le changement de plan. La hauteur reste libre quand les droits ou le texte changent.
- Sur ordinateur, les deux retraits spécifiques à l’accueil sombre représentent 186 px dans la maquette. La présentation de l’offre annuelle est celle du produit, tandis que Figma fournit un récapitulatif des montants.
- La documentation garde les liens vers l’index Markdown. Les réponses et sources visibles dépendent de la requête, du navigateur et des préférences du compte.
- Le revenu mensuel récurrent est une valeur instantanée. Le graphique chronologique représente les encaissements nets, calculables à partir des factures et avoirs disponibles.

## Validation

Les tests [accueil](tests/e2e/landing.spec.ts), [documentation](tests/e2e/docs.spec.ts) et [SaaS](tests/e2e/saasSmoke.spec.ts) s’exécutent sur la version compilée avec les comptes locaux de démonstration. Les tests de l’éditeur couvrent les interactions souris et tactiles. Les contrôles automatisés ne déclenchent aucun paiement réel.

## Références

[Couleurs et typographie](app/assets/css/redesign.css) · [Navigation des comptes](app/components/saas/SaasShell.vue) · [Tarifs](app/components/landing/PricingSection.vue) · [Exigences de test](docs/exigences-tests/README.md)
