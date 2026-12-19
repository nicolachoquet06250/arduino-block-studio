---
id: "SPEC-54"
titre: "SPEC-54 — Consultation de la documentation sur le site"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# SPEC-54 — Consultation de la documentation sur le site

## Contexte

La documentation Markdown du répertoire `docs/` est actuellement consultable principalement sur GitHub. Les visiteurs doivent pouvoir la parcourir avec le thème d'ArduinoBlock Studio.

## Objectifs

Exposer tous les fichiers `.md` de `docs/` (y compris ses sous-dossiers) sur `/docs/*`, dans une interface responsive cohérente avec le site.

## Description

Le lecteur présente une navigation hiérarchique **sans répertoire dupliqué**, avec un nœud unique pour chaque chemin physique sous `docs/` (par exemple `blocks/programmation-et-logique/programme/`) : les familles contiennent leurs catégories, qui contiennent les fiches ; les noms d'affichage ne servent pas d'identifiants. Il comprend un filtre textuel, le rendu des titres, tableaux, listes, blocs de code, citations, liens internes, images et ancres. Le frontmatter sert au titre mais n'est pas rendu brut. Les images locales sont incluses dans le build et les liens vers les documents deviennent des URLs de consultation. Les liens source vers l'extérieur du répertoire pointent vers GitHub.

La racine `docs/README.md` devient `/docs/`, le fichier `docs/technique/architecture.md` devient `/docs/technique/architecture/` et les `README.md` imbriqués deviennent la route du répertoire. Ces chemins sont relatifs au préfixe Vite `/arduino-block-studio/` sur GitHub Pages.

Le build crée une page HTML statique par route afin que l'accès direct aux URLs profondes fonctionne sans règle de réécriture côté serveur. Ce HTML comprend désormais aussi les balises Open Graph et X/Twitter correspondant au titre, au résumé et à l'URL de chaque document ([spécification sociale](opengraph-social-sharing.md)), utilisables sans exécuter Vue.

Le bandeau supérieur des pages de documentation réutilise le composant `BrandMark.vue` de l’éditeur avec le pictogramme officiel et « Arduino Block » sur la première ligne, mais « Doc » sur la deuxième. Depuis [SPEC-90](90-header-documentation-liens-aide.md) (Nicolas 2026-12-19), le lien de marque pointe sur la home, plus l'éditeur, et la droite du header porte la vignette profil / déconnexion (connecté) ou Se connecter / Essayer gratuitement (déconnecté), sans boutons Documentation / Éditeur. Le pictogramme et le mot-symbole « Arduino Block / Doc » restent visibles jusque sur les écrans de smartphone, tandis que l’éditeur conserve sa règle existante de masquage du mot-symbole sous 420 px pour préserver ses nombreuses actions.

Le pied de page de chaque fiche mesure `45px` de hauteur, sans padding supérieur. Il centre verticalement son libellé et son lien vers la source Markdown, y compris lorsque la largeur impose un retour à la ligne.

## Contraintes et limites

Le Markdown est rendu avec un parseur dédié et assaini avant injection dans le DOM pour interdire le JavaScript ou le HTML dangereux. Aucune modification des blocs, stores ou code Arduino. Aucun serveur de documentation distinct. Les autres ressources référencées hors `docs/` sont ouvertes sur GitHub.

## Validation

Vérifier automatiquement l'exhaustivité du catalogue, les chemins relatifs, les images, la sécurité des liens et du HTML, la présence des pages dans `dist/` ainsi que les parcours desktop, tablette et mobile. Contrôler le pictogramme et le suffixe « Doc » sur les pages de documentation, le suffixe « Studio » dans l’éditeur, et le retour à la home depuis le lien de marque (SPEC-90).

## Références

[`docs/README.md`](../README.md) · [`app/app.vue`](../../app/app.vue) · [`vite.config.ts`](../../vite.config.ts)
