<script setup lang="ts">
import { useCompilerStore } from '~/stores/compiler'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { DEMO_EDITOR_MESSAGE } from '#shared/saas/editorRights'

const compiler = useCompilerStore()
const usb = useUsbUploaderStore()
const access = useEditorAccessStore()
</script>

<template>
  <div v-if="compiler.open" id="compilation-modal" :class="$style.overlay" @click.self="compiler.close">
    <section role="dialog" aria-modal="true" aria-labelledby="compilation-title" :class="$style.dialog">
      <div :class="$style.header">
        <h3 id="compilation-title" :class="$style.title">
          <i class="fa-solid fa-microchip" aria-hidden="true" />
          Compilation Arduino Uno
        </h3>
        <button type="button" aria-label="Fermer la compilation" :class="$style.close" @click="compiler.close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
      <p v-if="!access.rights.compile" role="status" :class="$style.warning">
        {{ DEMO_EDITOR_MESSAGE }} <NuxtLink to="/connexion">Se connecter</NuxtLink> · <NuxtLink to="/inscription">Créer un compte</NuxtLink>
      </p>
      <p id="compilation-status" role="status" :class="$style.status">
        <i class="fa-solid" :class="compiler.status === 'running' ? 'fa-spinner fa-spin' : compiler.status === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'" aria-hidden="true" />
        {{ compiler.status === 'running' ? 'Compilation en cours…' : compiler.status === 'success' ? 'Compilation terminée' : compiler.status === 'idle' ? 'Prêt à compiler' : 'Échec de la compilation' }}
      </p>
      <label :class="$style.embedOption">
        <input id="embed-model" v-model="compiler.embedModel" type="checkbox" />
        <span>Inclure le modèle de blocs dans le firmware (pour réimporter ce .hex plus tard)</span>
      </label>
      <p :class="$style.hint">Option désactivée par défaut : sans elle, le firmware produit est identique à une compilation classique. Avec elle, le modèle de blocs est embarqué dans une section dédiée du firmware et consomme de la flash (limite 32 Ko).</p>
      <pre id="compilation-logs" :class="$style.logs" aria-label="Journaux de compilation">{{ compiler.logs.join('\n') }}</pre>
      <p :class="$style.hint">Cible : Arduino Uno R3 uniquement. Le fichier .hex est destiné à un outil de téléversement AVR, pas à une copie directe sur le port USB.</p>
      <section id="arduino-usb-panel" :class="$style.usbPanel" aria-labelledby="arduino-usb-title">
        <div :class="$style.usbHeading">
          <h4 id="arduino-usb-title"><i class="fa-solid fa-usb" aria-hidden="true" /> Arduino Uno par USB</h4>
          <span :class="$style.usbHint">Web Serial · Optiboot</span>
        </div>
        <p v-if="!usb.supported" id="usb-device-status" role="status" :class="$style.hint">
          Web Serial indisponible : utilise Chrome ou Edge sur ordinateur, en HTTPS ou localhost.
          Le téléchargement du firmware reste possible.
        </p>
        <template v-else>
          <p id="usb-device-status" role="status" :class="$style.usbStatus">
            <i class="fa-solid" :class="usb.selected ? 'fa-circle-check' : 'fa-circle-info'" aria-hidden="true" />
            {{ usb.selected ? usb.portLabel : 'Aucune carte USB autorisée sélectionnée.' }}
          </p>
          <p v-if="usb.connectionError" id="usb-connection-error" :class="$style.warning">{{ usb.connectionError }}</p>
          <p v-if="usb.ports.length > 0 && !usb.selected" :class="$style.hint">
            Port(s) autorisé(s) détecté(s) : {{ usb.ports.length }}. Sélectionne ton Arduino Uno pour confirmer le périphérique.
          </p>
          <p v-if="compiler.status === 'success' && !compiler.firmwareCurrent" :class="$style.warning">
            Le programme a changé depuis la dernière compilation. Recompile-le avant de téléverser.
          </p>
          <p v-else-if="compiler.status !== 'success'" :class="$style.hint">
            Compile le programme avant le téléversement. L'installation remplace le programme actuellement présent sur la carte.
          </p>
          <p v-if="usb.monitorActive" :class="$style.warning">Le moniteur série occupe le port USB. Déconnecte-le avant de téléverser.</p>
          <p :class="$style.hint">
            Le port doit être libre : ferme le moniteur série Arduino IDE avant de téléverser. Seule l'Arduino Uno R3 (ATmega328P) avec bootloader Optiboot est prise en charge.
          </p>
          <div :class="$style.usbActions">
            <button id="usb-select-port" type="button" :disabled="!access.rights.upload || usb.uploading" :class="$style.secondary" @click="usb.choosePort()">
              <i class="fa-solid fa-plug" aria-hidden="true" />
              {{ usb.selected ? 'Changer de port' : 'Connecter un Arduino' }}
            </button>
            <button id="btn-upload" type="button" :disabled="!usb.canUpload"
              :class="$style.download" @click="usb.upload()">
              <i class="fa-solid" :class="usb.uploading ? 'fa-spinner fa-spin' : 'fa-upload'" aria-hidden="true" />
              {{ usb.uploading ? 'Téléversement…' : 'Téléverser sur l’Arduino' }}
            </button>
          </div>
          <div v-if="usb.uploading || usb.status === 'success' || usb.status === 'error'" :class="$style.usbProgress">
            <label for="usb-upload-progress">
              {{ usb.status === 'success' ? 'Installation et vérification terminées' :
                 usb.status === 'error' ? 'Téléversement échoué' : 'Transfert et vérification en cours' }}
              <strong>{{ usb.progress }} %</strong>
            </label>
            <progress id="usb-upload-progress" :value="usb.progress" max="100" />
          </div>
          <pre v-if="usb.logs.length" id="usb-upload-logs" :class="$style.logs"
            aria-label="Journaux du téléversement USB">{{ usb.logs.join('\n') }}</pre>
        </template>
      </section>
      <div :class="$style.footer">
        <button id="btn-compile-modal" type="button" :disabled="!access.rights.compile || compiler.status === 'running'"
          :class="$style.download" @click="compiler.compile()">
          <i class="fa-solid fa-gears" aria-hidden="true" /> Compiler
        </button>
        <button v-if="compiler.status === 'error' && compiler.retryableNetworkError"
          id="btn-compile-retry" type="button" :class="$style.download" @click="compiler.retry()">
          <i class="fa-solid fa-rotate-right" aria-hidden="true" /> Réessayer
        </button>
        <button v-if="compiler.status === 'success'" type="button" :class="$style.download" @click="compiler.download('hex')">
          <i class="fa-solid fa-download" aria-hidden="true" /> Télécharger .hex
        </button>
        <button v-if="compiler.status === 'success'" type="button" :class="$style.secondary" @click="compiler.download('bin')">
          Télécharger .bin
        </button>
        <button type="button" :class="$style.secondary" @click="compiler.close">Fermer</button>
      </div>
    </section>
  </div>
