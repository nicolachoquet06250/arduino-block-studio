---
id: "SPEC-84"
titre: "Pages légales éditables en markdown WYSIWYG, propriétaire uniquement, aperçu interprété côte à côte"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# Pages légales éditables en markdown WYSIWYG, propriétaire uniquement, aperçu interprété côte à côte

## Contexte

Demande Nicolas 2026-12-19 : rendre éditables en markdown les pages
« Mentions légales », « CGV / CGU » et « Confidentialité » grâce à un
WYSIWYG markdown, toutes les options de mise en page y compris upload
et placement d'images locales, une page d'éditeur par page légale dans
le dashboard administrateur accessible au propriétaire uniquement,
markdown interprété en HTML côté client dans le thème du site.
Précision du même jour : aperçu de la version interprétée au niveau de
l'éditeur en plus de l'édition textuelle markdown. Les textes initiaux
sont les brouillons SPEC-80 (placeholders explicites, rien d'inventé).

## Objectifs

- Trois éditeurs distincts (administration → Contenu & gouvernance),
  visibles et utilisables par le propriétaire seul (capacité
  `legal_pages`, refus serveur pour super admin/support/finance/client).
- Édition textuelle markdown et aperçu interprété côte à côte,
  synchronisés pendant la saisie, même rendu sanitisé que la page
  client ; mode visuel WYSIWYG et aperçu plein écran en plus.
- Brouillon sauvegardé sans effet public, publication explicite
  versionnée et journalisée ; images locales téléversées, placées,
  servies sous contrôle.

## Description

### Comportement

```mermaid
flowchart LR
  P[Propriétaire] -->|onglet par page| E[Éditeur markdown + aperçu]
  E -->|PUT brouillon| API[API admin legal-pages]
  E -->|upload image| IMG[API admin legal-images]
  API --> DB[(legal_pages)]
  IMG --> DBI[(legal_page_images)]
  E -->|Publier confirmé| API
  C[Client] -->|GET /api/legal/slug| PUB[Version publiée seule]
  PUB --> DB
  C -->|img /api/legal-images/id| SERVE{Image référencée<br/>par une page publiée ?}
  SERVE -->|oui| BYTES[Octets + nosniff + CSP sandbox]
  SERVE -->|non| OWNER{Propriétaire ?}
  OWNER -->|aperçu brouillon| BYTES
  OWNER -->|non| NF[404]
```

- Barre d'outils complète : paragraphe/titres 1-6, gras, italique,
  barré, souligné (`++texte++`), surligné (`==texte==`), code en
  ligne, listes à puces/numérotées/tâches, citation, bloc de code,
  tableau, séparateur, alignements gauche/centre/droite/justifié
  (bloc `::: centre … :::`), lien, image téléversée, images locales
  déjà téléversées (galerie : placer, flottant droite 50 %, supprimer),
  image par URL avec largeur (25/50/75/100 %) et placement (gauche,
  centré, droite, pleine largeur, flottant gauche/droite), effacer la
  mise en forme, annuler/rétablir. Glisser-déposer et collage d'images
  dans l'éditeur. Titre et sous-titre de page éditables.
- Mode visuel : contenteditable dans le thème, mêmes outils, contenu
  resérialisé en markdown à chaque saisie (aller-retour testé).
- Persistance : tables `legal_pages` (brouillon + publié, version,
  auteur, dates) et `legal_page_images` (octets mediumblob), migration
  Drizzle `0008_pages-legales-editables.sql`. Amorçage idempotent au
  premier accès avec le contenu SPEC-80 en brouillon et en publié.
  Sans base configurée, l'API publique sert le contenu par défaut :
  jamais de page cassée.
- Images : PNG/JPEG/GIF/WebP vérifiés par signature binaire, 5 Mio
  max, SVG refusé (script embarqué). Suppression refusée (409) si une
  page publiée référence encore l'image. Audit `legal.draft.save`,
  `legal.publish`, `legal.image.upload`, `legal.image.delete`
  (slug/version/taille, jamais le contenu).
- Client : `/mentions-legales`, `/cgv`, `/confidentialite` chargent la
  version publiée et l'interprètent en HTML sanitisé dans le thème
  (`.legal-article`) : HTML brut échappé, schémas d'URL filtrés
  (javascript:/data: refusés), liens externes `noopener noreferrer`,
  images responsive avec placements. Bandeau « Brouillon à relire »
  tant que des placeholders `[À COMPLÉTER…]` subsistent dans le texte
  publié. Jamais de cartes imbriquées.

### Historique immuable et acceptation CGV (accepté par Nicolas 2026-12-19)

- Table `legal_page_versions` (migration `0009`, la `0008` étant déjà
  poussée mais non déployée) : une ligne immuable par publication
  (slug, version, titre, sous-titre, markdown, publié le/par), jamais
  modifiée ni supprimée ; la version en vigueur préexistante est
  amorcée dans l'historique au premier accès.
- Éditeur : historique consultable (propriétaire et Readonly), bouton
  « Restaurer en brouillon » propriétaire seul — recharge l'ancienne
  version en brouillon, republication explicite requise, audit
  `legal.restore`.
- Pied des pages publiques : « Version X — en vigueur depuis le
  JJ/MM/AAAA ».
- Acceptation CGV enregistrée à la souscription et au changement de
  plan (table `legal_acceptances`) : utilisateur, version des CGV en
  vigueur lue en base, horodatage, plan/période, référence de session
  Checkout (null sans session, changement de plan). Case exigée côté
  serveur (400 sans acceptation, 409 si la version a changé depuis
  l'affichage). Consultable dans l'éditeur CGV (propriétaire et
  Readonly en lecture). Hors périmètre : notification des abonnés en
  cas de changement substantiel (à cadrer juridiquement).

### Super admin Readonly (même lot, demande Nicolas 2026-12-19)

Rôle `super_admin_readonly` (« Super admin Readonly »), assignable par
le propriétaire uniquement (administration → Super admins & rôles,
groupe Cognito `super-admin-readonly` — à créer par Nicolas dans
chaque pool (staging et production) : console AWS → Cognito → User
pools → pool → Groups → Create group, nom exact
`super-admin-readonly`, puis ajouter la personne au groupe ; sans le
groupe, la désignation en base ne donne aucun accès — TOTP obligatoire
comme les autres admins) : accès lecture à tout le dashboard administrateur
(KPI, utilisateurs, abonnements, plans & prix, codes promo, feature
flags, projets, support & modération, rôles, audit, paramètres) et
consultation des trois éditeurs légaux (markdown + aperçu, galerie
d'images) sans jamais enregistrer, publier ni téléverser. Aucune
fonction d'écriture accessible : contrôles d'écriture absents/désactivés
dans l'UI et refus serveur 403 sur toutes les routes d'écriture admin
(toute route non-GET est une écriture par construction dans le garde),
prix, promo, modération, flags, rôles et pages légales compris.

### Erreurs et cas limites

- Autres rôles : onglets absents, API 403 (lecture brouillon, écriture,
  publication, upload). TOTP admin toujours obligatoire.
- Brouillon vide ou > 200 000 caractères : 400 explicite. Image trop
  lourde/format refusé : 400 explicite. Image non publiée demandée par
  un visiteur : 404 (aucune fuite de brouillon).

## Contraintes et limites

- Le HTML brut dans le markdown est échappé par conception : la mise
  en page passe par les outils (titres, alignement, images…), pas par
  du HTML libre. Pas d'embed vidéo/iframe.
- Images stockées en base (mediumblob) : adapté au volume des pages
  légales ; un stockage objet serait à prévoir si la galerie grossit.
- Mode visuel fondé sur `execCommand` (déprécié mais universel) ;
  le markdown reste la source de vérité, l'aperçu côte à côte fait foi.
- Textes toujours à relire juridiquement et placeholders à compléter
  par Nicolas avant ouverture des ventes (SPEC-80 inchangée sur ce point).

## Validation

UNIT-SAAS-LEGAL-01 à 08 (droits, contenu initial, validation, rendu,
sanitisation, images, upload, aller-retour WYSIWYG),
COMP-SAAS-LEGAL-01 à 04 (côte à côte synchronisé, barre d'outils,
galerie/upload, mode visuel), E2E-SAAS-39 (parcours propriétaire
complet, image locale, publication, refus support/finance/cliente,
SVG refusé, audit), UNIT-SAAS-READONLY-01, E2E-SAAS-40 et E2E-SAAS-41 (historique/restauration/acceptation CGV) (Super admin Readonly : lectures partout, 403 sur 17 écritures sensibles, assignation par le propriétaire). Captures éditeurs et pages client livrées avec le lot.

## Références

[SPEC-80](80-pages-legales-parcours-vente.md) ·
[SPEC-76](76-administration-super-admin.md) ·
[ADR-0041](../adr/0041-editeur-markdown-pages-legales-marked-dompurify.md) ·
`shared/saas/legalPages.ts` · `app/services/legalMarkdown.ts` ·
`app/components/saas/LegalMarkdownEditor.vue` ·
`app/components/saas/LegalPageEditorPanel.vue`
