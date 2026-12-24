---
id: "SPEC-68"
titre: "Landing page commerciale, page d'accueil du site"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Landing page commerciale, page d'accueil du site

## Contexte

La page d’accueil présente la programmation par blocs, la simulation, le câblage et les abonnements ArduinoBlock Studio.
Les maquettes Figma décrivent l’accueil sur ordinateur, la version mobile et la présentation du tarif annuel. Les cadres correspondants sont 3:2, 3:304 et 3:451 [en clair](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=0-1), puis 14:3940, 14:4241 et 14:4388 [en sombre](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=14-3939).

## Objectifs

Permettre de découvrir le produit, d’essayer l’éditeur sans inscription et de comparer les offres.
Donner aux utilisateurs connectés un accès direct à leurs projets et à la gestion de leur abonnement.

## Description

### Navigation et présentation

- Nuxt sert l’accueil sur `/` avec `app/pages/index.vue`. L’éditeur garde sa route `/editor/` et la documentation sa route `/docs/`.
- L’en-tête propose « Fonctionnalités » vers `#fonctionnalites`, « Tarifs » vers `#tarifs` et « Documentation » vers `/docs/`. Le pied de page conserve le lien vers la documentation et les pages légales.
- Sous « Vos idées prennent vie sur Arduino. », l’illustration associe une capture de l’éditeur et une carte Uno R3. La section « Des blocs au circuit » détaille la création du programme, la simulation et le téléversement depuis un navigateur compatible.
- Le bouton « Voir le câblage » cible `#cablage`. Dans « Visualisez vos branchements », la capture cliquable porte le nom accessible « Ouvrir l’éditeur de câblage » et ouvre `/editor/?demo=1&mode=wiring`.
- À 1 440 px de large, l’en-tête mesure 88 px de haut, le titre est en 56 px et le bouton principal mesure 52 px de haut.
- À 390 px de large, l’en-tête mesure 140 px de haut et le titre est en 34 px. Les boutons occupent la largeur disponible entre deux marges de 24 px. Le bouton principal mesure 42 px de haut. Jusqu’à 800 px, le menu repliable donne accès à la navigation et au choix du thème.
- Le logo de l’accueil et des abonnements mesure 44 × 44 px, le titre de la marque 17 px, y compris sur mobile ([SPEC-91](91-marque-unique-suffixe-titre-dashboard-ssr.md)).

### Parcours selon la session

- Sans session, le bouton « Essayer gratuitement » de l’en-tête mène à `/connexion`. Celui de l’introduction ouvre `/editor/?demo=1`. Le message « Sans compte · Sans installation » accompagne l’introduction sur mobile dans les deux thèmes et sur ordinateur en thème sombre.
- La démo permet de manipuler les blocs et le câblage, de simuler et de déboguer. La sauvegarde, la copie du code, les exports, la compilation et le téléversement sont désactivés ([ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md)).
- Après connexion, la vignette du profil remplace les actions de connexion. Le pseudo pointe vers `/dashboard/profil` et la déconnexion reste accessible. La vignette s’adapte à la place disponible jusqu’à 280 px. Un pseudo long est tronqué visuellement avec le texte entier dans l’attribut `title`.
- « Créer un projet » ouvre le formulaire de création via `/dashboard/projets#nouveau-projet`. Le lien « Voir le câblage » et la mention « Sans compte · Sans installation » disparaissent. La capture de câblage reste cliquable. Les droits de l’éditeur dépendent du plan réel.

### Tarifs et FAQ

