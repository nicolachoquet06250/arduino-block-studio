<script setup lang="ts">
// Onglet Aide / Support redesigné (demande Nicolas 2026-12-18 :
// « trop brut et compacte, ça donne pas envie de lire ») : mise en
// page aérée, cartes de démarrage, FAQ en accordéons lisibles.
// Contenu réel uniquement : aucun délai, canal ou service promis
// qui n'existe pas (pas d'adresse support inventée).
const emit = defineEmits<{ navigate: [tab: string] }>()
const faqs = [
  {
    q: 'Comment importer un sketch Arduino IDE ?',
    a: 'Depuis l’éditeur, créez un nouveau projet et choisissez l’import .ino / .hex (plans Maker et Classe & Pro). Le fichier .ino est converti en blocs ; un .hex externe peut être téléversé sur la carte, mais pas reconverti en blocs.',
  },
  {
    q: 'Mes élèves doivent-ils payer ?',
    a: 'Non. En Classe & Pro, générez un code de session dans « Ma classe » ; vos élèves cliquent « Rejoindre une session à plusieurs » dans leur dashboard et saisissent le code, quel que soit leur plan : Découverte (gratuit, sans carte bancaire), Maker ou Classe & Pro. Tant que la session est activée, leurs nouveaux projets sont enregistrés dans votre classe et visibles dans « Projets par classe ».',
  },
  {
    q: 'Je suis élève : où vont mes projets pendant une session ?',
    a: 'Tant que la session rejointe est activée, tout nouveau projet créé est enregistré dans le cloud dans la classe de votre enseignant, qui peut le consulter. Vos projets personnels existants ne bougent pas, et vos projets de classe restent sur votre compte après la fin de la session.',
  },
  {
    q: 'Que deviennent mes projets si j’annule mon abonnement ?',
    a: 'Vous gardez l’accès payant jusqu’à la fin de la période réglée, puis vous repassez en Découverte (3 projets cloud personnels). L’export .ino reste toujours possible.',
  },
  {
    q: 'Comment récupérer mes données ou supprimer mon compte ?',
    a: 'L’export de vos données en JSON est disponible dans l’onglet Sécurité. Pendant la bêta, la suppression du compte se fait sur demande au support.',
  },
]
</script>
<template>
  <div :class="$style.wrap">
    <header :class="$style.hero">
      <p :class="$style.eyebrow">Aide / Support</p>
      <h2>Comment pouvons-nous vous aider ?</h2>
      <p>Guides, réponses aux questions fréquentes et raccourcis vers les réglages de votre compte — tout est ici, sans quitter votre espace.</p>
    </header>

    <section aria-label="Démarrage rapide">
      <h3 :class="$style.sectionTitle">Démarrage rapide</h3>
      <div :class="$style.cards">
        <a href="/docs/" :class="$style.card">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
          </span>
          <strong>Documentation</strong>
          <span>Guides de démarrage et référence complète des blocs.</span>
          <em>Ouvrir les guides →</em>
        </a>
        <a href="/editor/" :class="$style.card">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
          </span>
          <strong>Éditeur de blocs</strong>
          <span>Créez, simulez et téléversez vos projets Arduino.</span>
          <em>Ouvrir l’éditeur →</em>
        </a>
        <button type="button" :class="$style.card" @click="emit('navigate', 'subscription')">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
          </span>
          <strong>Abonnement &amp; factures</strong>
          <span>Votre plan, vos paiements et vos factures Abby.</span>
          <em>Voir mon abonnement →</em>
        </button>
        <button type="button" :class="$style.card" @click="emit('navigate', 'security')">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
          </span>
          <strong>Sécurité &amp; données</strong>
          <span>Double authentification et export de vos données.</span>
          <em>Gérer la sécurité →</em>
        </button>
      </div>
    </section>

    <section aria-label="Questions fréquentes">
      <h3 :class="$style.sectionTitle">Questions fréquentes</h3>
      <div :class="$style.faqs">
        <details v-for="faq in faqs" :key="faq.q" :class="$style.faq">
          <summary>{{ faq.q }}</summary>
          <p>{{ faq.a }}</p>
        </details>
      </div>
    </section>

    <section :class="$style.contact" aria-label="Contacter le support">
      <div>
        <h3>Vous ne trouvez pas votre réponse ?</h3>
        <p>Commencez par la documentation : la plupart des questions sur les blocs, le câblage et la compilation y sont traitées pas à pas. Pour votre compte, vos factures ou la suppression de vos données pendant la bêta, les réglages ci-dessus mènent directement au bon endroit.</p>
      </div>
      <div :class="$style.contactActions">
        <a href="/docs/" :class="$style.primary">Consulter la documentation</a>
        <button type="button" @click="emit('navigate', 'invoices')">Voir mes factures</button>
      </div>
    </section>
  </div>
