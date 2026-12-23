---
id: GUIDE-LED-OUTPUT
titre: "Configurer une broche (entrée / sortie)"
type: guide
statut: implémenté
mise_a_jour: 2026-12-22
---

# Configurer une broche (entrée / sortie)

## Contexte

Pour allumer une LED avec une Arduino Uno R3, commencez par choisir la broche qui la commande. La LED intégrée repérée **L** est reliée à la broche numérique 13. Elle permet de tester le programme sans câblage externe.

## Objectifs

Préparer la broche 13 pour lui envoyer un signal depuis le programme.

## Description

1. Dans **Broches & E/S**, faites glisser **Configurer Broche** dans **Setup**.
2. Sélectionnez la broche **13** et le mode **Sortie** (`OUTPUT`).
3. Placez ensuite le bloc qui va [écrire sur la broche](ecrire.md).

Le programme exécute **Setup** une seule fois à chaque démarrage. La broche conserve son mode jusqu’à ce qu’une autre instruction le modifie.

## Contraintes et limites

Le mode **Entrée** (`INPUT`) sert à lire un signal, par exemple celui d’un bouton. Le mode **Entrée avec rappel** (`INPUT_PULLUP`) active en plus la résistance interne de rappel au niveau haut.

## Validation

Le code C++ généré doit contenir `pinMode(13, OUTPUT);` dans `setup()`, avant la première écriture sur la broche 13.

## Références

- [Configurer Broche dans la palette](../../blocks/materiel-et-controle/broches-et-e-s/configurer-broche.md)
- Bloc `pin_mode` dans `shared/data/blocks.ts` et `app/services/arduinoCode.ts`.
