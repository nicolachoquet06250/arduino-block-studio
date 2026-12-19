<script setup lang="ts">
// Footer unique du produit : celui de l'éditeur, réutilisé à l'identique
// sur la home (avec le lien Documentation en plus, demande Nicolas
// 2026-12-17). Quand Documentation est présent, Mentions légales,
// CGV / CGU et Confidentialité sont placés du même côté qu'elle, à
// droite (demande Nicolas 2026-12-18) ; sans Documentation (éditeur),
// la ligne reste inchangée.
withDefaults(defineProps<{ documentation?: boolean }>(), { documentation: false })
const copyrightYear = new Date().getFullYear()
</script>

<template>
  <footer :class="$style.footer">
    <div :class="$style.footerCredits">
      <span>By Nicolas Choquet<span :class="$style.footerSeparator"> | </span><a :class="$style.footerSecondLine" href="https://nicovers06.fr">nicovers06.fr</a></span>
      <span :class="$style.footerCopyright">© {{ copyrightYear }}<span :class="$style.footerSeparator"> - </span><span :class="$style.footerSecondLine">Arduino Block ICARE Studio</span></span>
    </div>
    <nav :class="$style.footerLinks" aria-label="Liens de Nicolas Choquet et du projet">
      <a href="https://www.linkedin.com/in/nicolas-choquet-23323993" aria-label="Nicolas Choquet sur LinkedIn">
        <i class="fa-brands fa-linkedin" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250/arduino-block-studio" aria-label="Dépôt GitHub du projet">
        <i class="fa-brands fa-github" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250" aria-label="Profil GitHub de nicolachoquet06250">
        <i class="fa-brands fa-github" aria-hidden="true" />
        <span>nicolachoquet06250</span>
      </a>
      <a href="/mentions-legales" :class="documentation && $style.footerLegalStart">Mentions légales</a>
      <a href="/cgv">CGV / CGU</a>
      <a href="/confidentialite">Confidentialité</a>
      <a v-if="documentation" href="/docs/">
        <i class="fa-solid fa-book" aria-hidden="true" />
        <span>Documentation</span>
      </a>
    </nav>
  </footer>
</template>

<style module>
.footer {
  flex: none;
  padding: 6px 12px;
  border-top: 1px solid var(--color-slate-800);
  background-color: var(--color-slate-900);
  color: var(--color-slate-300);
  font-size: var(--text-xs);
}
.footerCredits {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 16px;
}
.footerCopyright { margin-left: auto; text-align: right; }
.footerLinks { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 2px; }
.footerLinks a { display: inline-flex; align-items: center; gap: 5px; min-height: 24px; min-width: 24px; }
.footerLinks i { font-size: 16px; }
/* Demande Nicolas 2026-12-18 : Mentions légales, CGV / CGU et
   Confidentialité du côté du lien Documentation, à droite sur la
   2e ligne (home / abonnements / dashboard). Le premier lien du
   groupe pousse tout le groupe à droite. */
.footerLegalStart { margin-left: auto; }
.footer a { color: var(--color-brand-400); }
.footer a:hover { text-decoration: underline; }
.footer a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

@media (max-width: 480px) {
  .footer { font-size: 11px; }
  .footerCredits { flex-wrap: nowrap; gap: 16px; }
  .footerSeparator { display: none; }
  .footerSecondLine { display: block; }
}
</style>