</template>
<style module>
.wrap { display: grid; gap: 34px; }
.hero { display: grid; gap: 10px; max-width: 760px; }
.eyebrow { color: var(--saas-link, #5eead4); font-weight: 800; text-transform: uppercase; letter-spacing: .1em; font-size: 12.5px; }
.hero h2 { font-size: clamp(28px, 4vw, 38px); font-weight: 800; letter-spacing: -.02em; line-height: 1.12; }
.hero p:last-child { color: var(--saas-muted, #94a3b8); font-size: 17px; line-height: 1.65; }
.sectionTitle { font-size: 21px; font-weight: 800; margin-bottom: 16px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.card { display: grid; gap: 9px; align-content: start; text-align: left; padding: 22px; border: 1px solid var(--saas-line, #1e293b); border-radius: 16px; background: var(--saas-card, #111a2e); color: var(--saas-fg, #f1f5f9); text-decoration: none; cursor: pointer; font: inherit; }
.card:hover { border-color: #2dd4bf; }
.card:focus-visible, .faq summary:focus-visible, .contactActions button:focus-visible, .primary:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 3px; }
.icon { display: inline-flex; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 14px; background: rgba(20, 184, 166, .16); color: var(--saas-link, #5eead4); }
.card strong { font-size: 17.5px; }
.card span { color: var(--saas-muted, #94a3b8); line-height: 1.6; }
.card em { color: var(--saas-link, #5eead4); font-style: normal; font-weight: 700; margin-top: 4px; }
.faqs { display: grid; gap: 12px; }
.faq { border: 1px solid var(--saas-line, #1e293b); border-radius: 14px; background: var(--saas-card, #111a2e); padding: 4px 22px; }
.faq summary { cursor: pointer; font-weight: 700; font-size: 16.5px; padding: 16px 0; line-height: 1.45; }
.faq p { color: var(--saas-muted, #94a3b8); line-height: 1.75; padding-bottom: 20px; max-width: 820px; }
.contact { display: grid; grid-template-columns: minmax(0, 1.6fr) auto; gap: 26px; align-items: center; border: 1px solid #1d5a55; border-radius: 18px; padding: 28px; background: linear-gradient(135deg, rgba(20, 184, 166, .14), transparent 65%), var(--saas-card, #111a2e); }
.contact h3 { font-size: 21px; font-weight: 800; margin-bottom: 10px; }
.contact p { color: var(--saas-muted, #94a3b8); line-height: 1.75; }
.contactActions { display: grid; gap: 12px; justify-items: stretch; }
.primary { background: #00979d; color: #fff; font-weight: 800; border-radius: 11px; padding: 13px 20px; min-height: 50px; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
.contactActions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 11px; padding: 13px 20px; min-height: 50px; background: transparent; color: var(--saas-label, #cbd5e1); font-weight: 700; cursor: pointer; }
@media (max-width: 800px) { .contact { grid-template-columns: 1fr; } }
</style>
