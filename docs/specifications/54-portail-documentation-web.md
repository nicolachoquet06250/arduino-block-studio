---
id: "SPEC-54"
titre: "SPEC-54 — Consultation de la documentation sur le site"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# SPEC-54 — Consultation de la documentation sur le site

## Contexte

La documentation Markdown du répertoire `docs/` est actuellement consultable principalement sur GitHub. Les visiteurs doivent pouvoir la parcourir avec le thème d'ArduinoBlock Studio.

## Objectifs

Exposer tous les fichiers `.md` de `docs/` (y compris ses sous-dossiers) sur `/docs/*`, dans une interface responsive cohérente avec le site.

## Description

Sur la page d’entrée à 390 px, l’en-tête mesure 93 px et le sommaire atteint 702 px si le viewport le permet. Les onglets utilisent une hauteur de 44 px. Une requête de plusieurs mots sans titre correspondant peut proposer trois guides proches dans la rubrique active, classés localement à partir des textes. Cette sélection ne déclenche aucun appel à un service d’IA.

Le lecteur présente une navigation hiérarchique **sans répertoire dupliqué**, avec un nœud unique pour chaque chemin physique sous `docs/` (par exemple `blocks/programmation-et-logique/programme/`) : les familles contiennent leurs catégories, qui contiennent les fiches ; les noms d'affichage ne servent pas d'identifiants. Il comprend un filtre textuel, le rendu des titres, tableaux, listes, blocs de code, citations, liens internes, images et ancres. Le frontmatter sert au titre mais n'est pas rendu brut. Les images locales sont incluses dans le build et les liens vers les documents deviennent des URLs de consultation. Les liens source vers l'extérieur du répertoire pointent vers GitHub.

La page `/docs/` réunit les liens de démarrage, les cinq familles de blocs et l’index complet de `docs/README.md`. Le nombre de fiches se calcule à partir du catalogue. Le chemin `docs/technique/architecture.md` devient `/docs/technique/architecture/` et les `README.md` imbriqués donnent accès au dossier correspondant.

Le lecteur fonctionne dans le navigateur à partir du catalogue embarqué dans Nuxt. L’accès direct à une fiche charge l’application, qui affiche le Markdown local et enrichit ensuite le code et les diagrammes. Les liens vers la documentation et les fiches de blocs utilisent des routes distinctes.

Sur ordinateur, le sommaire de 380 px maximum et l’article sont séparés de 24 px. L’accueil mobile les présente l’un au-dessus de l’autre. Lors de la consultation d’une fiche sur mobile, le menu ouvre le sommaire par-dessus le texte. Les onglets conservent leurs recherches séparément. La recherche IA n’apparaît que pour un utilisateur connecté ayant activé la préférence. Sa réponse et ses sources défilent à l’intérieur du sommaire.

La marque « Arduino Block / Doc » renvoie à l’accueil. Les visiteurs peuvent se connecter et les utilisateurs authentifiés accéder au profil ou se déconnecter. Le pied de chaque fiche centre le libellé et le lien vers la source Markdown sur 45 px. Le pied de page général reprend les liens du site.

## Contraintes et limites

Le Markdown est rendu avec un parseur dédié et assaini avant injection dans le DOM pour interdire le JavaScript ou le HTML dangereux. Aucune modification des blocs, stores ou code Arduino. Aucun serveur de documentation distinct. Les autres ressources référencées hors `docs/` sont ouvertes sur GitHub.

## Validation

Vérifier automatiquement l'exhaustivité du catalogue, les chemins relatifs, les images, la sécurité des liens et du HTML, le chargement direct dans Nuxt ainsi que les parcours desktop, tablette et mobile. Contrôler le pictogramme et le suffixe « Doc » sur les pages de documentation, le suffixe « Studio » dans l’éditeur, et le retour à la home depuis le lien de marque (SPEC-90).

## Références

[`docs/README.md`](../README.md) · [`app/app.vue`](../../app/app.vue) · [`lecteur de documentation`](../../app/pages/docs/[[...slug]].vue)
