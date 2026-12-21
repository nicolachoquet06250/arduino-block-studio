<script setup lang="ts">
// Artefacts générés par l'IA de l'Aide / Support uniquement
// (SPEC-87) : exemple de câblage SVG et diagramme Mermaid rendus
// après sanitisation stricte (helpAiArtifacts.ts), repli sur le code
// source en texte échappé si la génération est invalide. Section
// plate, séparateurs : jamais de cartes imbriquées. Ce composant
// n'est monté que par HelpSupportPanel — paramètres, documentation
// et blocs restent cantonnés à leur rôle bridé, sans génération.
import { ref, watch } from 'vue'
import type { AiArtifact } from '#shared/saas/aiSearch'
import { renderHelpMermaid, renderHelpWiringSvg } from '~/services/helpAiArtifacts'

const props = defineProps<{ artifacts: AiArtifact[] }>()

interface RenderedArtifact {
  title: string
  kind: AiArtifact['kind']
  /** SVG sanitisé prêt pour v-html, ou '' si repli code. */
  svg: string
  /** Code source du repli (texte échappé par Vue), ou ''. */
  fallbackCode: string
  fallbackLanguage: string
}
const rendered = ref<RenderedArtifact[]>([])

async function renderAll(artifacts: AiArtifact[]) {
  const results: RenderedArtifact[] = []
  for (const artifact of artifacts) {
    if (artifact.kind === 'code') {
      results.push({
        title: artifact.title, kind: artifact.kind, svg: '',
        fallbackCode: artifact.code, fallbackLanguage: artifact.language,
      })
      continue
    }
    try {
      const svg = artifact.kind === 'wiring'
        ? renderHelpWiringSvg(artifact.devices, artifact.title)
        : await renderHelpMermaid(artifact.code)
      results.push({ title: artifact.title, kind: artifact.kind, svg, fallbackCode: '', fallbackLanguage: '' })
    } catch {
      // Génération invalide : repli texte/code, jamais de rendu forcé.
      results.push({
        title: artifact.title, kind: artifact.kind, svg: '',
        fallbackCode: artifact.kind === 'wiring' ? JSON.stringify(artifact.devices) : artifact.code,
        fallbackLanguage: artifact.kind,
      })
    }
  }
  rendered.value = results
}
watch(() => props.artifacts, artifacts => { void renderAll(artifacts) }, { immediate: true })
</script>
<template>
  <div v-if="rendered.length" :class="$style.wrap" data-help-ai-artifacts>
    <figure v-for="(artifact, index) in rendered" :key="index" :class="$style.figure"
      :data-help-ai-artifact="artifact.kind">
      <figcaption :class="$style.caption">
        {{ artifact.kind === 'mermaid' ? 'Diagramme Mermaid généré par l’IA' : artifact.kind === 'wiring' ? 'Exemple de câblage SVG généré par l’IA — même rendu que l’éditeur de câblage' : 'Génération IA non rendue — code source' }}
        — {{ artifact.title }}
      </figcaption>
      <!-- SVG sanitisé strictement (liste blanche, aucun script/événement/URL). -->
      <div v-if="artifact.svg" :class="$style.viewport" role="img"
        :aria-label="artifact.title" data-help-ai-artifact-svg v-html="artifact.svg" />
      <template v-else>
        <p :class="$style.fallbackNote" role="alert">
          Le {{ artifact.fallbackLanguage === 'mermaid' ? 'diagramme Mermaid' : 'SVG' }} généré n’a pas pu être rendu en sécurité : voici son code source, à vérifier avant tout usage.
        </p>
        <pre :class="$style.code" data-help-ai-artifact-code><code>{{ artifact.fallbackCode }}</code></pre>
      </template>
      <p v-if="artifact.kind === 'wiring' && artifact.svg" :class="$style.note">
        Composant et broches choisis par l’IA dans le catalogue de câblage réel, schéma rendu comme dans l’éditeur de câblage : vérifiez chaque broche dans l’éditeur avant de brancher.
      </p>
    </figure>
  </div>
</template>
<style module>
.wrap { display: grid; gap: 18px; }
.figure { display: grid; gap: 10px; border-top: 1px solid var(--saas-line, var(--abs-line)); padding-top: 16px; margin: 0; }
.caption { color: var(--saas-muted, var(--abs-muted)); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
.viewport { overflow-x: auto; padding: 8px 0; }
.viewport :global(svg) { width: min(100%, 850px); max-width: 100%; height: auto; display: block; }
.note, .fallbackNote { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; font-size: 14px; }
.fallbackNote { color: var(--saas-error, #fca5a5); }
.code { overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--saas-fg, var(--abs-text)); line-height: 1.55; font-size: 13px; border-left: 3px solid var(--saas-line, #334155); padding: 4px 0 4px 14px; }
</style>
