---
id: SPEC-04
titre: "SPEC-04 — Glisser-déposer, ordre et imbrication"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# SPEC-04 — Glisser-déposer, ordre et imbrication

## Contexte

La palette permet d’ajouter des blocs. Le canevas permet de les réordonner, de les imbriquer ou de copier une valeur dans une expression.

## Objectifs

Montrer une seule destination admissible avant le lâcher. Le survol doit préserver le programme et son historique. Un dépôt valide doit pouvoir être annulé en une opération.

## Description

### Geste et repère

À la souris, le glisser-déposer HTML5 transmet `{ action: 'add', key }` ou `{ action: 'move', id }` en JSON dans `text/plain`. Le geste interne mémorise sa source jusqu’au lâcher pour fonctionner pendant la phase où le navigateur protège le contenu transféré. Les dépôts directs acceptent également une clé de définition brute.

Au doigt ou au stylet, maintenir une carte une seconde puis la déplacer d’au moins 9 px. Un déplacement supérieur à 9 px avant la fin du délai laisse le navigateur gérer le défilement. Une pastille portant le nom et la couleur du bloc reste décalée du doigt pour dégager la destination.

Un trait turquoise signale le bord d’insertion au-dessus ou au-dessous d’une carte. Un anneau signale une zone enfant ou un champ. L’élément retenu reçoit `data-drop-magnet` avec la valeur `above`, `below`, `inside` ou `field`.

### Choix de la destination

Les distances sont mesurées en pixels CSS dans la fenêtre, à partir des rectangles affichés après zoom et défilement. Le rayon d’attraction est de 18 px à la souris et de 26 px au doigt ou au stylet.

- Un champ explicitement visé est prioritaire. Une valeur incompatible y est refusée sans déplacer la source. Le repère de rejet rouge précise le type attendu quand celui-ci est connu.
- Sur une carte, une valeur peut rejoindre le champ compatible le plus proche du même bloc. Les champs masqués sont ignorés. Deux champs compatibles à égale distance ne déclenchent aucune insertion. Le bord extérieur de 4 px reste disponible pour réordonner les blocs.
- Une zone enfant est visée directement ou par proximité si elle est plus proche que le bord extérieur. Sinon, la moitié supérieure ou inférieure de la carte détermine la position.
- Entre deux cartes, le bord le plus proche détermine l’indice d’insertion. Sur le fond libre, le dépôt ajoute en fin de liste, à la racine ou dans la fonction active.
- Hors du canevas, le geste n’insère rien. La corbeille conserve son traitement de suppression pour les blocs existants.

### Validation et historique

L’aperçu consulte les mêmes règles du magasin que les actions d’ajout, de déplacement et de modification d’expression. Le magasin contrôle le conteneur, l’ordre des branches conditionnelles, les racines Setup et Loop et l’absence de cycle. Il corrige l’indice après retrait d’un bloc de sa liste d’origine et met à jour `parentId`.

Le dépôt dans un champ copie une valeur ou une référence. Les opérandes, arguments et paramètres sont contrôlés avec leur expression englobante, son type et sa portée. L’instruction source reste à sa place. Un conteneur ne peut pas sortir une instruction de la boucle dont elle lit le compteur ni de la fonction dont elle utilise un paramètre.

La destination est recalculée au lâcher. Une annulation ou un refus efface le repère sans modifier l’arbre. Une insertion valide passe une seule fois par le magasin et l’historique habituel.

## Contraintes et limites

L’aimantation est locale au canevas affiché. Elle ne modifie ni le format enregistré du projet ni le code généré pendant le survol. Un transfert externe dépourvu de source interne conserve le traitement direct du composant.

## Validation

Les tests [Vitest](../../tests/unit/dropMagnet.test.ts) vérifient les distances, l’ordre, les champs imbriqués, les restrictions structurelles et l’annulation des gestes. Les tests [Playwright](../../tests/e2e/dropMagnet.spec.ts) vérifient le repère et le résultat d’un dépôt dans Chromium sur ordinateur, mobile et tablette.

## Références

[useBlockDnD.ts](../../app/composables/useBlockDnD.ts) · [dropMagnet.ts](../../app/services/dropMagnet.ts) · [workspace.ts](../../app/stores/workspace.ts) · [WorkspaceBlock.vue](../../app/components/WorkspaceBlock.vue) · [WorkspaceCanvas.vue](../../app/components/WorkspaceCanvas.vue)
