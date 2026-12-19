---
id: SPEC-66
titre: "SPEC-66 — Import d'un sketch `.ino` vers les blocs"
type: specification
statut: en cours
mise_a_jour: 2026-12-18
---

# SPEC-66 — Import d'un sketch `.ino` vers les blocs

## Contexte

ArduinoBlock Studio génère un sketch C++ à partir d'un arbre de blocs (`app/services/arduinoCode.ts`, voir [SPEC-17](17-generation-arduino.md)), et l'exporte en `.ino` ([SPEC-18](18-export-ino.md)). Le chemin inverse n'existe pas : un sketch écrit à la main ou dans l'IDE Arduino ne peut pas être repris dans l'éditeur visuel. Cette spécification définit l'import d'un fichier `.ino` vers des blocs, avec un sous-ensemble C++ explicite, un rapport d'import sans perte silencieuse, et un aller-retour vérifiable par régénération.

Le flux d'entrée est contraint par [ADR-0022](../adr/0022-import-creation-projet-uniquement.md) : l'import n'a lieu qu'à la création d'un nouveau projet. Le parser retenu est décrit par [ADR-0021](../adr/0021-choix-parser-import-ino.md).

## Objectifs

- Reconstruire un arbre de blocs valide (`shared/types/blocks.ts`) à partir d'un sketch `.ino` du sous-ensemble supporté.
- Traduire fidèlement les structures, les appels Arduino courants, les variables, les constantes, les fonctions et les expressions, en respectant la validation stricte des types ([SPEC-46](46-validation-stricte-types-valeurs.md)).
- Ne jamais perdre silencieusement du code : chaque ligne non traduisible est listée dans un rapport d'import présenté avant la création du projet.
- Valider l'import par aller-retour : les blocs reconstruits régénèrent un code équivalent au sketch d'origine pour la partie traduite.
- N'offrir l'import que dans le flux de création de projet, jamais dans un projet déjà ouvert.

## Description

### Comportement

#### Point d'entrée unique : la création de projet

L'import est proposé uniquement dans la modale « Mes projets » (`app/components/ProjectsModal.vue`), dans la zone de création, à côté de « projet vide » et des exemples : un seul bouton « Importer .ino/.hex » et un seul champ fichier acceptant les deux extensions (demande Nicolas 2026-12-18 ; le `.hex` est défini par [SPEC-67](67-import-hex.md)). Le comportement suit l'extension du fichier choisi : `.ino` → import sketch (cette spec), `.hex` → import firmware, toute autre extension → erreur claire nommant l'extension refusée, sans aperçu ni projet créé. Le sélecteur de fichier local accepte un seul fichier, 2 Mo maximum comme l'import JSON de [SPEC-56](56-gestion-projets.md). L'import reste réservé aux plans Maker et Classe & Pro : bouton désactivé et garde dans le handler en démo et en Découverte.

Le déroulement est le suivant :

1. Lecture du fichier en local (`File.text()`), sans envoi réseau.
2. Analyse par le service d'import (voir « Pipeline d'import ») : reconstruction des blocs et production du rapport d'import.
3. Écran de prévisualisation dans la modale : nombre de blocs reconstruits, liste des lignes traduites par catégorie, rapport des lignes non traduisibles et des avertissements.
4. Confirmation (« Créer le projet ») : un projet neuf est créé via `app/stores/projects.ts` (nouvel identifiant, nom dérivé du nom de fichier sans extension, tronqué à 80 caractères comme `createProject`), pré-rempli avec les blocs reconstruits, puis ouvert. « Annuler » abandonne l'import sans créer de projet.

Le rapport d'import est affiché dans la modale et résumé par une notification ; il n'est pas persisté après fermeture de la modale, conformément à l'état non persistant hors projets ([ADR-0009](../adr/0009-etat-en-memoire.md)). Un sketch dont aucune ligne n'est traduisible peut tout de même donner lieu à un projet (setup et loop vides), uniquement après confirmation explicite de l'utilisateur face au rapport.

Il n'existe aucun bouton d'import dans l'éditeur, le panneau de code, l'en-tête ou le simulateur d'un projet déjà ouvert. Un projet existant n'est jamais modifié, fusionné ni écrasé par un import.

