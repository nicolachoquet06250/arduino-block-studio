<script setup lang="ts">
defineProps<{ suffix: 'Studio' | 'Doc'; showMobileText?: boolean }>()

const iconHref = import.meta.env.BASE_URL + 'icons/icon-64.png'
</script>

<template>
  <div :class="$style.brandLogo" :aria-label="`Arduino Block - ICARE ${suffix}`">
    <img :src="iconHref" :class="$style.brandIcon" width="44" height="44" alt="" aria-hidden="true" />
    <span :class="[$style.brandWordmark, showMobileText ? $style.mobileWordmark : '']">
      <span :class="$style.brandWordmarkTitle">Arduino <span :class="$style.brandAccent">Block</span> - ICARE</span>
      <span :class="$style.brandWordmarkSuffix">{{ suffix }}</span>
    </span>
  </div>
</template>

<style module>
.brandLogo {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-shrink: 0;
}
.brandIcon {
  display: block;
  width: 44px;
  height: 44px;
  object-fit: contain;
  flex-shrink: 0;
}
.brandWordmark {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  line-height: 1;
  white-space: nowrap;
}
.brandWordmarkTitle {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.035em;
  color: var(--color-slate-100);
}
.brandAccent { color: var(--color-brand-400); }
.brandWordmarkSuffix {
  font-size: 14px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--color-slate-100);
}

@media (max-width: 640px) {
  .brandLogo { gap: 4px; }
  .brandIcon { width: 36px; height: 36px; }
  .brandWordmarkTitle { font-size: 12px; }
  .brandWordmarkSuffix { font-size: 11px; }
}
@media (max-width: 420px) {
  .brandWordmark { display: none; }
  .brandWordmark.mobileWordmark { display: flex; }
}
</style>
