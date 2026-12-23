---
id: "SPEC-90"
titre: "Header documentation vignette profil, brand vers la home, liens directs documentation dans l’aide IA"
type: "specification"
statut: "implémenté"
mise_a_jour: 2026-12-22
---

# Header documentation et liens directs aide IA

## Contexte

Demande Nicolas du 2026-12-19 : « Sur les pages de documentation,
dans le header on abandonnera les 2 bouton de droite pour la
vignette profile / déconnexion et a gauche le titre / logo pointera
sur la home et plus l'éditeur ! Du côté de la page aide et support,
si certaines parties de réponse IA pointent vers une page de la
documentation, n'hésite pas a placer le lien pour y accéder
directement en plus du reste de l'exploitation »

Avant : le header documentation (`app/pages/docs/[[...slug]].vue`,
[SPEC-54](54-portail-documentation-web.md)) pointait son titre /
logo vers l'éditeur et affichait à droite deux boutons
« Documentation » et « Éditeur », sans vignette profil. Côté aide
([SPEC-87](87-ia-aide-svg-mermaid-blocs.md)), les sources bloc de la
réponse IA pointaient toutes vers le générique `/docs/blocks/`,
jamais vers la page du bloc cité, et la réponse elle-même ne
portait aucun lien.

## Objectifs

- Header documentation cohérent avec les autres pages : brand vers
  la home, vignette profil / déconnexion connecté, Se connecter /
  Essayer gratuitement déconnecté.
- Réponse IA aide : lien direct vers la page de documentation
  quand une partie de la réponse y pointe, en plus du reste
  (texte, artefacts, sources citées).
- Liens réels du catalogue uniquement, jamais inventés.

## Description

### Header documentation

- À gauche, un seul lien vers `/` regroupe le pictogramme de l’accueil
  (`/figma-public/pictogramme.png`), le titre « Arduino Block Studio »
  avec le suffixe éventuel du compte et, sous le titre, « Documentation et
  référence des blocs ». Le pictogramme décoratif (`alt=""`) reste à gauche
  du texte sur tous les écrans. Le nom accessible du lien reprend le titre
  suivi de « — Accueil ».
- À droite, les deux boutons Documentation / Éditeur sont
  abandonnés. Connecté : vignette profil / déconnexion identique à
  la home, au dashboard et à l'administration (`LandingHeader`,
  `SaasShell`) — pseudo cliquable vers `/dashboard/profil`,
  déconnexion en icône distincte (`POST /api/auth/logout` puis
  `/connexion?deconnecte=1`), jamais l'email affiché. La session
  est lue via `/api/auth/session`, déjà utilisée pour la recherche
  IA documentation.
- Déconnecté : cohérent avec la home — « Se connecter » et
  « Essayer gratuitement », tous deux vers `/connexion`, aucune
  vignette ni déconnexion. Sur mobile, le sommaire est visible sur l’accueil de la documentation et peut être déplié sur les fiches.

### Liens directs documentation dans l'aide

- Chaque entrée bloc du corpus aide
  (`shared/saas/helpAiKnowledge.ts`, partagé IA locale et Gemini
  serveur) porte désormais le lien direct de sa page réelle
  `/docs/blocks/<famille>/<catégorie>/<bloc>/`, slugifiée comme les
  fiches `docs/blocks/**` et vérifiée contre
  `scripts/block-doc-paths.json` pour les 75 blocs. Plus aucun
  lien générique `/docs/blocks/`.
- L'application — jamais le modèle — place le lien dans la réponse
  (`shared/saas/helpAnswerLinks.ts`) : pour chaque source
  documentation réellement citée, la première mention (titre exact,
  nom entre guillemets, « bloc <Nom> », URL du catalogue ou lien
  Markdown validé) devient un lien direct vers cette page. Un lien
  Markdown ou une URL inventés par le modèle sont réduits à leur
  texte. Le prompt aide demande de nommer le bloc exactement comme
  dans l'extrait et de n'écrire aucune URL.
- En plus du reste de l'exploitation : texte, artefacts
  câblage/Mermaid et sources citées inchangés ; la source
  documentation affiche « Ouvrir la documentation → » vers la même
  page directe. Les résultats par mots-clés portent aussi ce lien
  direct quand l'entrée en a un.
- Aucune carte imbriquée : le lien est inline dans le paragraphe de
  réponse, section plate existante.

## Contraintes et limites

- Seules les sources citées et validées en amont (indices
  d'extraits réels) peuvent produire un lien ; une mention sans
  source documentation citée reste du texte.
- Une seule mention liée par page, sans chevauchement ; les noms
  courts ou génériques (< 4 lettres) ne sont liés que sous forme
  « bloc <Nom> » ou entre guillemets.
- IA locale et Gemini simulées dans les tests ; comportement réel
  à valider par Nicolas après déploiement manuel (aucun
  déploiement par ce lot, pipelines manuels). Aucun
  `.github/workflows/*` touché, `main` gelée.

## Validation

Unitaires `tests/unit/saasHelpDocLinks.test.ts`
(`UNIT-SAAS-AIDE-10` à `13` : 75 liens contre le manifest et
existence des pages, mention liée une fois texte inchangé, lien
inventé réduit au texte, prompt), composants
`tests/components/docsPage.test.ts` (`COMP-DOCSWEB-01` mis à jour,
`05` déconnecté, `06` connecté + déconnexion) et
`tests/components/saasHelpAi.test.ts` (`COMP-SAAS-AIDE-07` lien
direct Variable), e2e `E2E-DOCS-03` (pictogramme et titre du lien de
retour à l’accueil, en-tête déconnecté) et `E2E-SAAS-51` (aide lien direct cliqué jusqu'à la
page du bloc, header connecté, déconnexion, header déconnecté,
captures). Validations complètes et CI de la PR #112.

## Références

[SPEC-54](54-portail-documentation-web.md) ·
[SPEC-83](83-recherche-ia-locale-languagemodel.md) ·
[SPEC-85](85-ia-gemini-serveur-interactions-streaming.md) ·
[SPEC-87](87-ia-aide-svg-mermaid-blocs.md) ·
[Index](../README.md)