</template>

<style module>
.overlay {
  position: fixed; inset: 0; z-index: 60; display: flex;
  justify-content: center; align-items: center; padding: 16px;
  background-color: rgb(2 6 23 / .8); backdrop-filter: blur(4px);
}
.dialog {
  width: 100%; max-width: 600px; max-height: calc(100dvh - 32px); overflow-y: auto;
  display: flex; flex-direction: column; gap: 14px;
  border: 1px solid var(--color-slate-800); border-radius: var(--radius-xl);
  background-color: var(--color-slate-900); padding: 20px;
  box-shadow: 0 25px 50px -12px rgb(0 0 0 / .25);
}
.header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--color-slate-800); }
.title { display: flex; align-items: center; gap: 8px; font-size: var(--text-sm); font-weight: var(--font-weight-bold); color: var(--color-slate-100); }
.title i { color: var(--color-brand-500); }
.close { color: var(--color-slate-400); font-size: var(--text-sm); }
.close:hover { color: var(--color-slate-100); }
.status { display: flex; align-items: center; gap: 8px; font-size: var(--text-sm); color: var(--color-slate-200); }
.logs {
  min-height: 130px; max-height: 40vh; overflow: auto; white-space: pre-wrap;
  overflow-wrap: anywhere; border: 1px solid var(--color-slate-800);
  border-radius: var(--radius-lg); background: var(--color-slate-950);
  color: var(--color-emerald-400); padding: 12px;
  font-size: var(--text-xs); font-family: var(--font-mono);
  line-height: var(--leading-relaxed);
}
.hint { font-size: var(--text-xs); color: var(--color-slate-400); }
.embedOption { display: flex; align-items: flex-start; gap: 8px; font-size: var(--text-xs); color: var(--color-slate-200); cursor: pointer; }
.embedOption input { margin-top: 2px; accent-color: var(--color-brand-500); }
.usbPanel {
  display: flex; flex-direction: column; gap: 10px; padding: 12px;
  border: 1px solid var(--color-slate-700); border-radius: var(--radius-lg);
  background-color: var(--color-slate-950);
}
.usbHeading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.usbHeading h4 { display: inline-flex; align-items: center; gap: 7px; font-size: var(--text-sm); font-weight: var(--font-weight-bold); }
.usbHeading h4 i { color: var(--color-brand-500); }
.usbHint { font-size: var(--text-xs); color: var(--color-slate-400); }
.usbStatus { display: flex; align-items: center; gap: 7px; font-size: var(--text-xs); color: var(--color-slate-300); }
.usbStatus i { color: var(--color-brand-500); }
.warning { font-size: var(--text-xs); color: var(--color-amber-400); }
.usbActions { display: flex; flex-wrap: wrap; gap: 8px; }
.usbActions button:disabled { opacity: .5; cursor: not-allowed; }
.usbProgress { display: flex; flex-direction: column; gap: 6px; }
.usbProgress label { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: var(--text-xs); color: var(--color-slate-300); }
.usbProgress progress { width: 100%; height: 9px; accent-color: var(--color-brand-500); }
.footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.secondary, .download {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 12px;
  border-radius: var(--radius-lg); font-size: var(--text-xs);
}
.secondary { border: 1px solid var(--color-slate-700); background-color: var(--color-slate-800); color: var(--color-slate-200); }
.download { background-color: var(--color-brand-600); color: var(--color-white); }
.secondary:hover { background-color: var(--color-slate-700); }
.footer button:disabled { opacity: .5; cursor: not-allowed; }
.warning a { color: var(--color-brand-400); font-weight: 700; }
.download:hover { background-color: var(--color-brand-500); }
</style>
