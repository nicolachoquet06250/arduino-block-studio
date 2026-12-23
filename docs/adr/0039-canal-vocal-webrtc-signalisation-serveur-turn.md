---
id: "ADR-0039"
titre: "Canal vocal de classe : WebRTC maillage, signalisation SSE/POST par le serveur, TURN configurable, strictement optionnel"
type: adr
statut: adopté
mise_a_jour: 2026-12-23
---

# Canal vocal de classe : WebRTC maillage, signalisation SSE/POST par le serveur, TURN configurable, strictement optionnel

## Contexte

Nicolas demande le 2026-12-18 un canal vocal par classe le temps de
la session, « un serveur relais de voix un peu comme sur monopoly
XR », en fenêtre séparée avec un carré par utilisateur (initiales,
couleur aléatoire de la palette des blocs, contour blanc gras quand
on parle), puis précise : « Les utilisateurs ne seront pas obligés
d'ouvrir le vocal ». Hébergement : Nuxt/Nitro sur Alwaysdata,
pipelines manuels, aucune infrastructure voix existante, élèves
potentiellement mineurs. [SPEC-82](../specifications/82-canal-vocal-classe.md).

## Objectifs

Voix de classe réelle sans inventer d'infrastructure, accès réservé
à la session active, micro jamais demandé sans clic explicite,
aucun enregistrement, et une limite NAT honnête avec le chemin pour
le relais complet.

## Description

### Décision constatée

- **Audio WebRTC en maillage** entre navigateurs (un flux par paire
  de présents, plafond 32, refus explicite au-delà). Le serveur de
  l'app ne voit, ne relaie et n'enregistre jamais l'audio.
- **Signalisation par le serveur de l'app en SSE + POST** (présence
  et signaux en `GET .../voice/events`, jonction/signaux/état/départ
  en POST, cookies de session) plutôt qu'en WebSocket : pas de
  fonction expérimentale Nitro, traverse les proxys HTTP de
  l'hébergement mutualisé, authentification identique aux autres
  routes, reconnexion automatique du flux. Latence de signalisation
  sans importance pour l'audio.
- **Salle en mémoire du processus**, par session : présence, relais
  de signaux isolé par salle, fermeture immédiate à la
  désactivation/rotation/suppression, expiration revérifiée toutes
  les 25 s. Aucune table, aucune persistance.
- **ICE configurable par variables d'environnement** : STUN par
  défaut (même réseau, NAT favorables), désactivable
  (`NUXT_VOICE_STUN_URLS=none`) ; **TURN** via
  `NUXT_VOICE_TURN_URLS` / `NUXT_VOICE_TURN_USERNAME` /
  `NUXT_VOICE_TURN_CREDENTIAL` pour le vrai relais de voix. Les
  identifiants TURN ne sont remis qu'aux participants autorisés, à
  la jonction.
- **Strictement optionnel** : bouton explicite, fenêtre séparée,
  micro demandé uniquement au clic « Rejoindre le canal vocal »,
  écoute seule si refus, quitter le vocal ne quitte pas la session.
- **Présentation** — La maquette du canal vocal définit quatre teintes
  par position, en clair et sombre. La couleur historique du pair reste
  dans le protocole. Les initiales, le nom et le rôle identifient la personne.
  La détection locale de parole (RMS et hystérésis) pilote le contour blanc
  de 4 px et les ondes sur chaque écran.

### Ce qui marche sans TURN, et ce qu'il faudra héberger

- Sans TURN : même réseau (salle de classe, domicile) et la plupart
  des connexions domestiques se joignent en direct via STUN. Les
  NAT symétriques et les réseaux d'école filtrés (UDP bloqué)
  peuvent empêcher l'audio entre certains pairs ; présence et
  signalisation fonctionnent quand même, la fenêtre signale
  « relais non configuré ».
- Relais complet : héberger un serveur TURN (coturn) sur un VPS ou
  un service TURN managé, ouvrir UDP/TCP 3478 et TLS 5349, poser
  les trois variables `NUXT_VOICE_TURN_*` en secrets d'environnement
  GitHub et les mapper dans les workflows de déploiement (copie par
  Nicolas, permission workflows absente côté Muse). Identifiants
  statiques acceptés dans ce lot ; identifiants éphémères signés
  (REST coturn) en évolution si le relais devient public.
- Au-delà d'une classe ou pour réduire la bande passante montante :
  SFU (ex. mediasoup, LiveKit) — autre infrastructure, hors lot.

### Conséquences

- Redémarrage serveur = vocal déconnecté (réouverture), session de
  classe intacte. Multi-instance : signalisation à externaliser.
- Aucun enregistrement = aucune preuve audio en cas d'incident ;
  cadrage légal/modération mineurs à valider avant ouverture
  réelle (SPEC-82).
- Le STUN public par défaut voit les adresses IP des participants
  (fonctionnement WebRTC normal) ; `none` ou un STUN auto-hébergé
  évite ce tiers.

### Autres options

- WebSocket Nitro expérimental : rejeté (support proxy Alwaysdata
  non vérifié, bénéfice nul pour de la signalisation).
- SFU/serveur média dès ce lot : rejeté (infrastructure à héberger
  et payer, disproportionné pour une classe).
- Service voix tiers (type Daily/LiveKit Cloud) : rejeté (données
  de mineurs chez un tiers, coût, compte à créer par Nicolas).
- Enregistrement pour modération : rejeté (demande contraire,
  risque légal mineurs).

## Contraintes et limites

Voix seule, pas de vidéo/chat. Plafond 32 présents en maillage.
TURN non hébergé dans ce lot : traversée NAT non garantie partout,
dit dans l'interface et la SPEC-82.

## Validation

`UNIT-SAAS-VOCAL-01..07`, `COMP-SAAS-VOCAL-01..04`, `E2E-SAAS-30`
(médias simulés, comptage `getUserMedia`), capture fenêtre vocale,
suites complètes et CI de la PR #112.

## Références

[SPEC-82](../specifications/82-canal-vocal-classe.md) ·
[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) ·
[Variables d'environnement](../technique/variables-environnement-saas.md) ·
`shared/saas/voiceChannel.ts` · `server/utils/voiceChannel.ts` ·
`app/composables/useVoiceChannel.ts`