#### Pipeline d'import

Le service à créer `app/services/inoImport.ts` expose une fonction pure `parseIno(source: string): InoImportResult` (nom de travail ; l'agent d'implémentation confirme le nom dans le code) :

1. **Tokenisation** : suppression des commentaires (ils ne sont pas représentés dans le modèle de blocs et ne sont pas repris), reconnaissance des littéraux (nombres, chaînes, caractères), des identifiants, des mots-clés et des opérateurs. Les directives de préprocesseur (`#include`, `#define`, `#ifdef`) sont traitées séparément, jamais comme du code.
2. **Analyse syntaxique** : parser récursif-descent du sous-ensemble (voir [ADR-0021](../adr/0021-choix-parser-import-ino.md)), produisant un arbre syntaxique intermédiaire avec la position (ligne) de chaque nœud, nécessaire au rapport.
3. **Correspondance** : traduction de l'arbre vers des `Block` (`id` régénérés, `parentId` et ordre des enfants préservés, voir [ADR-0004](../adr/0004-modele-arborescent.md)).
4. **Validation** : application des invariants du store (`app/stores/workspace.ts`) et des règles de types ([SPEC-46](46-validation-stricte-types-valeurs.md)). Toute violation bloque le bloc concerné et reclasse sa ligne en « non traduisible » avec motif, au lieu d'être corrigée silencieusement.
5. **Rapport** : production de `InoImportResult` : `{ blocks, translatedCount, untranslated: [{ line, source, reason }], warnings: [{ line, message }], libraries: string[] }` (forme de travail).

L'import échoue globalement (aucun projet créé) uniquement en cas d'erreur bloquante : fichier illisible, taille dépassée, erreur de syntaxe empêchant toute analyse, ou absence de `setup()` et de `loop()`. Un sketch sans `setup()` ni `loop()` n'est pas un sketch Arduino valide pour cet import.

#### Table de correspondance C++ → `BlockKey`

Seules les formes listées ci-dessous sont traduites. Toute autre forme est non traduisible et listée dans le rapport. Les champs cités sont ceux de `shared/data/blocks.ts` ; les valeurs d'expression sont des `FieldValue` (`shared/types/blocks.ts` : littéral, `FieldReference`, `FieldOperation`, `FieldParameterReference`, `FieldFunctionCall`, `FieldBuiltin`).

