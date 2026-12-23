---
id: "SPEC-54"
titre: "SPEC-54 — Consultation de la documentation sur le site"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# SPEC-54 — Consultation de la documentation sur le site

## Contexte

La documentation Markdown du répertoire `docs/` est actuellement consultable principalement sur GitHub. Les visiteurs doivent pouvoir la parcourir avec le thème d'ArduinoBlock Studio.

## Objectifs

Exposer tous les fichiers `.md` de `docs/` (y compris ses sous-dossiers) sur `/docs/*`, dans une interface responsive cohérente avec le site.

## Description

Le lecteur présente une navigation hiérarchique **sans répertoire dupliqué**, avec un nœud unique pour chaque chemin physique sous `docs/` (par exemple `blocks/programmation-et-logique/programme/`) : les familles contiennent leurs catégories, qui contiennent les fiches ; les noms d'affichage ne servent pas d'identifiants. Il comprend un filtre textuel, le rendu des titres, tableaux, listes, blocs de code, citations, liens internes, images et ancres. Le frontmatter sert au titre mais n'est pas rendu brut. Les images locales sont incluses dans le build et les liens vers les documents deviennent des URLs de consultation. Les liens source vers l'extérieur du répertoire pointent vers GitHub.

Sur `/docs/`, [DocsOverview](../../app/components/DocsOverview.vue) affiche les guides, le nombre de fiches et les cinq familles de blocs. Son lien Documentation ouvre l’index Markdown complet `docs/README.md` sur `/docs/?index=1`. Les liens directs vers les ancres de cet index restent valables. Le fichier `docs/technique/architecture.md` devient `/docs/technique/architecture/` et les `README.md` imbriqués deviennent la route du répertoire.

La [page Nuxt](../../app/pages/docs/[[...slug]].vue) utilise le thème des pages publiques et leur pied de page. Sur l’accueil de la documentation et sur chaque fiche, le pictogramme de l’accueil du site apparaît à gauche du titre « Arduino Block Studio » et du sous-titre « Documentation et référence des blocs ». Le titre reprend le suffixe éventuel du compte. Le pictogramme et les deux lignes de texte forment un seul lien vers l’accueil du site. Les actions de connexion, de profil et de déconnexion suivent [SPEC-90](90-header-documentation-liens-aide.md).

Le sommaire précède l’article sur l’accueil mobile. Sur les fiches mobiles, le bouton de l’en-tête le déplie à la demande. Les réponses et sources ne sont affichées qu’après une recherche réelle et selon les conditions de [SPEC-85](85-ia-gemini-serveur-interactions-streaming.md).

Le pied de page de chaque fiche mesure `45px` de hauteur, sans padding supérieur. Il centre verticalement son libellé et son lien vers la source Markdown, y compris lorsque la largeur impose un retour à la ligne.

### Thème de lecture

L’accueil, l’index et les fiches suivent les changements de `prefers-color-scheme` sans rechargement. Un choix explicite « Clair » ou « Sombre » sur les pages publiques prévaut sur le système. [usePublicTheme](../../app/composables/usePublicTheme.ts) lit la valeur `light` ou `dark` de la clé `arduino-block-studio.landing-theme` dans `localStorage`. En l’absence de préférence valide ou si le navigateur refuse la lecture, le portail suit le système.

En mode sombre, les maquettes Figma `97:398` et `97:438` donnent les mêmes couleurs sur ordinateur et mobile.

| Élément | Couleur |
|---|---|
| Fond de page et du pied de page public | `#0a0f1e` |
| Fond du sommaire et du contenu | `#141e33` |
| Titres et réponse de l’IA | `#e8eef7` |
| Texte secondaire | `#9fb0c3` |
| Fond du champ de recherche | `#0f172a` |
| Onglet sélectionné et bouton de recherche IA | Fond `#2dd4bf`, texte `#042f2e` |
| Liens de l’article et des sources, texte du profil | `#5eead4` |
| Fond du profil | `#134e4a` |

## Contraintes et limites

Le Markdown est rendu avec un parseur dédié et assaini avant injection dans le DOM pour interdire le JavaScript ou le HTML dangereux. Aucune modification des blocs, stores ou code Arduino. Aucun serveur de documentation distinct. Les autres ressources référencées hors `docs/` sont ouvertes sur GitHub.

## Validation

Contrôler le catalogue, les liens des guides et des familles, la sécurité du Markdown, le retour à la home et les parcours sur ordinateur, tablette et mobile. Vérifier la lisibilité et le défilement des réponses dans le sommaire.

[E2E-DOCS-01](../exigences-tests/e2e-docs-01.md) vérifie les couleurs calculées lors du passage du système au mode sombre, la priorité des deux choix explicites et le maintien du mode sombre lors de la navigation vers une page Markdown.

## Références

[`docs/README.md`](../README.md) · [`app/app.vue`](../../app/app.vue) · [`nuxt.config.ts`](../../nuxt.config.ts)
