---
id: "SPEC-91"
titre: "Marque et suffixe du titre Classe & Pro, dashboard chargé en SSR"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Marque unique, suffixe du titre et dashboard SSR

## Contexte

Demandes Nicolas du 2026-12-20 : « Je peux avoir la même taille de
logo et de titre sur toutes les pages stp ? En plan classe et pro,
rajoute dans le dashboard, un champ pour rajouter un sufix au titre
pour dynamiser "- ICARE" dans le header et "ICARE" dans le footer !
Si aucun sufix n'est défini, dans le header ne met par de "-" ! »
Puis, même lot : « Charge tous les onglets du dashboard en SSR stp
je ne dois pas voir les onglets se charger après le chargement de la
page ! »

Avant : le suffixe « ICARE » était codé en dur dans l'éditeur, la
documentation et le footer, absent de la home et du dashboard ; les
tailles divergeaient (éditeur/docs : logo 44 px, titre 15/14 px,
texte masqué sous 420 px ; home/dashboard/admin : logo et titre en
`clamp()` jusqu'à 50/25 px) ; le dashboard rendait sa coquille en
SSR mais chargeait toutes ses données en `onMounted` (« Chargement… »
puis les onglets apparaissaient après l'affichage).

## Objectifs

- Dimensions de la marque vérifiées pour chaque page et chaque format d’écran.
- Paramétrage du suffixe personnel réservé au plan Classe & Pro et au propriétaire,
  défini dans le dashboard, persisté, droits vérifiés serveur.
- Header « Arduino Block - ICARE », footer « Arduino Block ICARE
  Studio » avec suffixe ; sans suffixe, aucun tiret dans le header
  et footer « Arduino Block Studio ».
- Tous les onglets du dashboard rendus côté serveur : contenu
  présent dans le HTML initial, aucun chargement visible ensuite.

## Description

### Marque et variantes par écran

- Par défaut, `app/components/BrandMark.vue` affiche le pictogramme et le titre sur deux lignes, « Arduino Block [- suffixe] » puis « Studio ».
- Sur l’accueil et `/abonnements`, `LandingHeader` utilise la variante `public-design`. La première ligne s’écrit « ArduinoBlock [- suffixe] ». Le pictogramme de 44 × 44 px et les deux lignes en 17 px gardent les mêmes dimensions sur mobile.
- `app/pages/docs/[[...slug]].vue` utilise `BrandMark` avec `public-design` pour afficher le pictogramme de l’accueil en 44 × 44 px sur tous les écrans. La page fournit au composant son propre texte à droite du pictogramme via le slot par défaut. Le titre « Arduino Block [- suffixe] Studio » en 16 px gras surmonte le sous-titre « Documentation et référence des blocs » en 12 px. L’ensemble renvoie vers l’accueil.
  Si le suffixe est tronqué, le lien garde son nom accessible complet. Les actions passent à la ligne quand la largeur disponible ne permet plus de les afficher à côté du titre.
- Dans les espaces client et administration, [DashboardHeader.vue](../../app/components/saas/DashboardHeader.vue)
  utilise la variante `dashboard` de [BrandMark.vue](../../app/components/BrandMark.vue).
  Au-delà de 800 px, le navigateur affiche le logo complet
  `/figma-dashboard/logo.png` en 52 × 45 px. Le titre « Arduino Block [- suffixe] Studio »
  en 18 px surmonte la mention « Mon espace client » ou « Administration de la plateforme » en 12 px.
  Jusqu’à 800 px inclus, l’élément `picture` sélectionne
  `/figma-public/pictogramme.png` en 28 × 28 px et le titre passe à 15 px.
  Le sous-titre reste accessible aux lecteurs d’écran.
- Sur les pages de connexion et d’inscription, le pictogramme public mesure 44 × 44 px et le titre 17 px, y compris sur mobile.
- Dans l’éditeur, le logo
  mesure 44 × 44 px et le titre est en 17 px. Jusqu’à 800 px de large, ces
  dimensions passent à 36 × 36 px et 14 px. Un suffixe long est tronqué
  visuellement.
- Les écrans de chargement statiques (éditeur, VR) n'affichent plus
  le suffixe codé en dur : « Arduino Block » / « Studio ».

### Suffixe du titre (Classe & Pro)

- Champ « Suffixe du titre » dans **Préférences** du dashboard
  (`/dashboard/preferences`), à côté du thème : c'est une
  personnalisation de l'apparence, section plate sans carte
  imbriquée, avec aperçu header/footer en direct. Hors Classe &
  Pro, le champ est verrouillé avec renvoi vers les offres.
- Persistance : colonne `users.title_suffix` (varchar 40, nullable,
  migration Drizzle `0010_suffixe-titre-classe-pro`), `NULL` = aucun
  suffixe. Effacer le champ et enregistrer restaure l'affichage par
  défaut.
- Validation (`shared/saas/titleSuffix.ts`, client et serveur) :
  40 caractères maximum, lettres (accents compris), chiffres,
  espaces, tiret interne, apostrophe, `&`, `.`, `+` ; tiret de tête
  retiré (on saisit « ICARE », pas « - ICARE »).
- Droits serveur : `PATCH /api/me/profile` refuse en 403
  (`PLAN_TITLE_SUFFIX`) toute définition de suffixe en Découverte /
  Maker ; l'effacer reste autorisé pour tout compte. La session
  (`GET /api/auth/session`) n'expose le suffixe personnel que si le plan réel
  y donne droit : un compte redescendu en Découverte / Maker ne le
  voit plus (valeur conservée en base, réaffichée en cas de retour
  en Classe & Pro). Déconnecté : aucun suffixe, jamais de tiret.
- Périmètre d'affichage pour le compte connecté : header et footer
  de la home, des abonnements, du dashboard, de l'administration,
  de l'éditeur, de la documentation (header et pied d'article) et
  des pages publiques/légales. Le dashboard, en SSR, reçoit le
  suffixe en prop : présent dès le HTML initial. Les autres pages
  le lisent via la session partagée (`useBrandTitleSuffix`, état effacé à la déconnexion).

### Suffixe temporaire des participants

Pour une [session de classe](81-sessions-classe-plusieurs.md) active, `GET /api/auth/session` renvoie séparément `classBrand` et `user.titleSuffix`. Le premier détermine l’affichage du header et du footer, y compris si le créateur n’a défini aucun suffixe. Le formulaire de préférences conserve la valeur personnelle. Aucun droit, thème ou abonnement n’est transféré.

Le dashboard applique la marque dès le rendu serveur et la recalcule après une entrée ou une sortie. Les pages ouvertes vérifient la session au retour au premier plan et toutes les 15 secondes pendant la participation. À l’échéance, le navigateur rétablit le suffixe personnel sans attendre le réseau. La fermeture anticipée et les changements du créateur se propagent à la prochaine vérification réussie.

### Dashboard SSR

- Les données de tous les onglets (session, vue d'ensemble, projets,
  factures, abonnement, classes/projets de classe si éligible,
  version CGV) sont récupérées pendant le rendu serveur
  (`useAsyncData` + `useRequestFetch`, cookies de session transmis à
  l'API interne) : le HTML initial contient déjà le contenu de
  l'onglet et la navigation, l'hydratation ne refait aucun appel,
  aucun « Chargement… » n'est visible. Le suffixe et le thème du
  compte sont aussi posés dès le HTML initial (aucun flash).
- Sécurité : chaque appel interne passe par `requireSession`
  (identité Cognito vérifiée, données filtrées par utilisateur) ;
  aucun cache partagé entre utilisateurs, le payload est propre à
  la réponse. Déconnecté : redirection serveur 302 vers
  `/connexion?redirect=/dashboard/<onglet>`. URL canoniques
  inchangées (`/dashboard`, slug inconnu, ancien `?onglet=` →
  redirection serveur vers la page de l'onglet, paramètres préservés ;
  onglet classe hors Classe & Pro → `/dashboard/abonnement`).
  Rafraîchir retombe sur le même onglet, avant/arrière inchangés.
  Les rechargements après une action restent côté client (`load()`).

## Contraintes et limites

- Hors dashboard, le suffixe apparaît après la lecture de session
  côté client (home, éditeur et documentation client-only) : la
  taille de la marque, elle, est fixe dès le premier rendu.
- L'administration garde son chargement client existant (hors
  périmètre de la demande SSR, qui vise les onglets du dashboard).
- Aucun déploiement par ce lot : pipelines manuels de Nicolas,
  `main` gelée, aucun `.github/workflows/*` touché. La migration
  `0010` s'appliquera au déploiement (script de migration existant).

## Validation

Unitaires `tests/unit/saasTitleSuffix.test.ts`
(`UNIT-SAAS-SUFFIXE-01` à `05`), composants
`tests/components/brandMark.test.ts` (`COMP-SAAS-SUFFIXE-01` à
`04`), e2e `E2E-SAAS-52` (HTML initial de chaque onglet sans
« Chargement… », redirection déconnecté, suffixe ICARE défini en
Préférences, header/footer home/éditeur/docs/dashboard, effacement)
et [E2E-SAAS-53](../exigences-tests/e2e-saas-53.md) (dimensions de la marque
sur l’accueil, les abonnements, la connexion, la documentation, l’éditeur,
le dashboard et l’administration, champ verrouillé et refus 403 en Maker).
Dans les préférences du dashboard, le test vérifie aussi le chemin de
l’image sélectionnée par le navigateur via `currentSrc` après son décodage.

## Références

[SPEC-68](68-landing-page.md) · [SPEC-73](73-saas-vue-ensemble-plans.md) ·
[SPEC-75](75-dashboard-client.md) · [SPEC-89](89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[SPEC-90](90-header-documentation-liens-aide.md) ·
[ADR-0045](../adr/0045-marque-unique-suffixe-titre-dashboard-ssr.md) ·
[Index](../README.md)
