<script setup lang="ts">
/**
 * Page d'accueil commerciale d'ArduinoBlock Studio.
 * Servie sur la racine du site ; l'éditeur vit sur /editor.
 * Tous les liens d'action renvoient vers l'éditeur, jamais vers une
 * inscription ou un paiement : les offres sont des propositions.
 */
const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : import.meta.env.BASE_URL + '/'
const editorHref = base + 'editor/'
// Le bouton de la section câblage arrive avec le mode câblage déjà
// sélectionné dans l'éditeur (paramètre lu par App.vue).
const wiringEditorHref = editorHref + '?mode=wiring'
const docsHref = base + 'docs/'
const logoSrc = base + 'brand/logo-complet.webp'
const screenshotSrc = base + 'landing/editor-screenshot.png'
const wiringScreenshotSrc = base + 'landing/wiring-screenshot.png'
</script>

<template>
  <div :class="$style.page">
    <header :class="$style.header">
      <a :class="$style.logoBadge" :href="editorHref" aria-label="ArduinoBlock Studio — Ouvrir l'éditeur">
        <img :class="$style.logo" :src="logoSrc" alt="ArduinoBlock Studio" />
      </a>
      <nav :class="$style.nav" aria-label="Navigation principale">
        <span>Produit</span>
        <span>Simulateur</span>
        <a :href="docsHref">Documentation</a>
        <span>Communauté</span>
      </nav>
      <a :class="[$style.button, $style.buttonAmber]" :href="editorHref">Essayer gratuitement</a>
    </header>

    <main>
      <section :class="$style.hero" aria-labelledby="landing-title">
        <div :class="$style.heroCopy">
          <p :class="$style.pill">● 100 % dans le navigateur — rien à installer</p>
          <h1 id="landing-title" :class="$style.title">
            Programmez un Arduino <span :class="$style.titleAccent">sans écrire une ligne de code.</span>
          </h1>
          <p :class="$style.subtitle">
            Assemblez des blocs, ArduinoBlock Studio génère le C++, compile dans votre navigateur
            et téléverse sur votre carte en USB. Simulateur, moniteur série et éditeur LED Matrix inclus.
          </p>
          <div :class="$style.ctaRow">
            <a :class="[$style.button, $style.buttonTeal]" :href="editorHref">Lancer l'éditeur — Gratuit</a>
            <a :class="[$style.button, $style.buttonGhost]" :href="editorHref">▷ Voir le simulateur</a>
          </div>
          <p :class="$style.trust">
            <span><b>✓</b> Sans installation</span>
            <span><b>✓</b> Arduino Uno R3</span>
            <span><b>✓</b> Compilation</span>
            <span><b>✓</b> Installation du programme</span>
          </p>
        </div>
        <figure :class="$style.browser">
          <div :class="$style.browserBar" aria-hidden="true">
            <span :class="$style.dotRed" />
            <span :class="$style.dotAmber" />
            <span :class="$style.dotGreen" />
            <span :class="$style.browserUrl">arduino-block-studio — Clignotement LED</span>
          </div>
          <img :class="$style.screenshot" :src="screenshotSrc" alt="Capture de l'éditeur ArduinoBlock Studio avec ses blocs" />
          <figcaption :class="$style.browserCaption">
            <b>Capture réelle de l'application</b> — blocs Setup et Loop, code C++ généré en direct.
          </figcaption>
        </figure>
      </section>

      <section :class="$style.stats" aria-label="Chiffres clés">
        <div :class="$style.stat"><span :class="$style.statNumber">70+</span><span :class="$style.statLabel">blocs : broches, boucles, servo, LCD…</span></div>
        <div :class="$style.stat"><span :class="$style.statNumber">0</span><span :class="$style.statLabel">installation — tout est dans le navigateur</span></div>
        <div :class="$style.stat"><span :class="$style.statNumber">~1 s</span><span :class="$style.statLabel">pour compiler en WebAssembly</span></div>
        <div :class="$style.stat"><span :class="$style.statNumber">Uno R3</span><span :class="$style.statLabel">téléversement USB via Web Serial</span></div>
      </section>

      <section aria-labelledby="landing-steps-title">
        <h2 id="landing-steps-title" :class="$style.sectionTitle">De l'idée au circuit, en trois gestes</h2>
        <p :class="$style.sectionSubtitle">Le même outil pour apprendre, prototyper et enseigner.</p>
        <div :class="$style.steps">
          <div :class="$style.step">
            <span :class="$style.stepNumber" aria-hidden="true">1</span>
            <div><h3 :class="$style.stepTitle">Assemblez vos blocs</h3><p :class="$style.stepText">Glissez-déposez Setup, Loop, broches, temporisations et capteurs. Le typage strict vous empêche de brancher n'importe quoi.</p></div>
          </div>
          <div :class="$style.step">
            <span :class="$style.stepNumber" aria-hidden="true">2</span>
            <div><h3 :class="$style.stepTitle">Compilez dans le navigateur</h3><p :class="$style.stepText">Le C++ est généré et compilé en WebAssembly, sur votre machine. Aucun serveur, aucun compte obligatoire.</p></div>
          </div>
          <div :class="$style.step">
            <span :class="$style.stepNumber" aria-hidden="true">3</span>
            <div><h3 :class="$style.stepTitle">Téléversez par USB</h3><p :class="$style.stepText">Branchez votre Arduino Uno, un clic, et le programme est dans la carte. Le moniteur série vérifie que ça vit.</p></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="landing-features-title">
        <h2 id="landing-features-title" :class="$style.sectionTitle">Tout ce qu'il faut pour apprendre vraiment</h2>
        <p :class="$style.sectionSubtitle">Pas un jouet : un vrai studio, pensé pour la pédagogie.</p>
        <div :class="$style.cards">
          <article :class="$style.card">
            <span :class="[$style.chip, $style.chipTeal]">Éditeur par blocs</span>
            <h3 :class="$style.cardTitle">Des blocs qui ne mentent pas</h3>
            <p :class="$style.cardText">Chaque bloc affiche ce qu'il fait, dans vos mots : « Configurer Broche », « Écrire Broche Numérique », « Attendre ». Le code généré reste visible à côté, pour passer du visuel au C++ quand vous êtes prêt.</p>
            <pre :class="$style.mini">// Généré par ArduinoBlock Studio
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
}</pre>
          </article>
          <article :class="$style.card">
            <span :class="[$style.chip, $style.chipAmber]">Simulateur</span>
            <h3 :class="$style.cardTitle">Testez avant de brancher</h3>
            <p :class="$style.cardText">Le simulateur pédagogique exécute vos blocs pas à pas, sans carte. Idéal en classe : chaque élève voit ce que son programme fait, avant même de toucher un Arduino.</p>
            <pre :class="$style.mini">Simulateur Arduino
