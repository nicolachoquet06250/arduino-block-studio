<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useSimulatorStore } from '@/stores/simulator'
const simulator = useSimulatorStore()
const consoleElement = ref<HTMLDivElement | null>(null)
watch(() => simulator.serialLines.length, async () => {
  await nextTick()
  if (consoleElement.value) consoleElement.value.scrollTop = consoleElement.value.scrollHeight
})
</script>

<template>
  <div id="tab-sim"  :class="$style.tabSim">
    <div  :class="$style.div22">
      <svg viewBox="0 0 320 220" role="img" aria-label="Carte Arduino Uno virtuelle"  :class="$style.carteArduinoUnoVirtuelle1">
        <rect x="10" y="10" width="300" height="200" rx="12" fill="#008184" stroke="#005153" stroke-width="3" />
        <text x="160" y="110" font-family="sans-serif" font-weight="bold" font-size="20" fill="#fff" opacity="0.15" text-anchor="middle">ARDUINO UNO</text>
        <rect x="0" y="30" width="35" height="45" rx="3" fill="#cbd5e1" stroke="#94a3b8" stroke-width="2" />
        <rect x="5" y="38" width="25" height="29" fill="#64748b" />
        <rect x="110" y="130" width="100" height="25" rx="2" fill="#1e293b" stroke="#334155" />
        <circle cx="120" cy="142" r="3" fill="#475569" />
        <g>
          <rect x="180" y="55" width="8" height="12" rx="1" fill="#334155" />
          <circle id="sim-led-13" cx="184" cy="61" r="5" fill="#ef4444"  :class="[$style.simLed13, simulator.led13 ? $style.state9 : $style.state10]" />
          <text x="184" y="48" font-size="7" fill="#cbd5e1" text-anchor="middle">L (13)</text>
        </g>
        <circle cx="70" cy="61" r="4" fill="#22c55e" />
        <text x="70" y="48" font-size="7" fill="#cbd5e1" text-anchor="middle">ON</text>
        <rect x="90" y="12" width="210" height="14" fill="#0f172a" />
        <text x="195" y="34" font-size="8" fill="#94a3b8" text-anchor="middle">DIGITAL (PWM ~)</text>
        <rect x="150" y="194" width="100" height="14" fill="#0f172a" />
        <text x="200" y="188" font-size="8" fill="#94a3b8" text-anchor="middle">ANALOG IN</text>
      </svg>
      <div  :class="$style.div21">
        <span id="sim-status-dot"  :class="[$style.simStatusDot, simulator.running ? $style.state7 : $style.state8]" />
        <span id="sim-status-text"  :class="[$style.simStatusText, simulator.running ? $style.state5 : $style.state6]">{{ simulator.running ? 'En cours' : 'Inactif' }}</span>
      </div>
    </div>
    <div id="sim-connected-components" :class="$style.div20">
      <span  :class="$style.span3">
        <span><i class="fa-solid fa-network-wired"  :class="$style.i5" /> Composants Externes Connectés</span>
      </span>

      <div :class="$style.simInputControls" aria-label="Commandes et diagnostics des composants virtuels">
        <section data-sim-io-section="digital" :class="$style.controlSection" aria-labelledby="digital-inputs-title">
          <div :class="$style.controlHeader">
            <div :class="$style.controlIdentity">
              <span :class="[$style.controlIcon, $style.controlIconDigital]" aria-hidden="true"><i class="fa-solid fa-toggle-on" /></span>
              <div :class="$style.controlName">
                <h3 id="digital-inputs-title">Entrées numériques</h3>
                <p>États logiques simulés</p>
              </div>
            </div>
            <span :class="$style.controlProtocol">GPIO / INPUT</span>
          </div>
          <div :class="$style.digitalInputs" role="group" aria-label="États des entrées numériques simulées">
            <button v-for="pin in [2, 3]" :key="pin" type="button"
              :class="[$style.digitalInputButton, simulator.digitalInputs[pin] ? $style.digitalInputHigh : '']"
              :aria-label="`Basculer entrée D${pin}`"
              :aria-pressed="simulator.digitalInputs[pin] ?? false"
              :data-pin="`D${pin}`"
              @click="simulator.setDigitalInput(pin, !simulator.digitalInputs[pin])">
              <span :class="$style.digitalPin">D{{ pin }}</span>
              <span :class="$style.digitalSwitch" aria-hidden="true"><span :class="$style.digitalSwitchThumb" /></span>
              <span :class="$style.digitalState">{{ simulator.digitalInputs[pin] ? 'HIGH' : 'LOW' }}</span>
            </button>
          </div>
        </section>

        <section data-sim-io-section="serial" :class="$style.controlSection" aria-labelledby="serial-input-title">
          <div :class="$style.controlHeader">
            <div :class="$style.controlIdentity">
              <span :class="[$style.controlIcon, $style.controlIconSerial]" aria-hidden="true"><i class="fa-solid fa-terminal" /></span>
              <div :class="$style.controlName">
                <h3 id="serial-input-title">Port série entrant</h3>
                <p>Envoyer une commande à la simulation</p>
              </div>
            </div>
            <span :class="$style.controlProtocol">SERIAL / RX</span>
          </div>
          <form :class="$style.serialCommand" @submit.prevent="simulator.sendSerial">
            <input v-model="simulator.serialInput"
              aria-label="Message série entrant" type="text"
              placeholder="Saisir une commande…"
              autocomplete="off" />
            <button type="submit" aria-label="Envoyer sur le port série">
              <span>Envoyer</span><i class="fa-solid fa-arrow-right" aria-hidden="true" />
            </button>
          </form>
          <div :class="$style.serialHint">
            <span :class="$style.serialHintDot" aria-hidden="true" />
            <span>Tampon de réception simulé</span>
            <kbd aria-hidden="true">↵</kbd>
          </div>
        </section>

        <section data-sim-io-section="buzzer" :class="$style.controlSection" aria-labelledby="buzzer-monitor-title">
          <div :class="$style.controlHeader">
            <div :class="$style.controlIdentity">
              <span :class="[$style.controlIcon, $style.controlIconBuzzer]" aria-hidden="true"><i class="fa-solid fa-volume-high" /></span>
              <div :class="$style.controlName">
                <h3 id="buzzer-monitor-title">Buzzer</h3>
                <p>Signal de sortie simulé</p>
              </div>
            </div>
            <span :class="$style.controlProtocol">TONE / OUT</span>
          </div>
          <div :class="[$style.buzzerMonitor, simulator.buzzerFrequency > 0 ? $style.buzzerActive : '']"
            aria-label="État du buzzer">
            <div :class="$style.buzzerSignal" aria-hidden="true">
              <span v-for="(height, index) in [9, 17, 24, 14, 20]" :key="index"
                :style="{ height: `${height}px` }" />
            </div>
            <div :class="$style.buzzerReadout">
              <strong aria-live="polite">{{ simulator.buzzerFrequency > 0 ? `${simulator.buzzerFrequency} Hz` : 'Silencieux' }}</strong>
              <span>{{ simulator.buzzerFrequency > 0 ? `Broche D${simulator.buzzerPin}` : 'Aucune tonalité active' }}</span>
            </div>
            <span :class="$style.buzzerStatus">{{ simulator.buzzerFrequency > 0 ? 'ACTIF' : 'ARRÊT' }}</span>
          </div>
        </section>
      </div>
      <div  :class="$style.div19">
        <div  :class="$style.div18">
          <div id="ext-led-indicator" 
            :class="[$style.extLedIndicator, simulator.led9 ? $style.state3 : $style.state4]"
            :style="{ backgroundColor: simulator.led9 ? `rgba(239,68,68,${simulator.led9 / 255})` : '#450a0a', boxShadow: simulator.led9 > 20 ? `0 0 ${simulator.led9 / 15}px #ef4444` : 'none' }">
            <div   :class="$style.div17" />
          </div>
          <div :class="$style.peripheralCaption"><div  :class="$style.div16">LED Externe</div><div  :class="$style.div15">Connectée sur Broche 9 (PWM)</div></div>
        </div>
        <span id="ext-led-val"  :class="$style.extLedVal">{{ simulator.led9 === 0 ? 'LOW' : simulator.led9 === 255 ? 'HIGH' : `PWM ${simulator.led9}` }}</span>
      </div>
      <div  :class="$style.div14">
        <div  :class="$style.div13"><span  :class="$style.span2"><i class="fa-solid fa-sliders"  :class="$style.i4" /> Potentiomètre (A0)</span><span id="pot-val-display"  :class="$style.potValDisplay">{{ simulator.potValue }}</span></div>
        <input id="pot-slider" v-model.number="simulator.potValue" aria-label="Potentiomètre A0" type="range" min="0" max="1023"   :class="$style.potSlider" />
      </div>
      <div  :class="$style.div12">
        <div :class="$style.peripheralCaption"><div  :class="$style.div11"><i class="fa-solid fa-fan"  :class="$style.i3" /> Servomoteur (Pin 6)</div><div  :class="$style.div10">Angle de rotation</div></div>
        <div  :class="$style.div9">
          <div  :class="$style.div8">
            <div id="servo-arm"  :style="{ transform: `rotate(${simulator.servoMoved ? simulator.servoAngle - 90 : 0}deg)` }"  :class="$style.servoArm" />
          </div>
          <span id="servo-val-display"  :class="$style.servoValDisplay">{{ simulator.servoAngle }}°</span>
        </div>
      </div>
      <div  :class="$style.div7">
        <div  :class="$style.div6">
          <div :class="$style.peripheralCaption"><div  :class="$style.div5"><i class="fa-solid fa-border-all"  :class="$style.i2" /> Matrice LED 8x8 (MAX7219)</div><div  :class="$style.div4">Broches CS:10, CLK:11, DIN:12</div></div>
          <span id="matrix-pattern-name"  :class="$style.matrixPatternName">{{ simulator.matrixName }}</span>
        </div>
        <div  :class="$style.div3">
          <div id="sim-matrix-grid"  aria-label="État de la matrice LED" :class="$style.simMatrixGrid">
            <div v-for="(cell, index) in simulator.matrix" :id="`m_led_${index}`" :key="index" 
              :class="[$style.m_led_Index, cell ? $style.state1 : $style.state2]" />
          </div>
        </div>
      </div>
    </div>
    <div  :class="$style.div2">
      <div  :class="$style.div1">
        <span  :class="$style.span1"><i class="fa-solid fa-terminal"  :class="$style.i1" /> Moniteur Série (9600 Baud)</span>
        <button id="serial-clear" @click="simulator.clearSerial" :class="$style.button1"><i class="fa-solid fa-eraser" /> Effacer</button>
      </div>
      <div id="serial-output" ref="consoleElement"  aria-live="polite" :class="$style.serialOutput">
        <div v-for="(line, index) in simulator.serialLines" :key="index" :class="line.startsWith('[') ? $style.consoleMeta : undefined">{{ line }}</div>
      </div>
    </div>
  </div>