- Le composant `app/components/landing/PricingSection.vue` affiche les offres Découverte, Maker et Classe & Pro. Maker porte le badge « Le plus choisi ». Le comparatif détaillé indique notamment les quotas de projets et d’historique.
- Le sélecteur Mensuel / Annuel met à jour le prix mensuel, le montant facturé et la période présélectionnée dans les liens. Les cartes utilisent les prix de `/api/pricing` pour les deux périodes, sans récapitulatif supplémentaire en annuel. La remise commune est affichée quand elle s’applique aux deux offres payantes.
- Les liens mènent à l’inscription ou à la gestion de l’abonnement selon la session. Le bouton du plan et de la période en cours est désactivé. L’éligibilité à l’essai dépend du compte.
- L’accueil déconnecté présente quatre réponses ouvertes et repliables indépendamment. Les abonnés payants voient aussi les modalités du changement de plan et du prorata. Sur `/abonnements`, les cinq questions forment un accordéon exclusif.

### Thème et accessibilité

Les trois options « Clair », « Système » et « Sombre » sont illustrées par des SVG et utilisables au clavier ou au toucher. Le sélecteur de l’en-tête et celui du menu mobile sont synchronisés. Une seule instance est visible et accessible à la fois.

Par défaut, « Système » suit les changements de `prefers-color-scheme` sans déplacer le témoin. Une action manuelle applique le thème immédiatement et déplace le témoin en 180 ms, sans transition si la réduction des animations est demandée. `app/composables/usePublicTheme.ts` mémorise les choix clair et sombre sur l’accueil et les abonnements. Revenir à « Système » efface la préférence. Si le navigateur refuse le stockage, le choix reste valable pour la visite en cours.

En sombre, l’en-tête, l’introduction et les tarifs reprennent le fond de page `#0a0f1e`. La section « Des blocs au circuit » affiche trois étapes numérotées sur le même fond `#0b1220` que la période de facturation sélectionnée. Le bouton principal affiche du texte blanc sur `#00979d`.

- Au-delà de 800 px, « prennent vie » apparaît en `#14b8a6` dans le titre blanc.
- Jusqu’à 800 px, le titre reste entièrement blanc. Le lien de câblage affiche « Ouvrir l’éditeur de câblage → » sous la capture.

En clair, l’introduction conserve son fond `#eef7f5`. Le libellé sous la capture reste masqué à toutes les largeurs.

Dans les deux thèmes, une ligne turquoise avec un losange central sépare le câblage des tarifs, sans texte ni bouton.

## Contraintes et limites

- La page reste utilisable à 320 px sans défilement horizontal, y compris avec un pseudo long.
- Les visuels du produit sont versionnés dans `public/landing/` et `public/figma-public/`. Les captures de l’éditeur et du câblage comportent une alternative textuelle. Une évolution de l’éditeur qui les rendrait trompeuses doit s’accompagner de leur mise à jour.
- Le HTML initial de la racine contient les métadonnées sociales. Le chargement de l’éditeur reste séparé.
- Les liens internes vers l’éditeur conservent la route `/editor/` dans `app/services/docsCatalog.ts` et `vr/src/editorUrl.ts`, avec priorité à `VITE_EDITOR_URL` pour la VR.

## Validation

Les tests de composants vérifient les contenus, les destinations, les variantes de session, les tarifs et le choix du thème.
Playwright vérifie les dimensions sur ordinateur et mobile, les largeurs intermédiaires, la navigation par ancre, l’entrée dans l’éditeur, les couleurs et les éléments propres au thème sombre, le comparatif et les droits des comptes.

Exécuter `npm run test:requirements:check`, `npm run typecheck`, `npm run test:components`, `npm run test:coverage`, `npm run build` et `npm run test:e2e`.

## Références

[Accueil](../../app/pages/index.vue) · [Abonnements](../../app/pages/abonnements.vue) · [Tarifs](../../app/components/landing/PricingSection.vue) · [Thème](../../app/composables/usePublicTheme.ts) · [Métadonnées](../../shared/services/socialMetadata.ts) · [ADR-0023](../adr/0023-landing-page-accueil-editor.md) · [Tests de composants](../../tests/components/landingPage.test.ts) · [Parcours d’accueil](../../tests/e2e/landing.spec.ts) · [Parcours SaaS](../../tests/e2e/saasSmoke.spec.ts)