&gt; LED 13 : ON
&gt; pause 1000 ms
&gt; LED 13 : OFF
&gt; pause 1000 ms</pre>
          </article>
          <article :class="$style.card">
            <span :class="[$style.chip, $style.chipPurple]">Matériel</span>
            <h3 :class="$style.cardTitle">Servo, LCD, matrice LED…</h3>
            <p :class="$style.cardText">Plus de 70 blocs couvrent les capteurs, les actionneurs et les afficheurs : servomoteur, écran LCD I2C, matrice LED 8×8, ultrasons, encodeur rotatif, EEPROM et bien plus.</p>
            <pre :class="$style.mini">Moniteur Série
&gt; capteur : 342
&gt; LED : ON
&gt; OK — Téléversé</pre>
          </article>
        </div>
      </section>

      <section :class="$style.wiring" aria-labelledby="landing-wiring-title">
        <div :class="$style.wiringCopy">
          <span :class="[$style.chip, $style.chipTeal]">Éditeur de câblage</span>
          <h2 id="landing-wiring-title" :class="$style.wiringTitle">Branchez vos composants, sans deviner les broches</h2>
          <p :class="$style.wiringText">
            Dans l'éditeur, le commutateur <b>Blocs / Câblage</b> en haut au centre de l'écran
            bascule du programme au schéma de montage : la carte Arduino Uno R3 au centre,
            vos composants autour, et des fils colorés jusqu'à chaque broche.
          </p>
          <ul :class="$style.wiringList">
            <li>Un catalogue prêt à brancher : LED + résistance 220 Ω, bouton poussoir, servomoteur, buzzer, potentiomètre, capteur ultrasonique HC-SR04, matrice LED MAX7219 et afficheur LCD I²C.</li>
            <li>« Récupérer depuis les blocs » génère le schéma à partir de votre programme, composants associés à leurs blocs ; l'inspecteur permet ensuite de renommer, déplacer et rebrancher chaque composant sur une autre broche.</li>
            <li>La vérification signale les broches partagées, D0/D1 réservées à l'USB et les incompatibilités entre les blocs et le câblage, avant le montage réel.</li>
            <li>Le schéma s'exporte en SVG pour le garder sous les yeux pendant le branchement. C'est un schéma logique : résistances, tensions et courants restent à vérifier avant tout montage physique.</li>
          </ul>
          <a :class="[$style.button, $style.buttonTeal]" :href="wiringEditorHref">Essayer l'éditeur de câblage</a>
        </div>
        <figure :class="[$style.browser, $style.wiringFigure]">
          <div :class="$style.browserBar" aria-hidden="true">
            <span :class="$style.dotRed" />
            <span :class="$style.dotAmber" />
            <span :class="$style.dotGreen" />
            <span :class="$style.browserUrl">arduino-block-studio — Éditeur de câblage</span>
          </div>
          <img :class="$style.wiringScreenshot" :src="wiringScreenshotSrc" alt="Capture de l'éditeur de câblage avec la carte Arduino Uno R3 et ses composants reliés" />
          <figcaption :class="$style.browserCaption">
            <b>Capture réelle de l'application</b> — commutateur Blocs / Câblage en haut au centre, composants reliés à la carte par des fils colorés, inspecteur et vérification à droite.
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="landing-pricing-title">
        <h2 id="landing-pricing-title" :class="$style.sectionTitle">Commencez gratuitement, évoluez quand vous voulez</h2>
        <p :class="$style.sectionSubtitle">Pour découvrir, pour créer, pour enseigner.</p>
        <div :class="$style.plans">
          <article :class="$style.plan">
            <p :class="$style.planTag">Découverte</p>
            <p :class="$style.planPrice">0 € <span>/ toujours</span></p>
            <ul :class="$style.planList">
              <li>Éditeur par blocs complet</li>
              <li>Simulateur pédagogique</li>
              <li>5 projets</li>
              <li>Compilation dans le navigateur</li>
            </ul>
          </article>
          <article :class="[$style.plan, $style.planHot]">
            <p :class="$style.planTag">Maker — le plus choisi</p>
            <p :class="$style.planPrice">9 € <span>/ mois</span></p>
            <ul :class="$style.planList">
              <li>Tout Découverte</li>
              <li>Projets illimités + sauvegarde cloud</li>
              <li>Import .ino et .hex</li>
              <li>Moniteur série et traceur</li>
            </ul>
          </article>
          <article :class="$style.plan">
            <p :class="$style.planTag">Classe &amp; Pro</p>
            <p :class="$style.planPrice">19 € <span>/ mois</span></p>
            <ul :class="$style.planList">
              <li>Tout Maker</li>
              <li>Espaces classe et partage</li>
              <li>LED Matrix avancée</li>
              <li>Support prioritaire</li>
            </ul>
          </article>
        </div>
      </section>

      <section :class="$style.final" aria-labelledby="landing-final-title">
        <div>
          <h2 id="landing-final-title" :class="$style.finalTitle">Prêt à faire clignoter votre première LED ?</h2>
          <p :class="$style.finalText">Ouvrez l'éditeur, assemblez trois blocs, téléversez. C'est tout.</p>
        </div>
        <a :class="[$style.button, $style.buttonFinal]" :href="editorHref">Essayer gratuitement →</a>
      </section>
    </main>

    <footer :class="$style.footer">
      <span>ArduinoBlock Studio — By Nicolas Choquet</span>
      <span>© 2026 — Fait avec des blocs, dans un navigateur.</span>
    </footer>
  </div>