</template>

<style module>
.tabSim {
display: flex;
flex: 1;
flex-direction: column;
:where(& > :not(:last-child)) {
    --ui-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--ui-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--ui-space-y-reverse)));
  }
overflow: hidden;
padding: calc(var(--spacing) * 3);

}

.div22 {
position: relative;
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
padding: calc(var(--spacing) * 3);
--ui-shadow: inset 0 2px 4px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.05));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);

}

.carteArduinoUnoVirtuelle1 {
height: auto;
max-height: calc(var(--spacing) * 52);
width: 100%;
--ui-drop-shadow-size: drop-shadow(0 9px 7px var(--ui-drop-shadow-color, rgb(0 0 0 / 0.1)));
--ui-drop-shadow: drop-shadow(var(--drop-shadow-xl));
filter: var(--ui-blur,) var(--ui-brightness,) var(--ui-contrast,) var(--ui-grayscale,) var(--ui-hue-rotate,) var(--ui-invert,) var(--ui-saturate,) var(--ui-sepia,) var(--ui-drop-shadow,);

}

.simLed13 {
transition-property: all;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
--ui-duration: 200ms;
transition-duration: 200ms;

}

.div21 {
position: absolute;
top: calc(var(--spacing) * 2);
right: calc(var(--spacing) * 2);
display: flex;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 1.5) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 1.5) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: calc(infinity * 1px);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: color-mix(in srgb, oklch(20.8% 0.042 265.755) 80%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-900) 80%, transparent);
  }
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);

}

