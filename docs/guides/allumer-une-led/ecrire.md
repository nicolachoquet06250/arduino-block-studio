---
id: GUIDE-LED-WRITE
titre: "Écrire sur une broche digitale"
type: guide
statut: implémenté
mise_a_jour: 2026-12-22
---

# Écrire sur une broche digitale

## Contexte

Pour allumer une LED intégrée à l’Arduino Uno R3, [configurez la broche 13 en sortie](configurer.md). Une écriture au niveau haut allume le voyant **L** de la carte.

## Objectifs

Allumer le voyant au démarrage puis vérifier comment l’éteindre.

## Description

1. Dans **Broches & E/S**, prenez **Ecrire Broche Numérique**.
2. Glissez ce bloc dans **Setup**, juste après **Configurer Broche**.
3. Choisissez la broche **13** et le niveau **HIGH**. Lancez le simulateur.
4. Pour éteindre le voyant, remplacez **HIGH** par **LOW** et relancez le programme.

## Contraintes et limites

La LED intégrée dispose déjà d’une résistance. Si vous préférez une LED externe, débranchez la carte avant de la câbler. Reliez la broche 13 à l’anode par une résistance de 220 Ω et la cathode à GND.

## Validation

Pour le premier essai, le code C++ généré doit contenir ces deux instructions dans cet ordre.

```cpp
pinMode(13, OUTPUT);
digitalWrite(13, HIGH);
```

Le voyant reste allumé jusqu’à la prochaine écriture au niveau bas ou la mise hors tension.

## Références

- [Ecrire Broche Numérique dans la palette](../../blocks/materiel-et-controle/broches-et-e-s/ecrire-broche-numerique.md)
- Bloc `digital_write` dans `shared/data/blocks.ts` et `app/services/arduinoCode.ts`.
