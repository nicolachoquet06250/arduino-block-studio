---
id: "ADR-0041"
titre: "Éditeur markdown des pages légales : marked + DOMPurify déjà dans le stack, WYSIWYG maison, images en base"
type: adr
statut: adopté
mise_a_jour: "2026-12-19"
---

# Éditeur markdown des pages légales : marked + DOMPurify déjà dans le stack, WYSIWYG maison, images en base

## Contexte

SPEC-84 demande un WYSIWYG markdown complet (toutes options de mise en
page, upload et placement d'images locales), markdown + aperçu
interprété côte à côte, rendu client sanitisé dans le thème, accès
propriétaire uniquement. Le stack contient déjà `marked` 15 et
`dompurify` 3 (documentation du produit, `app/services/docsMarkdown.ts`).

## Objectifs

Aucune dépendance lourde injustifiée, un seul moteur de rendu pour
l'aperçu et le client (ce que le propriétaire voit est ce que le client
lit), sécurité par construction, SSR des pages légales préservé.

## Description

### Décision constatée

- Rendu : instance `Marked` dédiée (GFM : tableaux, listes de tâches,
  barré) + extensions maison alignement `::: centre`, souligné `++`,
  surligné `==`, directives d'image dans le titre markdown
  (`largeur:50% placement:flottant-droite`). Le HTML brut est échappé,
  les URL filtrées par schéma ; DOMPurify en liste blanche stricte en
  défense en profondeur côté navigateur. Le rendu fonctionne en SSR
  (aucun `window` requis) : les pages légales restent rendues serveur.
- Éditeur maison Vue (CSS Modules, thème SaaS, aucune carte
  imbriquée) : vue markdown + aperçu côte à côte par défaut, mode
  visuel contenteditable resérialisé en markdown, aperçu plein écran.
- Images en base MySQL (mediumblob, migration Drizzle 0008), servies
  par une route contrôlée (publique si référencée par une page publiée,
  aperçu propriétaire sinon, 404 sinon) : aucun répertoire d'upload à
  sécuriser sur l'hébergement Alwaysdata, sauvegarde avec la base.
- Droits : nouvelle capacité `legal_pages` propriétaire seul dans la
  matrice existante (même mécanisme que les prix, ADR-0031).

### Conséquences

- Zéro nouvelle dépendance, bundle inchangé hors code du lot.
- Le markdown est la source de vérité unique ; le mode visuel est une
  vue éditable, pas un second format.
- Limites assumées : pas de HTML libre ni d'embed, `execCommand` pour
  le visuel, images en base adaptées à un petit volume.

### Autres options

- Toast UI Editor / Vditor / Milkdown Crepe / TipTap+markdown : WYSIWYG
  markdown complet mais 300 Kio à plus d'1 Mio de JS, thèmes étrangers
  au produit à surcharger, sanitisation et SSR à rebrancher, upload à
  adapter quand même. Rejetés : coût disproportionné pour trois pages
  légales alors que marked+DOMPurify sont déjà là.
- Stockage fichiers sur disque Alwaysdata : chemins, droits, nettoyage
  et sauvegarde à gérer hors base. Rejeté au profit du mediumblob borné
  (5 Mio/image) et du service contrôlé.

## Contraintes et limites

Voir SPEC-84 : HTML brut échappé, SVG refusé, volume d'images borné.

## Validation

UNIT-SAAS-LEGAL-04/05/08 (rendu, sanitisation, aller-retour),
COMP-SAAS-LEGAL-01 (aperçu = rendu client), E2E-SAAS-39.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) ·
[ADR-0029](0029-separation-dashboard-client-super-admin.md) ·
`app/services/legalMarkdown.ts` · `app/services/docsMarkdown.ts`
