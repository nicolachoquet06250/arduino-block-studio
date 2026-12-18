---
id: "SPEC-82"
titre: "Canal vocal de classe optionnel : fenêtre séparée, carrés initiales couleurs des blocs, parole entourée en blanc"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Canal vocal de classe optionnel : fenêtre séparée, carrés initiales couleurs des blocs, parole entourée en blanc

## Contexte

Demandes Nicolas du 2026-12-18 : « Il faudrait rajouter un canal
vocal pour chaque classe le temps de la session donc un serveur
relais de voix un peu comme sur monopoly XR ! Quand on ouvre le
canal vocal, ça ouvre une fenêtre séparé avec un carré pour chaque
utilisateur avec leur initiale ou leurs initiales de couleur
aléatoire (la sélection de couleurs sera la même que celle des
blocs ! Quand quelqu'un parle, sa case est entourée en blanc gras ! »
Précision du même jour : « Les utilisateurs ne seront pas obligés
d'ouvrir le vocal ». Sessions de classe : [SPEC-81](81-sessions-classe-plusieurs.md).
Décisions d'architecture : [ADR-0039](../adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md).

## Objectifs

- Un canal vocal par classe, uniquement pendant une session active,
  ouvert par l'enseignant (Classe & Pro / propriétaire) et par les
  élèves ayant rejoint la session ; refus serveur hors session ou
  pour un non-participant.
- **Strictement optionnel** : rejoindre la session ne demande jamais
  le micro, aucun `getUserMedia` sans clic explicite d'ouverture du
  vocal, quitter le vocal ne quitte pas la session, et l'absence du
  vocal n'empêche aucune fonction de classe.
- Fenêtre séparée, un carré par présent, initiale(s), couleur
  aléatoire de la palette exacte des blocs stable pendant la
  session, contour blanc gras quand la personne parle.
- Aucun enregistrement audio, nulle part.

## Description

### Parcours

- Dashboard élève (session active) et « Ma classe » enseignant
  (session active) : bouton « Ouvrir le canal vocal (optionnel) »,
  qui ouvre la fenêtre séparée `/vocal` (`window.open`, repli clair
  si le navigateur bloque les pop-up).
- La fenêtre explique le caractère optionnel et l'absence
  d'enregistrement, puis un seul bouton « Rejoindre le canal vocal » :
  c'est ce clic, et lui seul, qui demande le micro au navigateur.
  Micro refusé ou absent = écoute seule, jamais bloquant.
- Grille de carrés (un par présent, présence synchronisée) :
  initiale(s) du nom affiché, nom, badge Enseignant / Micro coupé /
  Écoute seule, couleur tirée de la palette des blocs
  (`app/assets/css/blockColors.module.css`, 11 couleurs) de façon
  déterministe par session + utilisateur, attribuée par le serveur
  pour que tous les écrans voient la même, stable à la reconnexion.
- Parole : détection d'activité vocale locale (AnalyserNode, RMS,
  hystérésis), état diffusé par le serveur ; le carré de la personne
  qui parle est entouré en blanc gras (contour 5 px). Micro coupé =
  jamais « parlant ».
- Contrôles : couper/rétablir son micro, quitter le canal (ferme la
  fenêtre, la session continue), état de connexion et nombre de
  présents. Rouvrir le vocal remplace l'ancien pair du même compte.

### Architecture voix et signalisation

```mermaid
sequenceDiagram
  actor E as Enseignant (fenêtre /vocal)
  actor S as Élève (fenêtre /vocal)
  participant API as Serveur de l'app (Nitro)
  E->>API: POST /api/me/class-session/voice/join (sessionId)
  API-->>E: pair + présence + serveurs ICE (STUN, TURN si configuré)
  S->>API: POST /api/me/class-session/voice/join
  API-->>S: pair + présence + serveurs ICE
  S->>API: GET .../voice/events (SSE présence + signaux)
  E->>API: GET .../voice/events (SSE)
  S->>API: POST .../voice/signal (offre WebRTC)
  API-->>E: signal relayé (même salle uniquement)
  E->>API: POST .../voice/signal (réponse + candidats ICE)
  API-->>S: signal relayé
  Note over E,S: audio WebRTC direct navigateur à navigateur<br/>(ou relais TURN si configuré) — le serveur ne voit pas l'audio
  E->>API: POST .../voice/state (parle / micro coupé)
  API-->>S: présence mise à jour, contour blanc gras
```

