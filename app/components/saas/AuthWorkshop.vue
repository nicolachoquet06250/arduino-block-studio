<template>
  <aside :class="$style.workshop" aria-hidden="true">
    <div :class="$style.scene">
      <p>ARDUINOBLOCK &nbsp; / &nbsp; ATELIER &nbsp;01</p>
      <strong>Du code<br /><span>à la lumière.</span></strong>
      <div :class="$style.halo" />
      <img src="/figma-public/uno-hero.png" width="650" height="434" alt="" />
      <svg viewBox="0 0 224 118" :class="$style.blocks">
        <g v-for="(block, index) in blocks" :key="block.title" :transform="'translate(0 ' + index * 54 + ')'">
          <path d="M6 0H24L29 10H55L60 0H218C222 0 224 2 224 6V48C224 52 222 54 218 54H60L55 64H29L24 54H6C2 54 0 52 0 48V6C0 2 2 0 6 0Z"
            :fill="block.fill" stroke="black" stroke-width="1.2" />
          <text x="13.5" y="26" font-size="13" font-weight="600">{{ block.title }}</text>
          <text x="13.5" y="41" font-size="10.5" opacity=".88">{{ block.value }}</text>
        </g>
      </svg>
      <footer>Arduino Uno R3 &nbsp; · &nbsp; LED sur la broche 13</footer>
    </div>
  </aside>
</template>

<script setup lang="ts">
const blocks = [
  { title: 'Écrire broche numérique', value: 'broche 13 · int — état HAUT · bool', fill: '#0d9488' },
  { title: 'Attendre (Pause)', value: 'durée 1000 ms · int', fill: '#dc2626' },
]
</script>

<style module>
.workshop {
  overflow: clip;
  display: grid;
  place-items: center;
  background: radial-gradient(light-dark(#359c993d, #57dacc30) 1px, transparent 1.2px) 0 -12px / 30px 30px,
    light-dark(#dcf5f2, #0e2936);
  color: light-dark(#073a42, #f0fdfa);
  user-select: none;
}
.scene { position: relative; width: min(100%, 80svh, 960px); aspect-ratio: 4/5; container-type: inline-size; }
.scene > * { position: absolute; }
.scene p, .scene span { color: light-dark(#007c7e, #5eead4); }
.scene p { top: 9.22%; left: 10.28%; font-size: 1.806cqw; font-weight: 700; letter-spacing: .236cqw; }
.scene strong { top: 13.56%; left: 9.72%; font-size: 10.556cqw; letter-spacing: -.5cqw; line-height: 11.667cqw; font-weight: 800; }
.scene img { width: 90.28%; height: 48.22%; left: 5%; top: 42.78%; object-fit: cover; }
.scene footer { top: 88.44%; width: 100%; text-align: center; font-size: 2.222cqw; font-weight: 600; line-height: 1.5; }
.blocks { top: 36.11%; left: 11.94%; width: 38.89%; fill: white; transform-origin: top left; transform: rotate(5deg); filter: drop-shadow(2px 10px 8px #001f2b2b); }
.halo {
  --ring: light-dark(#e49816, #fed67b);
  top: 57.56%; left: 80.69%; transform: translate(-50%, -50%);
  width: 21.67%; aspect-ratio: 1; border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--ring) 55%, transparent);
}
.halo::before, .halo::after { content: ''; position: absolute; inset: -5.14cqw; border: 1px solid var(--ring); border-radius: inherit; opacity: .34; }
.halo::after { inset: -10.14cqw; opacity: .14; }
@media (max-width: 959px) { .workshop { display: none; } }
</style>