.simStatusDot {
height: calc(var(--spacing) * 2);
width: calc(var(--spacing) * 2);
border-radius: calc(infinity * 1px);

}

.simStatusText {
font-size: 10px;
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
--ui-tracking: var(--tracking-wider);
letter-spacing: var(--tracking-wider);
text-transform: uppercase;

}

.div20 {
gap: 12px;
display: flex;
flex: 1;
flex-direction: column;
overflow-y: auto;
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
padding: calc(var(--spacing) * 3);

}

.span3 {
display: flex;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 80%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-slate-800) 80%, transparent);
  }
padding-bottom: calc(var(--spacing) * 2);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
color: var(--color-slate-400);

}

.i5 {
margin-right: calc(var(--spacing) * 1.5);
color: var(--color-brand-400);

}

.div19 {
gap: 10px;
display: flex;
align-items: center;
justify-content: space-between;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 2.5);

}

.div18 {
gap: 10px;
display: flex;
align-items: center;

}

.extLedIndicator {
display: flex;
height: calc(var(--spacing) * 6);
width: calc(var(--spacing) * 6);
align-items: center;
justify-content: center;
border-radius: calc(infinity * 1px);
border-style: var(--ui-border-style);
border-width: 2px;
transition-property: all;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
--ui-duration: 150ms;
transition-duration: 150ms;

}

