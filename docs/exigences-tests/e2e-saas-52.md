---
id: "E2E-SAAS-52"
titre: "Exigence de test — dashboard SSR tous onglets, suffixe ICARE header/footer puis effacé"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — dashboard SSR tous onglets, suffixe ICARE header/footer puis effacé

## Contexte

Marque unique, suffixe du titre Classe & Pro et dashboard SSR
(demandes Nicolas 2026-12-20) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).

## Objectifs

Valider automatiquement : dashboard SSR tous onglets, suffixe ICARE header/footer puis effacé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-52: dashboard SSR tous onglets, suffixe ICARE header/footer puis effacé`
- Résultat attendu : les onglets sont présents dans le HTML initial. L’accueil affiche « ArduinoBlock - ICARE » et la documentation « Arduino Block - ICARE Studio ». Le pied de page conserve la forme « Arduino Block ICARE Studio ». Effacer la valeur retire le tiret.

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter le scénario Playwright associé et `npm run test:requirements:check`.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)
