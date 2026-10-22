---
id: "SPEC-VR-RETICLE-01"
titre: "Réticule de sélection animé au centre de l’atelier sur navigateur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Réticule de sélection animé dans l’atelier VR sur navigateur

## Contexte

Sur PC et mobile, les déplacements s’effectuent à la première personne. L’utilisateur doit distinguer un objet réellement sélectionnable d’un simple décor, sans dépendre d’un curseur souris libre.

## Objectifs

Afficher un viseur technologique circulaire cyan centré sur l’écran, inspiré du motif fourni. Signaler par une animation qu’un objet cliquable est dans l’axe du regard et à portée d’interaction.

## Description

### Comportement

Le HUD `#browser-reticle` est positionné à 50 % de la largeur et de la hauteur de la fenêtre. Il ne capte aucun événement de pointeur. Ses arcs, points lumineux et anneaux sont fixes au repos et s’animent en rotation et pulsation dans l’état `ready`.

Le `BrowserReticle` réalise à chaque frame un raycast au centre de la caméra principale sur les véritables meshes d’interaction : boutons `SpatialCanvas.interactiveMeshes()` et `chairHitbox` du modèle FBX. La distance maximale de sélection est de **3,2 mètres**. Au-delà, l’état `out-of-range` reste non actif. Sans cible, l’état est `idle`.

Sur PC, la sélection du mesh visé fonctionne au clic quand le Pointer Lock FPS est acquis. Sur mobile, un tap bref sur la scène lance l’action, mais jamais un glissement du regard.

Lorsque « Voir les blocs » affiche l'éditeur sur l'écran incurvé de l'atelier, le même HUD suit les coordonnées réelles de la souris non verrouillée ou du doigt actif ; en Pointer Lock, il conserve le centre de la vue. Le survol de la dalle FBX est résolu par raycast et coordonnées UV dans `CurvedMonitorEditor.hoverBrowserAt`, en réutilisant les zones déjà utilisées pour cliquer / faire glisser / saisir. Le réticule devient compact (19–28 px), même au-dessus d'une zone vide. Il tourne et pulse **uniquement** si cette zone est cliquable ou focusable ; sur un champ texte/nombre ou la recherche, la couleur change aussi. Le curseur système PC est masqué seulement quand la souris survole la dalle ; il réapparaît immédiatement hors écran ou si l'éditeur est fermé. Les tapotements sur la dalle sont gérés par l'éditeur et ne déclenchent pas accidentellement un bouton spatial au centre du regard. La main levée en tactile restaure le HUD de navigation par défaut. Les éléments masqués, un XR natif et les préférences de réduction de mouvement sont pris en compte. En casque, l’overlay 2D est masqué pour ne pas perturber la stéréoscopie.

## Contraintes et limites

Le raycast ne concerne que les hitboxes interactives enregistrées. Il ne fournit pas un test d’occlusion général par chaque matériau du modèle FBX et n’ajoute pas de réticule stéréoscopique aux casques. Le véritable confort du pointeur reste à confirmer sur PC et smartphones physiques.

## Validation

`tests/unit/vrReticle.test.ts` vérifie les états de portée, la détection du tap et l’intégration. Le test Playwright `tests/e2e/vr-browser-navigation.spec.ts` vérifie la présence, le centrage et la transparence aux interactions de l’overlay sur les différents profils. Les builds et les pipelines GitHub Actions fournissent les vérifications d’intégration.

## Références

[Contrôleur](../../vr/src/browserReticle.ts) · [États et portée](../../vr/src/reticleState.ts) · [HUD](../../vr/index.html) · [Styles](../../vr/src/style.css) · [Tests](../../tests/unit/vrReticle.test.ts)