| Construction C++ | Bloc reconstruit | Champs et règles |
|---|---|---|
| `void setup() { ... }` | `setup` (conteneur racine) | Les instructions deviennent ses enfants, dans l'ordre. |
| `void loop() { ... }` | `loop` (conteneur racine) | Idem. |
| `int x = 5;`, `float v = 1.5;`, `bool b = true;` … (déclaration globale ou locale, l'un des 11 types) | `variable`, mode `init` | `name`, `dataType` = type déclaré exact, `value` = expression initiale. |
| `const int X = 5;` (l'un des 11 types) | `constant`, mode `init` | `name`, `dataType`, `value`. |
| `x = <expr>;` | `variable`, mode `assign` | `name` = variable déjà déclarée ; sinon ligne non traduisible. |
| `x` en position de valeur | Référence verrouillée | `FieldReference { kind: 'reference', symbol: 'variable', mode: 'use', name }`. Une constante donne `symbol: 'constant'`. |
| `pinMode(broche, OUTPUT \| INPUT \| INPUT_PULLUP)` | `pin_mode` | `pin`, `mode`. |
| `digitalWrite(broche, HIGH \| LOW)` | `digital_write` | `pin`, `state`. |
| `analogWrite(broche, valeur)` | `analog_write` | `pin`, `val` (0–255). |
| `delay(ms)` | `delay` | `ms` (expression entière). |
| `Serial.begin(débit)` | `serial_begin` | `baud`. |
| `Serial.print(x)` / `Serial.println(x)` | `serial_print` | `msg` : littéral chaîne, ou référence / opération / appel / builtin si `x` est une expression (le générateur émet alors l'expression, voir `app/services/arduinoCode.ts`). |
| `Serial.available()` | `serial_available` (builtin) | `mode` : `count` pour la valeur brute, `boolean` pour `Serial.available() > 0`. |
| `Serial.read()` | `serial_read` (builtin) | `mode` : `read` ; `(Serial.available() > 0)` donne `mode` `available`. |
| `if (cond) { ... } else if (cond) { ... } else { ... }` | `if` / `else_if` / `else` | Chaîne contiguë `if → else_if* → else?`, sans bloc intercalé (invariant [ADR-0004](../adr/0004-modele-arborescent.md)). `left`, `operator`, `right` pour une comparaison simple ; sinon la condition devient un `op_compare` / `op_logic` en valeur. |
| `for (int i = début; i < fin; i++)` et variantes `i += pas`, `i--`, sens décroissant | `for_loop` | `start`, `end`, `step`, `mode` (`croissant`, `decroissant`, `personnalise`). Seule la forme canonique à compteur entier est traduite. Une boucle descendante (`i > fin`, `i -= pas`) devient `decroissant` avec un pas positif, y compris à pas > 1 : le mode `personnalise` à pas positif régénérerait une boucle ascendante jamais exécutée. Le pas signé n'est conservé qu'en mode `personnalise` (forme générée `(long)(pas)` avec direction conditionnelle). Un pas de signe contraire à la condition est non traduisible. |
| `while (cond) { ... }`, `do { ... } while (cond);` | `while_loop` | `mode` `while` ou `do_while`, `condition`. |
| `break;` / `continue;` | `loop_control` | `mode` `break` ou `continue`. |
| `switch (v) { case n: ... default: ... }` | `switch_control` + `switch_branch` | `value` ; chaque branche `mode` `case` / `default`, `value`. Le fall-through (branche sans `break`, étiquettes groupées) est préservé par duplication du corps des branches suivantes dans la branche qui enchaîne, le générateur ajoutant `break` à chaque branche. Les corps de branche entre accolades émis par le générateur (`case n: { ... break; }`) sont normalisés avant la détection du fall-through, de sorte qu'un sketch exporté par le Studio se réimporte ; un `break` inconditionnel entre accolades termine la branche. Un `break` conditionnel (dans un `if`, même entre accolades) est non traduisible et listé dans le rapport. |
| `a + b`, `a - b`, `a * b`, `a / b`, `a % b` | `op_add`, `op_subtract`, `op_multiply`, `op_divide`, `op_modulo` | `FieldOperation { kind: 'operation', operator, left, right }` en valeur. La précédence et les parenthèses sont respectées par le parser. |
| `a == b`, `!=`, `>`, `>=`, `<`, `<=` | `op_compare` (builtin) | `left`, `operator`, `right`. |
| `a && b`, `a \|\| b`, `!a` | `op_logic` (builtin) | `mode` `and` / `or` / `not`, `left`, `right`. |
| `millis()`, `micros()` | `time_millis`, `time_micros` (builtin) | `mode` `now` ; `millis() - t` donne `mode` `elapsed`, `from` = `t`. |
| `analogRead(broche)` | `analog_read` (builtin) | `pin` (`A0`–`A5`). |
| `digitalRead(broche)` | `digital_read` (builtin) | `pin`, `mode` `normal` ; `digitalRead(b) == LOW` dans une condition donne `mode` `inverse`. |
| `map(v, a, b, c, d)` | `op_map` (builtin) | `mode` `long` ; `ab_mapFloat` / `ab_mapDouble` (code généré) donnent `float` / `double`. |
| `random(max)`, `random(min, max)` | `random_number` (builtin) | `mode` `max` ou `range`, `min`, `max`. |
| `abs(x)`, `min(a, b)`, `max(a, b)`, `sqrt(x)`, `pow(a, b)`, `round(x)` | `math_function` (builtin) | `mode`, `value`, `other`. |
| `constrain(x, min, max)` | `constrain_value` (builtin) | `mode` `long` ou `float` selon le type, `value`, `min`, `max`. |
| `tone(broche, freq)`, `tone(broche, freq, durée)`, `noTone(broche)` | `buzzer` | `pin`, `mode` `timed` / `continuous` / `stop`, `frequency`, `duration`. |
| `EEPROM.read(a)`, `EEPROM.write(a, v)`, `EEPROM.update(a, v)`, `EEPROM.get(a, var)`, `EEPROM.put(a, var)` | `eeprom_memory` | `mode` `read` / `write` / `update` ; `get` est traduit comme `read` et `put` comme `write`, avec un avertissement dans le rapport (sémantique multi-octets approchée, voir « Cas limites »). `address`, `value`. |
| `attachInterrupt(pin, f, RISING \| FALLING \| CHANGE \| LOW)` | `external_interrupt` | `mode` `attach`, `pin` (2 ou 3), `edge`. La fonction `f` doit être une fonction du sketch ; le lien appelant → ISR n'est pas représenté dans le modèle et fait l'objet d'un avertissement. `detachInterrupt(pin)` donne `mode` `detach`. |
| `tone` déjà couvert ; `pulseIn(broche, HIGH \| LOW [, timeout])` | `pulse_measure` | `mode`, `pin`, `timeout`. |
| `bitRead / bitSet / bitClear / bitWrite`, `x << n`, `x >> n` | `bit_manipulation` (builtin) | `mode` `read` / `set` / `clear` / `toggle` / `shl` / `shr`, `value`, `index`. |
| `a \| b`, `a & b` | `bitwise_logic` (builtin) | `mode` `or` / `and`, `left`, `right`. |
| `(int)x`, `(long)x`, `(float)x`, `(double)x`, `(bool)x`, `(char)x`, `(byte)x` | `type_converter` (builtin) | `mode` = type cible, `value`. |
| `T nom(params) { ... return expr; }` | `function_def` (conteneur) | `name`, `returnType` = type de retour exact (`void` admis comme définition sans valeur de retour). Les paramètres deviennent des enfants `param` (`name`, `dataType`), dans l'ordre de la signature. `return expr;` devient `function_return` (`value`). |
| `nom(args)` en instruction | `function_call` | `functionId` = fonction déclarée dans le sketch ; chaque argument remplit `arg_<parameterId>`. Un appel de fonction inconnue est non traduisible. |
| `nom(args)` en valeur | `FieldFunctionCall { kind: 'function', functionId, args }` | Mêmes règles ; le type de retour doit correspondre exactement au type attendu ([SPEC-46](46-validation-stricte-types-valeurs.md)). |
| `T nom[N] = { ... };`, `nom[i]`, `nom[i] = v` | `array_data` | `mode` `declare` / `get` / `set`, `name`, `size`, `index`, `value`. |
| `lcd.init()`, `lcd.backlight()`, `lcd.clear()`, `lcd.setCursor(c, r)`, `lcd.print(x)` sur un objet `LiquidCrystal_I2C` | `lcd_i2c` | `mode` `begin` / `print` / `cursor` / `clear` / `backlight`, `address`, `columns`, `message`, `column`, `row`, `state`. Voir « Cas limites » : seul l'usage de base est traduit, pas la bibliothèque elle-même. |
| `Servo` : `s.attach(broche)`, `s.write(angle)` | `servo_write` | `pin`, `angle`. L'objet `Servo` déclaré est reconnu ; `attach` ne crée pas de bloc séparé. |
| Motif matrice généré : `lc.setIntensity(0, b); for (row…) lc.setRow(0, row, matrix_<nom>_<n>[row]);` | `matrix_draw` ou `matrix_custom` | Si `<nom>` est un préréglage et que le tableau `matrix_<nom>_<n>[8]` correspond à ses octets : `matrix_draw` (`pattern`, `brightness`). Sinon le tableau de bytes est décodé en grille 8×8 : `matrix_custom` (`name`, `grid`), jamais un motif vide silencieux ; un motif inconnu sans tableau décodable est non traduisible. |
| Opérateurs composés `+=`, `-=`, `*=`, `/=`, `%=`, `++`, `--` | `variable` mode `assign` | Réécrits en assignation équivalente (`x += 1` → `x = x + 1` sous forme d'opération). |
| Opérateur ternaire `c ? a : b` | Non traduisible en l'état | Aucun bloc ne le représente ; listé dans le rapport (point ouvert : représentation future). |

Les blocs avancés non listés (moteur pas à pas, NeoPixel, machine à états, LCD avancé, joystick, encodeur, bus SPI/I²C génériques, moteur DC, registre à décalage, temporisateur non bloquant) ne sont traduits que lorsque le code source correspond exactement à la forme émise par le générateur pour ces blocs (appels aux helpers `ab_*`, voir ci-dessous). Dans le cas général, leurs appels directs aux bibliothèques sont non traduisibles.

#### Retrait des préfixes et exclusion des helpers générés

Le générateur préfixe ses symboles (`app/services/arduinoCode.ts`) : `ab_var_<nom>`, `ab_const_<nom>`, `ab_fn_<nom>`, `ab_i_<id>` (compteur de boucle `for`), `ab_array_<nom>`, `ab_timer_<id>`. L'import retire ces préfixes pour retrouver le nom d'origine du symbole. Un identifiant utilisateur qui commencerait lui-même par `ab_` est ambigu : il est conservé tel quel et signalé par un avertissement dans le rapport (le retrait ne s'applique qu'aux symboles dont la forme correspond à un symbole généré, c'est-à-dire après vérification du contexte d'émission).

Les définitions des helpers émis par le générateur (`ab_debounce`, `ab_stepperTick`, `ab_lcdBegin`, `ab_mapFloat`, `ab_mapDouble`, `ab_wsBegin`, `ab_wsPixel`, `ab_stateChange`, …) sont du code généré, pas du code utilisateur : leurs définitions sont ignorées (mentionnées en information dans le rapport, pas en avertissement). Leurs *appels* dans le code utilisateur sont re-mappés vers le bloc d'origine : `ab_debounce(...)` → `button_debounce`, `ab_lcdBegin(...)` → `lcd_i2c` mode `begin`, `ab_mapFloat(...)` → `op_map` mode `float`, `ab_stepperBusy()` → `stepper_motor` mode `busy`. L'appel de colle `ab_stepperTick();` injecté par le générateur dans `loop()` n'a pas d'équivalent bloc et est ignoré silencieusement (information dans le rapport).

Le modèle embarqué de [SPEC-67](67-import-hex.md) est lui aussi du code généré : la déclaration `const char ABS_MODEL[] __attribute__((used, section(".abs_model"))) = "…";`, la variable volatile `ab_modelSink` et son affectation `ab_modelSink = (char)((uintptr_t)ABS_MODEL & 0xFF);` en début de `setup()` sont ignorées à la réimportation d'un sketch embarqué (informations dans le rapport, aucune ligne non traduisible). Le parser accepte pour cela un attribut GCC `__attribute__((…))` après un déclarateur, et les casts vers les types entiers standards `uintptr_t`, `intptr_t` et `size_t` (respectivement `unsigned long`, `long`, `unsigned int`).

Les marqueurs de correspondance `// ABS-MAP-BEGIN:<id>` / `// ABS-MAP-END:<id>` ([SPEC-62](62-correspondance-blocs-cpp.md)) sont des commentaires : ils sont ignorés comme tous les commentaires.

#### Inférence des types

- Une déclaration porte toujours son type en C++ : il est repris exactement comme `dataType` (l'un des 11 types de [SPEC-46](46-validation-stricte-types-valeurs.md) : `bool`, `byte`, `char`, `short`, `unsigned short`, `int`, `unsigned int`, `long`, `unsigned long`, `float`, `double`).
- Le type d'une expression est inféré pour appliquer les règles strictes de [SPEC-46](46-validation-stricte-types-valeurs.md) : littéraux (`5` → `int`, `5.0` → `float` en contexte Arduino, `true` → `bool`, `'a'` → `char`), type de retour des builtins (`analogRead` → `int`, `millis` → `unsigned long`, `digitalRead` → `int`), type déclaré des symboles référencés, type de retour déclaré des fonctions appelées.
- Une incompatibilité exacte de type (par exemple initialiser un `float` avec un `int` sans conversion explicite, ou référencer une variable d'un autre type) bloque le bloc concerné : la ligne est classée non traduisible avec le motif « type incompatible », sans correction silencieuse. Une conversion explicite `(float)x` est traduite par `type_converter` et lève l'incompatibilité.
- Le compteur d'une boucle `for` n'a pas de type stocké dans le bloc `for_loop` : il est émis comme compteur interne par le générateur ; son type déclaré dans le sketch (`int` le plus souvent) n'est pas conservé, ce qui est sans effet sur le code régénéré.
- `String`, `char*`, les classes, les `struct` et les pointeurs ne font pas partie des 11 types : toute déclaration de ces types est non traduisible.

#### Préprocesseur et bibliothèques

- `#include <Arduino.h>` : ignoré (toujours émis par le générateur).
- `#include <Servo.h>`, `#include <LedControl.h>` : reconnus, ils conditionnent les blocs `servo_write` / `matrix_draw` ; leur absence alors qu'un appel `servo` est présent est un avertissement, pas un blocage.
- `#include <EEPROM.h>` : reconnu comme support de `eeprom_memory`.
- `#include <Wire.h>` : reconnu comme support de `lcd_i2c` / `i2c_bus` ; les appels `Wire.*` directs restent non traduisibles.
- Tout autre `#include` (bibliothèque tierce) est listé dans le rapport (avertissement) avec les appels qu'il introduit classés non traduisibles.
- `#define NOM valeur` : une constante de préprocesseur dont la valeur est un littéral d'un des 11 types est matérialisée en bloc `constant` initialisé à cette valeur (les références la désignent ensuite comme une constante déclarée) ; sans cette matérialisation, le code régénéré synthétiserait la constante à 0. Sinon elle est non traduisible. Les macros fonction et `#ifdef` / `#if` / `#else` / `#endif` sont non traduisibles (le code sous condition est analysé comme du code ordinaire uniquement si la condition est statiquement vraie ; sinon il est listé comme non traduisible).
- Les déclarations d'objets de bibliothèques tierces (`LiquidCrystal_I2C lcd(...)`, `RTC_DS3231 rtc`, `HX711 balance`, …) sont non traduisibles, ainsi que tous leurs appels de méthodes, sauf les cas `lcd_i2c` et `Servo` listés dans la table.

#### Rapport d'import

Le rapport distingue trois niveaux, sans perte silencieuse :

- **Traduit** : nombre de blocs reconstruits, par catégorie (structure, variables, broches, série, contrôle, fonctions).
- **Avertissement** : construction traduite avec approximation documentée (`EEPROM.get`/`put`, `attachInterrupt`, identifiant `ab_*` ambigu, `#define`, broche ou débit hors des options proposées par la définition du bloc, `do … while`).
- **Non traduisible** : chaque ligne concernée, avec son numéro de ligne, son texte source et un motif (`bibliothèque tierce`, `type non supporté`, `syntaxe hors sous-ensemble`, `type incompatible`, `symbole non déclaré`, `fonction inconnue`).

### Données et règles métier

- Formats acceptés : un seul fichier `.ino` (extension `.ino`, contenu texte UTF-8), 2 Mo maximum. Les fichiers `.cpp` / `.h` / multi-fichiers ne sont pas acceptés.
- Le nom du projet créé dérive du nom du fichier sans extension ; à vide ou invalide, il devient « Nouveau projet » (mêmes règles que `createProject` dans `app/stores/projects.ts`).
- Les identifiants de blocs sont régénérés à l'import ; les identifiants d'origine du sketch (noms de variables, de fonctions) sont conservés comme noms de symboles, après retrait des préfixes `ab_*`.
- L'ordre des déclarations globales est préservé : les blocs `variable` / `constant` globaux sont placés avant `setup` dans l'arbre, dans l'ordre du fichier.
- Les fonctions utilisateur sont reconstruites comme onglets de fonctions (`function_def` racines, voir [SPEC-39](39-onglets-fonctions.md)) ; un appel vers une fonction définie après son point d'appel reste valide (résolution en deux passes).
- Les broches et débits hors des options proposées par les définitions de blocs (`shared/data/blocks.ts`) sont conservés dans le champ du bloc et signalés par un avertissement ; l'éditeur n'en proposera qu'un sous-ensemble lors d'une ré-édition manuelle. (Point ouvert pour l'agent d'implémentation : confirmer que le store accepte ces valeurs hors options ; sinon la ligne devient non traduisible.)
- L'import ne modifie jamais le fichier source et ne déclenche ni compilation ni simulation ni téléversement.

### Erreurs et cas limites

- Fichier vide, sans `setup()` ni `loop()`, ou erreur de syntaxe bloquante : échec global, message explicite, aucun projet créé.
- Fichier dépassant 2 Mo : refus avant lecture, message explicite.
- Nom de symbole invalide en C++ pour le modèle (mot réservé Arduino/C++, nom commençant par un chiffre) : ligne non traduisible avec motif.
- Symbole utilisé avant déclaration (hors fonctions, résolues en deux passes) : ligne non traduisible, motif « symbole non déclaré ».
- Déclaration dupliquée d'un même nom de variable, constante ou fonction : la première est conservée, les suivantes sont non traduisibles avec motif.
- Un paramètre de fonction portant le même nom qu'un global le masque dans le corps de la fonction uniquement : le global redevient visible après la fonction (sauvegarde/restauration des liaisons).
- Chaîne `if → else_if → else` rompue par un bloc ordinaire intercalé : les branches après la rupture sont non traduisibles.
- `return;` sans valeur dans une fonction `void` : non traduisible (le bloc `function_return` porte toujours une valeur) ; `return expr;` dans une fonction `void` est une erreur de type et rend la ligne non traduisible.
- `while (1);` (boucle infinie à corps vide) : traduisible en `while_loop` de condition littérale `1` sans enfant ; le cas est signalé par un avertissement car le générateur n'émet pas de corps vide de cette forme.
- Commentaires, y compris les marqueurs `ABS-MAP`, et lignes vides : ignorés, sans mention dans le rapport.
- Littéraux de caractères non ASCII ou chaînes multi-lignes : non traduisibles (le modèle attend de l'ASCII imprimable, voir [SPEC-47](47-editeurs-valeurs-types.md)).
- Division ou modulo par zéro littéral dans une expression importée : le générateur protège déjà ces cas ; l'import conserve l'expression telle quelle.

### Cas de référence : le distributeur de croquettes

Le sketch `distributeur_croquettes.ino` (projet Arduino réel : Uno + NEMA 17 + HX711 + DS3231 + LCD 2004 I²C + encodeur KY-040) sert de cas de référence pour calibrer le sous-ensemble, sans être une cible d'import complet :

- **Traduisible** : la douzaine de constantes de broches et de réglages (`const int PIN_STEP = 3;`, `const int DOSE_MIN = 50;`, `const float SEUIL_RESTANT_G = 5.0;`), les variables d'état (`int doseCible`, `bool modeReglage`, `unsigned long dernierAffichage`), `pinMode` / `digitalWrite` de `setup()`, `delay(2000)`, `delay(400)`, `Serial.begin(9600)`, les `if` / `else` de `loop()`, la boucle `for (int i = 0; i < 2; i++)`, `constrain(doseCible, DOSE_MIN, DOSE_MAX)`, `millis() - dernierClicEncodeur > 300`, `EEPROM.get` / `EEPROM.put` (avec avertissement), les fonctions `bip(int nb, int dureeMs = 120)` — le paramètre par défaut n'a pas d'équivalent dans le modèle et rend la déclaration non traduisible en l'état —, `tournerVis(int nbPas)` et `distribuer()` (corps partiellement traduisible).
- **Non traduisible** : les objets de bibliothèques tierces (`RTC_DS3231`, `LiquidCrystal_I2C`, `HX711`) et tous leurs appels (`rtc.now()`, `lcd.setCursor(...)`, `balance.get_units(...)`), `String messageStatut`, les tableaux de chaînes et `snprintf`, le type `DateTime`, `attachInterrupt(..., isrEncodeur, FALLING)` (la fonction ISR elle-même est traduisible, pas sa liaison d'interruption), `delayMicroseconds(800)`, `while (true)` à corps d'attente dans `setup()` (`while (1);` après l'erreur RTC), `volatile int encodeurDelta`.
- Ce cas montre que l'import partiel avec rapport est le comportement normal pour du code réel : le projet créé contient la structure traduisible, le reste est listé et rien n'est perdu silencieusement.

## Contraintes et limites

- **Import uniquement à la création d'un projet** ([ADR-0022](../adr/0022-import-creation-projet-uniquement.md)). Aucune action d'import n'existe dans un projet déjà ouvert ou contenant des blocs : pas de bouton dans l'éditeur, le panneau de code, l'en-tête ou le simulateur. La modale de nouveau projet est le seul point d'entrée.
- L'import ne couvre que le sous-ensemble C++ de la table de correspondance. Il n'est pas un parseur C++ général : pas de classes, pas de templates, pas de pointeurs, pas de références, pas de `struct`, pas de `String`, pas de préprocesseur conditionnel.
- Le sous-ensemble est volontairement asymétrique avec la génération : le générateur émet des constructions (helpers `ab_*`, colles de temporisation) que l'import reconnaît sans les exposer comme blocs.
- L'import est 100 % front-end, sans serveur : le fichier est lu localement et n'est jamais téléversé.
- Les commentaires du sketch d'origine sont abandonnés (non représentés dans le modèle de blocs).
- La limite de 50 projets locaux et de 2 Mo par fichier importé ([SPEC-56](56-gestion-projets.md)) s'applique aussi à l'import `.ino`.
- Le simulateur reste pédagogique ([ADR-0007](../adr/0007-simulation-pedagogique.md)) : un programme importé n'est pas plus simulé matériellement qu'un programme construit à la main.

## Validation

- Tests unitaires à créer dans `tests/unit/inoImport.test.ts` (voir `docs/exigences-tests/spec66-u01.md` à `spec66-u08.md`) : aller-retour Blink et sketch généré par le Studio, correspondance broches/série, types exacts des variables/constantes/fonctions, lignes non traduisibles listées, retrait des préfixes `ab_*` et exclusion des helpers, boucles et chaînes conditionnelles, rejet des incompatibilités de type, refus des fichiers de plus de 2 Mo.
- Tests de composant à créer dans `tests/components/projectsImport.test.ts` (voir `docs/exigences-tests/spec66-c01.md` et `spec66-c02.md`) : choix d'import dans la modale de création, prévisualisation du rapport avant création.
- Test E2E à créer dans `tests/e2e/import.spec.ts` (voir `docs/exigences-tests/spec66-e01.md`) : création d'un projet depuis un fichier `.ino` et ouverture du workspace reconstruit.
- Validation par aller-retour : pour tout sketch généré par le Studio (export `.ino` de [SPEC-18](18-export-ino.md)), importer puis régénérer avec `generateArduinoCode(blocks)` doit produire un code identique au sketch d'origine à l'exception des espaces, des commentaires et des marqueurs `ABS-MAP`. Pour un sketch externe, l'aller-retour ne porte que sur les lignes traduites.
- Cas de référence : importer `distributeur_croquettes.ino` et vérifier que les lignes listées en « Traduisible » ci-dessus produisent des blocs et que les lignes « Non traduisible » figurent toutes dans le rapport.
- Les tests ci-dessus n'existent pas encore au moment de la rédaction de cette spécification : aucun succès de test n'est affirmé ici. Exécuter `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:requirements:check`, `npm run build` et `npm run test:e2e` après implémentation.

## Références

[Modèle de blocs](../../shared/types/blocks.ts) · [Définitions des blocs](../../shared/data/blocks.ts) · [Générateur](../../app/services/arduinoCode.ts) · [Store workspace](../../app/stores/workspace.ts) · [Store projets](../../app/stores/projects.ts) · [Modale projets](../../app/components/ProjectsModal.vue) · [Export .ino](../../app/composables/useCodeExport.ts) · [SPEC-17](17-generation-arduino.md) · [SPEC-18](18-export-ino.md) · [SPEC-46](46-validation-stricte-types-valeurs.md) · [SPEC-56](56-gestion-projets.md) · [SPEC-62](62-correspondance-blocs-cpp.md) · [ADR-0004](../adr/0004-modele-arborescent.md) · [ADR-0021](../adr/0021-choix-parser-import-ino.md) · [ADR-0022](../adr/0022-import-creation-projet-uniquement.md) · [Exigences](../exigences-tests/README.md)