.div17 {
height: calc(var(--spacing) * 2);
width: calc(var(--spacing) * 2);
border-radius: calc(infinity * 1px);
background-color: color-mix(in srgb, oklch(57.7% 0.245 27.325) 30%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-red-600) 30%, transparent);
  }

}

.div16 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.div15 {
font-size: 10px;
color: var(--color-slate-500);

}

.extLedVal {
border-radius: 0.25rem;
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-400);

}

.div14 {
display: flex;
flex-direction: column;
gap: 6px;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 2.5);

}

.div13 {
display: flex;
align-items: center;
justify-content: space-between;
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));

}

.span2 {
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.i4 {
margin-right: calc(var(--spacing) * 1);
color: var(--color-teal-400);

}

.potValDisplay {
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-brand-400);

}

.potSlider {
height: calc(var(--spacing) * 1.5);
width: 100%;
cursor: pointer;
appearance: none;
border-radius: var(--radius-lg);
background-color: var(--color-slate-800);
accent-color: var(--color-brand-500);

}

.div12 {
gap: 10px;
display: flex;
align-items: center;
justify-content: space-between;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 2.5);

}

.div11 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.i3 {
margin-right: calc(var(--spacing) * 1);
color: var(--color-amber-400);

}

.div10 {
font-size: 10px;
color: var(--color-slate-500);

}

.div9 {
gap: 8px;
display: flex;
align-items: center;

}

.div8 {
position: relative;
display: flex;
height: calc(var(--spacing) * 8);
width: calc(var(--spacing) * 8);
align-items: center;
justify-content: center;
border-radius: calc(infinity * 1px);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);

}

.servoArm {
height: calc(var(--spacing) * 3.5);
width: calc(var(--spacing) * 0.5);
transform-origin: bottom;
transform: var(--ui-rotate-x,) var(--ui-rotate-y,) var(--ui-rotate-z,) var(--ui-skew-x,) var(--ui-skew-y,);
border-radius: calc(infinity * 1px);
background-color: var(--color-amber-400);
transition-property: transform, translate, scale, rotate;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
--ui-duration: 300ms;
transition-duration: 300ms;

}

.servoValDisplay {
border-radius: 0.25rem;
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-300);

}

.div7 {
display: flex;
flex-direction: column;
gap: 8px;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 2.5);

}

.div6 {
gap: 8px;
display: flex;
align-items: center;
justify-content: space-between;

}

.div5 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.i2 {
margin-right: calc(var(--spacing) * 1);
color: var(--color-pink-400);

}

