---
id: "SPEC-68"
titre: "Landing page commerciale, page d'accueil du site"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Landing page commerciale, page d'accueil du site

## Contexte

ArduinoBlock Studio n'avait pas de page d'accueil : la racine du site ouvrait directement
l'éditeur. Pour commercialiser la plateforme sous forme de SaaS, il faut une page qui
présente le produit, ses fonctionnalités et ses offres, et qui renvoie vers l'éditeur.
Les maquettes validées déclinent la même page en clair et en sombre, sur ordinateur, tablette et mobile.

## Objectifs

Présenter le produit, ses usages et ses offres sur la route `/`. Donner accès à la démo, à la création d’un projet et à la documentation selon la session du visiteur.

## Description

### Accueil et navigation

- Nuxt rend [la page d’accueil](../../app/pages/index.vue) côté serveur. Les routes `/editor/` et `/docs/` chargent leurs interfaces côté client.
- Le visuel principal présente le titre « Vos idées prennent vie sur Arduino. », une capture de l’éditeur et la carte Arduino. Les trois bénéfices sont séparés par des filets. La capture de câblage ouvre directement la démo en mode câblage.
- Le lien « Fonctionnalités » cible `#fonctionnalites`. « Tarifs » ouvre `/abonnements`. « Documentation » ouvre `/docs/`.
- L’en-tête du visiteur mène à `/connexion`. Dans le contenu, le bouton « Essayer gratuitement » ouvre `/editor/?demo=1` et les liens de câblage ouvrent `/editor/?demo=1&mode=wiring`. La démo désactive compilation et téléversement. La mention « sans compte » reste exclue de l’accueil.
- Après lecture de `/api/auth/session`, le compte connecté accède à son profil et à la déconnexion depuis l’en-tête. « Créer un projet » ouvre `/dashboard/projets?nouveau=1` et place le curseur dans le champ du nom, même si des projets existent déjà. Le lien secondaire de la première section disparaît et la capture de câblage reste cliquable.
- L’en-tête s’adapte aux pseudos longs. Le titre donne accès au nom complet et la déconnexion reste disponible. À 800 px et moins, le menu regroupe les liens et le choix du thème. Les boutons du bloc principal prennent la largeur disponible avec 24 px de marge de chaque côté.
- Le pied de page étendu aligne à gauche les crédits, les liens sociaux et les liens légaux. Documentation termine la liste. La documentation, le tableau de bord et l’administration utilisent cette même disposition. Les pages à pied compact conservent l’alignement à droite des liens légaux.

### Tarifs et données

- [PricingSection.vue](../../app/components/landing/PricingSection.vue) partage les cartes et le tableau des trois offres avec la page des abonnements. Le sélecteur mensuel ou annuel met à jour le prix et la période présélectionnée.
- Le catalogue provient de `/api/pricing`. Les plafonds, droits, essais et restrictions de changement d’abonnement dépendent des données du serveur. L’offre en cours est désactivée. Le compte propriétaire conserve ses droits spécifiques.
- Les offres payantes indiquent que la facturation suit la période d’essai. La FAQ précise que Stripe peut demander une carte et qu’il faut annuler avant la fin de l’essai pour éviter le prélèvement.
- [Les lignes des cartes](../../shared/saas/plans.ts) regroupent l’import et le partage quand les droits sont identiques. Deux lignes distinctes apparaissent si le catalogue n’autorise qu’une de ces opérations.
- Les quatre réponses de la FAQ sont ouvertes sur l’accueil. La première explique l’annulation et le prorata appliqué au même abonnement en cas de changement. Les questions restent indépendantes. Sur `/abonnements`, un accordéon natif ouvre une seule réponse à la fois.

### Styles et accessibilité

Les polices variables Inter et Fira Code sont servies par l’application. Clair et Sombre sont mémorisés dans le navigateur. Système suit la préférence de l’appareil et efface le choix local. Si le stockage est indisponible, la sélection reste utilisable pendant la visite. Le menu se ferme avec Échap et rend le focus à son bouton.

## Contraintes et limites

Les [mesures de la maquette](../../REDESIGN_FIGMA.md) couvrent les variantes claires et sombres sur ordinateur et téléphone. Les étapes sont numérotées en thème sombre. La section des offres s’adapte à la longueur des conditions de vente. Les captures de l’éditeur et du câblage dans `public/landing/` restent illustratives. Les actions utilisent des liens accessibles et des données réelles.

## Validation

Les tests de composants vérifient les liens, l’état de session, les tarifs et les réponses de la FAQ. Les tests Playwright couvrent la navigation, le thème, les dimensions du contenu, les largeurs intermédiaires et l’absence de débordement horizontal.

## Références

[En-tête](../../app/components/landing/LandingHeader.vue) · [Pied de page](../../app/components/AppFooter.vue) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Tests de composants](../../tests/components/landingPage.test.ts) · [Tests navigateur](../../tests/e2e/landing.spec.ts)