</template>

<style module>
.page {
  min-height: 100vh;
  padding: 0 32px;
  color: var(--color-slate-100);
  background-color: #0a0f1e;
  background-image: radial-gradient(#1e293b 1px, transparent 1px);
  background-size: 26px 26px;
  font-family: Inter, sans-serif;
  line-height: 1.5;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  max-width: 1440px;
  margin: 0 auto;
  padding: 26px 0 10px;
}
.logoBadge {
  display: flex;
  align-items: center;
  padding: 8px 16px 8px 10px;
  border-radius: 14px;
  background: #fff;
}
.logo { display: block; height: 58px; }
.nav { display: flex; gap: 38px; font-size: 19px; font-weight: 600; color: #cbd5e1; }
.nav a { color: inherit; text-decoration: none; }
.nav a:hover { color: var(--color-brand-400); }
.button {
  display: inline-block;
  border-radius: 12px;
  font-weight: 800;
  text-decoration: none;
  white-space: nowrap;
}
.buttonAmber { padding: 14px 26px; font-size: 18px; color: #1c1005; background: #f59e0b; }
.buttonTeal { padding: 17px 28px; font-size: 20px; color: #042f2e; background: #14b8a6; }
.buttonGhost { padding: 15px 26px; font-size: 20px; color: #fbbf24; border: 2px solid #f59e0b; background: transparent; }
.buttonFinal { padding: 16px 30px; font-size: 19px; color: #1c1005; background: #f59e0b; }
.hero {
  display: flex;
  gap: 48px;
  align-items: flex-start;
  max-width: 1440px;
  margin: 0 auto;
  padding: 56px 0 44px;
}
.heroCopy { width: 560px; flex-shrink: 0; padding-top: 18px; }
.pill {
  display: inline-block;
  margin-bottom: 22px;
  padding: 7px 14px;
  border: 1px solid #14b8a6;
  border-radius: 999px;
  background: #134e4a;
  color: #2dd4bf;
  font-size: 15px;
  font-weight: 700;
}
.title { font-size: 58px; font-weight: 800; line-height: 1.05; letter-spacing: -.02em; }
.titleAccent { color: #2dd4bf; }
.subtitle { margin-top: 22px; color: #cbd5e1; font-size: 21px; line-height: 1.55; }
.ctaRow { display: flex; gap: 16px; margin-top: 30px; flex-wrap: wrap; }
.trust { display: flex; gap: 26px; margin-top: 30px; color: #94a3b8; font-size: 16px; font-weight: 600; flex-wrap: wrap; }
.trust b { color: #2dd4bf; }
.browser {
  /* Rétrécissable : à 1440 px de viewport, colonne texte (560 px) + gap
     (48 px) + aperçu fixe (832 px) + padding de page (64 px) débordaient. */
  flex: 1 1 832px;
  min-width: 0;
  max-width: 832px;
  overflow: hidden;
  border: 1px solid #334155;
  border-radius: 16px;
  background: #0f172a;
  box-shadow: 0 30px 80px rgba(0, 0, 0, .6);
}
.browserBar { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: #1e293b; color: #94a3b8; font-size: 14px; }
.dotRed, .dotAmber, .dotGreen { width: 12px; height: 12px; flex-shrink: 0; border-radius: 50%; }
.dotRed { background: #ef4444; }
.dotAmber { background: #f59e0b; }
.dotGreen { background: #22c55e; }
/* Une seule ligne, croppée en ellipsis quand le cadre rétrécit (mobile) :
   min-width: 0 autorise l'élément flex à passer sous la largeur du texte. */
.browserUrl {
  flex: 1 1 auto;
  min-width: 0;
  margin-left: 10px;
  padding: 6px 14px;
  overflow: hidden;
  border-radius: 8px;
  background: #0f172a;
  color: #7dd3fc;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.screenshot { display: block; width: 100%; height: 520px; object-fit: cover; object-position: top left; }
.browserCaption { padding: 12px 16px; border-top: 1px solid #1e293b; background: #0f172a; color: #94a3b8; font-size: 15px; }
.browserCaption b { color: #2dd4bf; }
.stats {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  max-width: 1440px;
  margin: 10px auto 0;
  padding: 30px 10px;
  border-top: 1px solid #1e293b;
  border-bottom: 1px solid #1e293b;
}
.stat { text-align: center; }
.statNumber { display: block; color: #fbbf24; font-size: 40px; font-weight: 800; }
.statLabel { display: block; margin-top: 4px; color: #94a3b8; font-size: 16px; }
.sectionTitle { max-width: 1440px; margin: 54px auto 8px; font-size: 36px; font-weight: 800; letter-spacing: -.01em; }
.sectionSubtitle { max-width: 1440px; margin: 0 auto 26px; color: #94a3b8; font-size: 19px; }
.steps { display: flex; gap: 24px; max-width: 1440px; margin: 0 auto; }
.step { display: flex; flex: 1; gap: 16px; align-items: flex-start; }
.stepNumber {
  display: flex;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #f59e0b;
  color: #1c1005;
  font-size: 22px;
  font-weight: 800;
}
.stepTitle { margin-bottom: 6px; font-size: 19px; }
.stepText { color: #94a3b8; font-size: 16px; line-height: 1.55; }
.cards { display: flex; gap: 24px; max-width: 1440px; margin: 0 auto; }
.card { flex: 1; padding: 28px; border: 1px solid #1e293b; border-radius: 18px; background: #111a2e; }
.chip {
  display: inline-block;
  margin-bottom: 16px;
  padding: 6px 10px;
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: .06em;
  text-transform: uppercase;
}
.chipTeal { background: #0d9488; }
.chipAmber { background: #d97706; }
.chipPurple { background: #9333ea; }
.cardTitle { margin-bottom: 12px; font-size: 24px; }
.cardText { color: #cbd5e1; font-size: 17px; line-height: 1.6; }
.mini {
  margin-top: 18px;
  padding: 14px;
  border: 1px solid #1e293b;
  border-radius: 10px;
  background: #0a0f1e;
  color: #7dd3fc;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 14px;
  line-height: 1.7;
  white-space: pre;
  overflow-x: auto;
}
.wiring {
  display: flex;
  gap: 48px;
  align-items: flex-start;
  max-width: 1440px;
  margin: 54px auto 0;
}
.wiringCopy { flex: 1 1 460px; min-width: 0; }
.wiringTitle { margin-bottom: 14px; font-size: 36px; font-weight: 800; line-height: 1.15; letter-spacing: -.01em; }
.wiringText { color: #cbd5e1; font-size: 18px; line-height: 1.6; }
.wiringText b { color: #2dd4bf; }
.wiringList { margin: 20px 0 28px; list-style: none; }
.wiringList li { padding: 9px 0 9px 26px; border-top: 1px solid #1e293b; color: #cbd5e1; font-size: 16px; line-height: 1.55; position: relative; }
.wiringList li::before { content: "✓"; position: absolute; left: 0; color: #2dd4bf; font-weight: 800; }
/* Même cadre navigateur que le hero, rétrécissable pour ne jamais déborder. */
.wiringFigure { flex: 1.4 1 640px; max-width: none; }
.wiringScreenshot { display: block; width: 100%; height: auto; }
.plans { display: flex; gap: 24px; max-width: 1440px; margin: 0 auto; }
.plan { flex: 1; padding: 30px; border: 1px solid #1e293b; border-radius: 18px; background: #111a2e; }
.planHot { border: 2px solid #f59e0b; background: #171208; }
.planTag { color: #2dd4bf; font-size: 14px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.planPrice { margin: 12px 0 4px; font-size: 46px; font-weight: 800; }
.planPrice span { color: #94a3b8; font-size: 18px; font-weight: 600; }
.planList { margin-top: 18px; list-style: none; }
.planList li { padding: 7px 0; border-top: 1px solid #1e293b; color: #cbd5e1; font-size: 16px; }
.planList li:first-child { border-top: none; }
.planList li::before { content: "✓ "; color: #2dd4bf; font-weight: 800; }
.final {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  max-width: 1440px;
  margin: 60px auto 0;
  padding: 44px;
  border-radius: 20px;
  background: linear-gradient(120deg, #0d9488, #0e7490);
}
.finalTitle { margin: 0; font-size: 32px; }
.finalText { margin-top: 8px; color: #ccfbf1; font-size: 18px; }
.footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  max-width: 1440px;
  margin: 0 auto;
  padding: 26px 0 30px;
  color: #64748b;
  font-size: 15px;
}
@media (max-width: 1100px) {
  .hero { flex-direction: column; }
  .heroCopy { width: 100%; }
  .browser { flex: none; width: 100%; max-width: none; }
  .screenshot { height: auto; }
  .nav { display: none; }
  .cards, .plans, .steps { flex-direction: column; }
  .wiring { flex-direction: column; }
  .wiringCopy, .wiringFigure { flex: none; width: 100%; }
  .final { flex-direction: column; align-items: flex-start; }
  .title { font-size: 44px; }
  .page { padding: 0 20px; }
}
@media (max-width: 640px) {
  /* Boutons proportionnés au mobile : ~44 px de haut (zone tactile
     correcte) au lieu des pavés desktop en 18-20 px de police. */
  .header { gap: 12px; padding-top: 18px; }
  .logoBadge { padding: 6px 10px 6px 8px; border-radius: 10px; }
  .logo { height: 40px; }
  .buttonAmber { padding: 10px 14px; font-size: 14px; }
  .buttonTeal { padding: 11px 18px; font-size: 15px; }
  .buttonGhost { padding: 9px 16px; font-size: 15px; }
  .buttonFinal { padding: 11px 18px; font-size: 15px; }
  .hero { padding: 36px 0 32px; }
  .title { font-size: 36px; }
  .subtitle { font-size: 17px; }
  .ctaRow { gap: 10px; margin-top: 24px; }
  .trust { gap: 10px 18px; margin-top: 22px; font-size: 14px; }
  .stats { flex-wrap: wrap; }
  .stat { flex: 1 1 40%; }
  .statNumber { font-size: 32px; }
  .sectionTitle { font-size: 28px; }
  .wiringTitle { font-size: 28px; }
  .wiringText { font-size: 16px; }
  .final { padding: 28px; }
  .finalTitle { font-size: 26px; }
  .footer { flex-direction: column; gap: 6px; }
}
</style>