- Signalisation par le serveur de l'app : présence et signaux en
  SSE (`GET .../voice/events`, cookies de session), jonction,
  signaux, état et départ en POST. Salle en mémoire du processus,
  aucune persistance, aucun audio côté serveur.
- Audio WebRTC en maillage (chaque navigateur envoie sa voix à
  chaque autre), plafond 32 présents avec refus explicite au-delà.
- ICE : STUN par défaut (`stun:stun.l.google.com:19302`,
  configurable, désactivable) pour le même réseau et les NAT
  favorables ; **relais TURN configurable par variables
  d'environnement** (`NUXT_VOICE_TURN_URLS`,
  `NUXT_VOICE_TURN_USERNAME`, `NUXT_VOICE_TURN_CREDENTIAL`) pour le
  vrai relais de voix quand le NAT ou un réseau d'école filtré
  empêche le direct. Sans TURN, certains réseaux ne se joindront
  pas : la fenêtre l'indique, l'ADR-0039 documente l'hébergement
  coturn à prévoir par Nicolas. Aucune infrastructure inventée.

### Sécurité

- Accès revérifié serveur à chaque jonction : enseignant
  propriétaire de la classe ou élève ayant rejoint, session active
  uniquement. Refus distincts : `VOICE_NO_SESSION`,
  `VOICE_NOT_PARTICIPANT` (403), `VOICE_SESSION_INACTIVE` (409),
  `VOICE_SESSION_EXPIRED` (410), salle pleine (409).
- Session désactivée, code régénéré ou classe supprimée = canal
  fermé immédiatement pour tout le monde ; expiration revérifiée à
  chaque battement de cœur du flux (25 s).
- Signaux validés (types offre/réponse/ICE, taille bornée), relayés
  uniquement entre pairs de la même salle ; pair lié au compte.
- Journal d'audit : jonction et départ du vocal (jamais de contenu
  audio). Aucune donnée supplémentaire collectée.

## Contraintes et limites

- **Élèves mineurs, point légal/modération à valider par Nicolas
  avant ouverture réelle** : voix en direct entre élèves sans
  enregistrement (choix assumé : pas de preuve en cas d'incident),
  information des représentants légaux et de l'établissement,
  règles d'usage en classe, présence de l'enseignant, conduite à
  tenir en cas de propos inappropriés, mentions dans les pages
  légales (actuellement en brouillon). Le caractère strictement
  optionnel et l'écoute seule limitent l'exposition mais ne
  remplacent pas ce cadrage.
- Maillage WebRTC : bande passante montante multipliée par le nombre
  de présents ; au-delà d'une classe, un SFU serait nécessaire
  (non implémenté, ADR-0039).
- Sans TURN hébergé, la traversée NAT n'est pas garantie (réseaux
  d'école filtrés, NAT symétrique) ; la signalisation et la présence
  fonctionnent, l'audio peut échouer entre certains pairs.
- Salle en mémoire : un redémarrage serveur déconnecte le vocal
  (reconnexion par réouverture), multi-instance non supporté pour
  la signalisation.
- Pas de vidéo, pas de partage d'écran, pas de chat : voix seule,
  comme demandé.

## Validation

Unitaires `UNIT-SAAS-VOCAL-01..07` (palette exacte contre le CSS des
blocs, initiales, parole/hystérésis, accès refusé, salle/relais
isolé/fermeture/capacité, signalisation et ICE STUN/TURN,
optionnel sans micro), composants `COMP-SAAS-VOCAL-01..04`
(grille/couleurs, contour blanc gras, contrôles, aucun micro au
montage ni à la jonction de session), e2e `E2E-SAAS-30` (médias
simulés : oscillateur = parole détectée, comptage `getUserMedia`,
fenêtre séparée enseignant + élève, refus non-participant et hors
session, quitter le vocal sans quitter la session, fermeture à la
désactivation). Capture de la fenêtre vocale vérifiée visuellement.
Suites complètes et CI de la PR #112.

## Références

[SPEC-81](81-sessions-classe-plusieurs.md) ·
[ADR-0039](../adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md) ·
[Variables d'environnement](../technique/variables-environnement-saas.md) ·
`shared/saas/voiceChannel.ts` · `server/utils/voiceChannel.ts` ·
`app/composables/useVoiceChannel.ts` ·
`app/components/saas/VoiceChannelPanel.vue` · `app/pages/vocal.vue`
