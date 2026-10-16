---
id: "BLOCK-BUTTON_DEBOUNCE"
titre: "Bloc Arduino — Bouton anti-rebond"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Bouton anti-rebond

## Contexte

Bloc `button_debounce` proposé dans la catégorie **Broches E/S** de la palette ArduinoBlock Studio.

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `button_debounce`

## Objectifs

Filtre les rebonds électriques d'un bouton numérique et permet de détecter son état stable ou un événement de transition.

## Description

### Apparence dans la palette de gauche

![Bloc Bouton anti-rebond dans la palette](images/button_debounce-palette.png)

## Modes d'utilisation

### Est appuyé

Retourne vrai si l'état du bouton est stabilisé dans le niveau actif.

![Bloc Bouton anti-rebond en mode Est appuyé](images/button_debounce-pressed.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `pin` | Broche | Aucune |
| `active` | Niveau actif | Aucune |
| `debounce` | Anti-rebond | ms |

**Sortie :** bool.

### Vient d'être appuyé

Produit une impulsion logique lors d'un front d'appui validé par l'anti-rebond.

![Bloc Bouton anti-rebond en mode Vient d'être appuyé](images/button_debounce-just_pressed.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `pin` | Broche | Aucune |
| `active` | Niveau actif | Aucune |
| `debounce` | Anti-rebond | ms |

**Sortie :** bool.

### Vient d'être relâché

Produit une impulsion logique lors d'un front de relâchement validé par l'anti-rebond.

![Bloc Bouton anti-rebond en mode Vient d'être relâché](images/button_debounce-just_released.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `pin` | Broche | Aucune |
| `active` | Niveau actif | Aucune |
| `debounce` | Anti-rebond | ms |

**Sortie :** bool.

### Génération C++ Arduino

Le générateur utilise : `digitalRead() + millis() + état persistant`.

## Contraintes et limites

Les niveaux HIGH/LOW dépendent du câblage. En mode actif LOW, le code utilise INPUT_PULLUP ; en actif HIGH, une résistance de rappel externe est nécessaire.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
