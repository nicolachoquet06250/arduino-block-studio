---
id: TECH-GENERATION_CODE
titre: "Générateur Arduino : règles et dépendances"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Générateur Arduino : règles et dépendances

## Contexte

Le panneau code expose un sketch `.ino` produit à partir de l’arbre.

## Objectifs

Détailler le mapping du modèle vers l’API Arduino et les dépendances.

## Description

### Pipeline

1. Parcourir récursivement les blocs pour détecter les servos et les matrices.
2. Construire les includes (`Arduino.h` obligatoire ; `Servo.h`, `LedControl.h` conditionnels).
3. Déclarer `Servo servoPinN;`, `LedControl lc = LedControl(12, 11, 10, 1);` et chaque table de 8 octets de matrice.
4. Produire `setup()` et `loop()` ; les blocs racines autres que `setup` ou `loop` s’exécutent dans `loop()`.
5. Injecter les initialisations périphériques dans `setup()` avant les instructions de l’utilisateur.

| Type | Instructions produites |
|---|---|
| `pin_mode` | `pinMode(pin, INPUT/OUTPUT);` |
| `digital_write` | `digitalWrite(pin, HIGH/LOW);` |
| `analog_write` | `analogWrite(pin, valeur);` |
| `delay` | `delay(ms);` |
| `serial_begin` | `Serial.begin(baud);` |
| `serial_print` | `Serial.println(...);` avec interpolation `{A0}` via `analogRead(A0)` |
| `servo_write` | `servoPinN.write(angle);` |
| `matrix_draw`, `matrix_custom` | `lc.setIntensity` + boucle `lc.setRow` |

`matrix_custom` emploie un identifiant nettoyé par `sanitizeIdentifier`, préfixé si son premier caractère n’est pas autorisé ; chaque occurrence reçoit un suffixe unique.

### Opérations et expression typée

Les cinq opérations arithmétiques produisent des expressions C++ parenthésées dans les valeurs de champs, les conditions, les indices et la sortie série. Les `FieldOperation` autorisent l'imbrication ainsi que les références de variables/constantes du même type que les autres champs. La division convertit le numérateur en `float` ; le modulo convertit les opérandes en `long`. Un diviseur nul produit `0` dans les deux cas. Le générateur n’émet pas d’instruction pour un bloc d’opération isolé : il sert de source à copier dans un champ.

### Bornes et échapement

Broches numériques `0..99` ; PWM `0..255` ; délai `0..60000` ms ; baud `300..2000000` ; angle servo `0..180` ; intensité matrice `1..15`. Les chaînes C++ échappent les antislashs, guillemets et retours ligne.

### Déclarations de fonctions

`generateArduinoCode` émet les prototypes Arduino `float ab_fn_<nom>(<type> ab_param_<id>, ...);` avant `setup()`, suivis des corps de fonctions et des appels. Un bloc Return génère `return <expression>;` ; le corps contient un `return 0;` final par défaut. Les références de paramètres dans les valeurs sont compilées vers les identifiants de paramètres de la signature. Les conteneurs `function_def` sont exclus des instructions implicites de `loop()`.

## Contraintes et limites

Le service ne compile pas les sketches et ne vérifie pas les capacités physiques de chaque broche de carte. `LedControl` doit être installé côté IDE Arduino. Les broches MAX7219 sont fixes : DIN 12, CLK 11, CS 10.

## Validation

[arduinoCode.test.ts](../../tests/unit/arduinoCode.test.ts) décrit sept scénarios dont includes, unicité des motifs, ordre et chaînes ; exécution effective non attestée.

## Références

[Service](../../app/services/arduinoCode.ts) · [Catalogue](../../shared/data/blocks.ts) · [Exemples](../../shared/data/examples.ts)
