---
id: "SPEC-55"
titre: "SPEC-55 — Diagrammes Mermaid interactifs et coloration syntaxique"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# SPEC-55 — Diagrammes Mermaid interactifs et coloration syntaxique

## Contexte

Le lecteur web de la documentation (`/docs/*`) affiche aujourd'hui les clôtures de code Markdown sous forme de texte. Les diagrammes `mermaid` et les extraits dans des langages de programmation nécessitent un rendu adapté.

## Objectifs

Transformer les blocs `mermaid` en diagrammes SVG interactifs (zoom avant, zoom arrière, réinitialisation, déplacement par glisser-déposer / pointeur) et colorer les blocs de code dans la syntaxe de leur langage.

## Description

La détection s'appuie sur le langage déclaré après les trois accents graves Markdown. Mermaid et le moteur de coloration sont chargés **à la demande**, uniquement pour les pages en ayant besoin. Les diagrammes restent intégrés dans le thème du site et sont navigables à la souris, au tactile et via des boutons accessibles au clavier. Les libellés de nœuds, de groupes et de liens doivent conserver un contraste élevé (texte clair sur fond sombre), y compris après assainissement du SVG par DOMPurify. Le texte doit être préservé dans le SVG et lisible sans modifier les couleurs du thème de l'éditeur. Le code coloré conserve sa sélection et sa copie ; les langages inconnus restent lisibles sans coloration.

Le zoom avant par bouton ou molette est sans plafond. La réduction s’arrête à 35 % et la réinitialisation revient à 100 %.

Un diagramme non interprétable montre un message d'erreur et conserve son code source, sans bloquer les autres diagrammes ni le document. L'HTML et le SVG produits restent assainis.

## Contraintes et limites

Préserver le traitement Markdown et les liens existants, ne pas changer le contenu de `docs/` et isoler les dépendances du lecteur pour ne pas augmenter le chargement initial de l'éditeur.

## Validation

Tests sur l'identification de langages, la sécurité du rendu, les boutons et le glisser-déposer ; E2E desktop/tablette/mobile sur `/docs/technique/architecture/`.

## Références

[SPEC-54](54-portail-documentation-web.md) · [Documentation de l'architecture](../technique/architecture.md)
