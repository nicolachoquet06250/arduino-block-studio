---
id: "TEST-U039"
titre: "Exigence de test — mounts the complete application and loads Blink on mount"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — mounts the complete application and loads Blink on mount

## Contexte

Exigence associée au test de composants Vitest intitulé « mounts the complete application and loads Blink on mount ».

## Objectifs

Vérifier automatiquement le comportement : mounts the complete application and loads Blink on mount.

## Description

### Exigence vérifiable

Le test **TEST-U039** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `mounts the complete application and loads Blink on mount`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(wrapper.text()).toContain('ArduinoBlock')
expect(wrapper.text()).toContain('Simulateur Arduino')
expect(useWorkspaceStore(pinia).blockCount).toBe(7)
expect(wrapper.findAll('[data-block-id]')).toHaveLength(7)
expect(workspace.blockCount).toBe(8)
expect(wrapper.find('#code-output').text()).toContain('delay(1000);')
expect(wrapper.find('[data-palette-key="matrix_custom"]').exists()).toBe(true)
expect(wrapper.find('[data-palette-key="delay"]').exists()).toBe(false)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


Le même scénario vérifie également l'affichage du logo de marque dans l'en-tête : pictogramme accessible par l'identité textuelle « Arduino Block Studio », mot-symbole sur deux lignes et chemin de l'image relatif à la base Vite/GitHub Pages.

Le scénario vérifie aussi que le pied de page suit la zone des panneaux et affiche les crédits, l’année courante et les quatre liens attendus.

## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/components.test.ts` et contrôler le cas `mounts the complete application and loads Blink on mount`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [Index des exigences](README.md)