.div4 {
font-size: 10px;
color: var(--color-slate-500);

}

.matrixPatternName {
border-radius: 0.25rem;
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-pink-400);

}

.div3 {
display: flex;
justify-content: center;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
padding: calc(var(--spacing) * 2);

}

.simMatrixGrid {
display: grid;
height: calc(var(--spacing) * 32);
width: calc(var(--spacing) * 32);
grid-template-columns: repeat(8, minmax(0, 1fr));
gap: calc(var(--spacing) * 1);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-black);
padding: calc(var(--spacing) * 1);
--ui-shadow: inset 0 2px 4px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.05));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);

}

.m_led_Index {
height: 100%;
width: 100%;
border-radius: calc(infinity * 1px);
border-style: var(--ui-border-style);
border-width: 1px;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
--ui-duration: 150ms;
transition-duration: 150ms;

}

.div2 {
display: flex;
height: calc(var(--spacing) * 36);
flex-direction: column;
overflow: hidden;
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);

}

.div1 {
display: flex;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
background-color: color-mix(in srgb, oklch(20.8% 0.042 265.755) 90%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-900) 90%, transparent);
  }
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));

}

.span1 {
display: flex;
align-items: center;
font-family: var(--font-mono);
color: var(--color-slate-400);

}

.i1 {
margin-right: calc(var(--spacing) * 1.5);
color: var(--color-green-400);

}

.button1 {
font-size: 10px;
color: var(--color-slate-500);
&:hover {
    @media (hover: hover) {
      color: var(--color-slate-300);
    }
  }

}

.serialOutput {
flex: 1;
:where(& > :not(:last-child)) {
    --ui-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 0.5) * var(--ui-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 0.5) * calc(1 - var(--ui-space-y-reverse)));
  }
overflow-y: auto;
background-color: color-mix(in srgb, #000 40%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-black) 40%, transparent);
  }
padding: calc(var(--spacing) * 2);
font-family: var(--font-mono);
font-size: 11px;
color: var(--color-green-400);

}

.state1 {
border-color: var(--color-pink-400);
background-color: var(--color-pink-500);
--ui-shadow: 0 1px 3px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
--ui-shadow-color: oklch(65.6% 0.241 354.308);
@supports (color: color-mix(in lab, red, red)) {
    --ui-shadow-color: color-mix(in oklab, var(--color-pink-500) var(--ui-shadow-alpha), transparent);
  }

}

.state2 {
border-color: var(--color-slate-900);
background-color: var(--color-slate-800);

}

.state3 {
border-color:#f87171;

}

.state4 {
border-color: var(--color-red-800);

}

.state5 {
color: var(--color-emerald-400);

}

.state6 {
color: var(--color-slate-400);

}

.state7 {
animation: var(--animate-pulse);
background-color: var(--color-emerald-500);

}

.state8 {
background-color: var(--color-slate-500);

}

.state9 {

animation:ledGlow 1s infinite;
}

.state10 {
opacity: 40%;

}

@keyframes ledGlow {0%,100%{filter:drop-shadow(0 0 2px rgba(239,68,68,.5))}50%{filter:drop-shadow(0 0 12px rgba(239,68,68,1))}}

@media (max-width: 1024px) {
  /* In the mobile drawer, the entire simulator scrolls; cards retain their natural height. */
  .tabSim { min-height: 0; overflow-y: auto; }
  .div20 { flex: none; overflow: visible; }
  .div22, .div2 { flex-shrink: 0; }
}

