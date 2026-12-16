---
id: "BLOCK-I2C-BUS"
titre: "Bloc — Communication I²C"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Communication I²C

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Communications  
**Catégorie :** Bus de communication  
**Identifiant du bloc :** `i2c_bus`

## Description

Initialise Wire en mode maître, écrit un octet ou lit un octet depuis un périphérique I²C.

## Apparence dans la palette de gauche

![Communication I²C — palette gauche](images/i2c_bus-palette.png)

## Modes d'utilisation

### begin (`begin`)

Mode `begin` du bloc.

![Bloc Communication I²C en mode begin](images/i2c_bus-begin.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | begin, write, read |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (adresse esclave 7 bits 1–127), `value` (octet pour write). |

**Sortie :** `read` : octet 0–255 ou -1 si absent ; les autres modes n'ont aucune sortie.


### write (`write`)

Effectue une écriture.

![Bloc Communication I²C en mode write](images/i2c_bus-write.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | begin, write, read |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (adresse esclave 7 bits 1–127), `value` (octet pour write). |

**Sortie :** `read` : octet 0–255 ou -1 si absent ; les autres modes n'ont aucune sortie.


### read (`read`)

Lit la valeur courante.

![Bloc Communication I²C en mode read](images/i2c_bus-read.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | begin, write, read |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (adresse esclave 7 bits 1–127), `value` (octet pour write). |

**Sortie :** `read` : octet 0–255 ou -1 si absent ; les autres modes n'ont aucune sortie.


## Contraintes et limites

Adresse 7 bits sans décalage. Initialisation Wire automatique dans setup lorsque ce bloc est utilisé ; le simulateur ne modélise que des données de test, pas le bus physique.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
