<template>
<footer :class="[$style.footer, $style.shell]">
  <span>ArduinoBlock Studio · Nicolas Choquet</span>
  <a href="/docs/">Documentation</a>
</footer>
</template>

<style module>
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
.footer { display: flex; justify-content: space-between; gap: 16px; padding: 20px 0 22px; color: var(--muted); font-size: .82rem; }
.footer a { color: var(--fg); text-decoration: none; font-weight: 550; }
.footer a:hover { text-decoration: underline; }
@media (max-width: 800px) { .shell { width: calc(100% - 32px); } .footer { flex-wrap: wrap; } }
</style>