/* A compact instrument panel for the three interactive simulation I/O sections. */
.simInputControls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  min-width: 0;
}
.controlSection {
  min-width: 0;
  padding: 12px;
  border: 1px solid #263548;
  border-radius: var(--radius-lg);
  background: #111c2a;
}
.controlHeader {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-bottom: 12px;
}
.controlIdentity {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}
.controlIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: 1px solid #344358;
  border-radius: 4px;
  background: #172536;
  font-size: 13px;
}
.controlIconDigital { color: var(--color-teal-400); }
.controlIconSerial { color: var(--color-green-400); }
.controlIconBuzzer { color: var(--color-amber-400); }
.controlName { min-width: 0; }
.controlName h3 {
  margin: 0;
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}
.controlName p {
  margin: 3px 0 0;
  font-size: 10px;
  line-height: 1.4;
  color: #8293a9;
}
.controlProtocol {
  font: 600 9px/1.4 var(--font-mono);
  letter-spacing: .06em;
  color: #708397;
  white-space: nowrap;
}
.digitalInputs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.digitalInputButton {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  padding: 9px 8px;
  border: 1px solid #344358;
  border-radius: 4px;
  background: #172536;
  color: #9aabc0;
  cursor: pointer;
  transition: background .15s ease, border-color .15s ease;
}
.digitalInputButton:hover { background: #1b3041; }
.digitalInputButton:focus-visible,
.serialCommand input:focus-visible,
.serialCommand button:focus-visible {
  outline: 2px solid #2dd4bf;
  outline-offset: 2px;
}
.digitalInputHigh {
  border-color: #247f78;
  background: #102e32;
}
.digitalInputHigh:hover { background: #13383d; }
.digitalPin { font: 700 11px/1 var(--font-mono); color: #e2e8f0; }
.digitalState { font: 600 10px/1 var(--font-mono); }
.digitalInputHigh .digitalState { color: #5eead4; }
.digitalSwitch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 26px;
  height: 15px;
  flex-shrink: 0;
  padding: 2px;
  border-radius: 9px;
  background: #405168;
  transition: background .15s ease;
}
.digitalSwitchThumb {
  display: block;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #d1d9e4;
  transition: transform .15s ease;
}
.digitalInputHigh .digitalSwitch { background: #0d9488; }
.digitalInputHigh .digitalSwitchThumb { transform: translateX(11px); background: #ecfffb; }
.serialCommand {
  display: flex;
  width: 100%;
  min-width: 0;
  border: 1px solid #344358;
  border-radius: 4px;
  overflow: hidden;
  background: #0a1422;
}
.serialCommand input {
  flex: 1;
  min-width: 0;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 9px 10px;
  color: #f1f5f9;
  font: 12px/1.3 var(--font-mono);
}
.serialCommand input::placeholder { color: #64748b; }
.serialCommand button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  flex-shrink: 0;
  padding: 0 12px;
  border: 0;
  border-left: 1px solid #247f78;
  background: #123b3a;
  color: #81f5e4;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.serialCommand button:hover { background: #18524c; }
.serialHint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: #71859a;
  font-size: 10px;
}
.serialHintDot {
  width: 5px;
  height: 5px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #2dd4bf;
}
.serialHint kbd {
  margin-left: auto;
  padding: 1px 4px;
  border: 1px solid #344358;
  border-radius: 3px;
  font: 10px/1.2 var(--font-mono);
  color: #9aaac0;
}
.buzzerMonitor {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid #344358;
  border-radius: 4px;
  background: #172536;
}
.buzzerSignal {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 42px;
  height: 36px;
  flex-shrink: 0;
  border: 1px solid #364458;
  border-radius: 3px;
  background: #101a27;
}
.buzzerSignal span {
  width: 3px;
  border-radius: 2px;
  background: #526176;
  transition: background .2s ease;
}
.buzzerActive .buzzerSignal span { background: #f59e0b; }
.buzzerActive .buzzerSignal { border-color: #876522; background: #292315; }
.buzzerReadout {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.buzzerReadout strong {
  font: 600 14px/1.2 var(--font-mono);
  color: #e2e8f0;
}
.buzzerReadout > span {
  font-size: 10px;
  color: #8293a9;
}
.buzzerActive .buzzerReadout strong { color: #fbbf24; }
.buzzerStatus {
  padding: 4px 6px;
  background: #263446;
  border-radius: 3px;
  color: #a9b7c8;
  font: 700 9px/1.1 var(--font-mono);
  white-space: nowrap;
}
.buzzerActive .buzzerStatus { color: #fbbf24; background: #422e11; }
.consoleMeta { color: var(--color-slate-600); font-style: italic; }
.peripheralCaption {
display: flex;
flex-direction: column;
gap: 3px;
}
</style>
