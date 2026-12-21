<script setup lang="ts">
import { computed } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { fieldCaption } from '~/services/fieldCaptions'
import { applyReferenceDrop, isBindableField, parseReferencePayload } from '~/services/fieldReferences'
import { characterFromValue, characterToValue, editorForType, parseEditorNumber } from '~/services/valueEditors'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import ExpressionValue from './ExpressionValue.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import type { Block, FieldDefinition, FieldValue } from '#shared/types/blocks'

const props = defineProps<{ block: Block }>()
const workspace = useWorkspaceStore()
const definitions = computed(() => {
  if (props.block.key === 'param' && props.block.fields.usage === 'use') {
    return [{name:'parameterId', type:'select' as const}]
  }
  const fields = [...(blockDefinitions[props.block.key].fields ?? [])]
  if (props.block.key === 'function_call') {
    const fnId = String(props.block.fields.functionId ?? '')
    for (const param of workspace.functionParameters(fnId)) fields.push({
      name: `arg_${param.id}`, type: 'number' as const, default: 0,
    })
  }
  return fields
})
function argumentLabel(field: FieldDefinition): string {
  if (!field.name.startsWith('arg_')) return field.name
  const param = workspace.functionParameters(String(props.block.fields.functionId ?? ''))
    .find(p => `arg_${p.id}` === field.name)
  return param?.name ?? field.name
}
const hasMultipleVisibleFields = computed(() =>
  definitions.value.filter(field => shown(field) && field.type !== 'matrix_grid').length > 1)

function inputCaption(field: FieldDefinition): string {
  return field.name.startsWith('arg_') ? argumentLabel(field) : fieldCaption(field.name)
}

function update(field: FieldDefinition, value: FieldValue) {
  workspace.updateField(props.block.id, field.name, value)
}
function selectsDeclaredName(): boolean {
  return (props.block.key === 'variable' && (props.block.fields.mode === 'use' || props.block.fields.mode === 'assign')) ||
    (props.block.key === 'constant' && props.block.fields.mode === 'use')
}
function nameOptions(): string[] {
  return props.block.key === 'variable' || props.block.key === 'constant'
    ? workspace.declaredSymbols(props.block.key) : []
}
function shown(field: FieldDefinition): boolean {
  const lcdModes: Record<string, Record<string, string[]>> = {
    lcd_value: { integer: ['value'], decimal: ['value','precision'], boolean: ['value'], percent: ['value'], label: ['value','label'] },
    lcd_format: { left: ['text','width'], center: ['text','width'], right: ['text','width'], pad: ['text','width','fill'], truncate: ['text','width'] },
    lcd_glyph: { define: ['slot','grid'], show: ['slot'], modify: ['slot','grid'] },
    lcd_progress: { percent: ['value','width'], ratio: ['value','maximum','width'], indeterminate: ['width'], clear: ['width'] },
    lcd_menu: { define: ['entries'], next: [], previous: [], select: [], selected: [] },
    lcd_page: { define: ['entries'], show: ['index'], next: [], previous: [], current: [] },
    lcd_scroll: { left: [], right: [], auto: ['text','interval'], pause: [], stop: [] },
    lcd_cursor: { show: [], hide: [], blink: [], solid: [] },
    lcd_region: { write_line: ['row','text'], clear_line: ['row'], replace: ['row','column','text','width'], update_if_changed: ['row','column','text'] },
    lcd_indicator: { battery: ['value','row','column'], signal: ['value','row','column'], boolean: ['value','row','column'], alert: ['value','row','column'], temperature: ['value','row','column'] },
  }
  if (lcdModes[props.block.key]) return field.name === 'mode' || (lcdModes[props.block.key]?.[String(props.block.fields.mode)] ?? []).includes(field.name)
  if (props.block.key === 'variable' || props.block.key === 'constant') {
    const mode = props.block.fields.mode
    if (field.name === 'value' && mode === 'use') return false
    if (field.name === 'dataType' && mode !== 'init') return false
  }
  if (props.block.key === 'random_number' && field.name === 'min' && props.block.fields.mode !== 'range') return false
  if (props.block.key === 'math_function' && field.name === 'other' && !['min','max','pow'].includes(String(props.block.fields.mode))) return false
  if (props.block.key === 'array_data' && ((field.name === 'size' && props.block.fields.mode !== 'declare') || (field.name === 'index' && props.block.fields.mode === 'declare') || (field.name === 'value' && props.block.fields.mode !== 'set'))) return false
  if (props.block.key === 'time_micros' && field.name === 'from' && props.block.fields.mode !== 'elapsed') return false
  if (props.block.key === 'eeprom_memory' && field.name === 'value' && props.block.fields.mode === 'read') return false
  if (props.block.key === 'i2c_bus' && ((props.block.fields.mode === 'begin' && ['address','value'].includes(field.name)) || (field.name === 'value' && props.block.fields.mode === 'read'))) return false
  if (props.block.key === 'analog_joystick' && ((field.name === 'deadzone' && !['direction','angle'].includes(String(props.block.fields.mode))) || (field.name === 'buttonPin' && props.block.fields.mode !== 'button'))) return false
  if (props.block.key === 'rotary_encoder' && field.name === 'pinB' && props.block.fields.mode === 'reset') return false
  if (props.block.key === 'stepper_motor' && ((field.name === 'steps' && !['forward','backward','position'].includes(String(props.block.fields.mode))) || (field.name === 'speed' && !['speed','setup'].includes(String(props.block.fields.mode))))) return false
  if (props.block.key === 'neopixel_strip' && (
    (field.name === 'count' && props.block.fields.mode !== 'begin') ||
    (field.name === 'index' && props.block.fields.mode !== 'pixel') ||
    (['red','green','blue'].includes(field.name) && !['pixel','fill'].includes(String(props.block.fields.mode))) ||
    (field.name === 'brightness' && props.block.fields.mode !== 'brightness')
  )) return false
  if (props.block.key === 'state_transition' && field.name === 'state' && props.block.fields.mode !== 'set') return false
  if (props.block.key === 'switch_branch' && field.name === 'value' && props.block.fields.mode === 'default') return false
  if (props.block.key === 'nonblocking_timer' && field.name === 'interval' && props.block.fields.mode === 'reset') return false
  if (props.block.key === 'external_interrupt' && field.name === 'edge' && props.block.fields.mode !== 'attach') return false
  if (props.block.key === 'spi_bus' && ((field.name === 'value' && props.block.fields.mode !== 'transfer') || (field.name === 'clockMode' && props.block.fields.mode !== 'configure'))) return false
  if (props.block.key === 'lcd_i2c' && (
    (field.name === 'columns' && props.block.fields.mode !== 'begin') ||
    (field.name === 'message' && props.block.fields.mode !== 'print') ||
    (['column','row'].includes(field.name) && props.block.fields.mode !== 'cursor') ||
    (field.name === 'state' && props.block.fields.mode !== 'backlight')
  )) return false
  if (props.block.key === 'dc_motor' && field.name === 'speed' && !['forward','reverse','speed'].includes(String(props.block.fields.mode))) return false
  if (props.block.key === 'shift_register' && ((field.name === 'value' && props.block.fields.mode !== 'write') || (field.name === 'index' && !['set','clear'].includes(String(props.block.fields.mode))))) return false
  if (props.block.key === 'op_logic' && field.name === 'right' && props.block.fields.mode === 'not') return false
  if (props.block.key === 'time_millis' && field.name === 'from' && props.block.fields.mode !== 'elapsed') return false
  if (props.block.key === 'buzzer') {
    if (field.name === 'frequency' && props.block.fields.mode === 'stop') return false
    if (field.name === 'duration' && props.block.fields.mode !== 'timed') return false
  }
  return true
}
function bindable(field: FieldDefinition): boolean {
  return field.name.startsWith('arg_') && props.block.key === 'function_call'
    ? true : isBindableField(props.block.key, field.name)
}
function onDragOver(event: DragEvent, field: FieldDefinition) {
  if (!bindable(field)) return
  event.preventDefault()
  event.stopPropagation()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
}
function onDrop(event: DragEvent, field: FieldDefinition) {
  if (!bindable(field)) return
  event.preventDefault()
  event.stopPropagation()
  const payload = parseReferencePayload(event.dataTransfer?.getData('text/plain') ?? '')
  applyReferenceDrop(workspace, payload, props.block.id, field.name)
}
function selectValue(field: FieldDefinition, event: Event) {
  const selected = (event.target as HTMLSelectElement).value
  const sample = field.options?.[0]
  update(field, typeof sample === 'number' ? Number(selected) : selected)
}
function valueEditor(field: FieldDefinition) {
  return editorForType(workspace.inputValueType(props.block.id, field.name), field.min, field.max)
}
function numberValue(field: FieldDefinition, event: Event) {
  const parsed = parseEditorNumber((event.target as HTMLInputElement).value, valueEditor(field))
  if (parsed !== null) update(field, parsed)
}
function checkboxValue(field: FieldDefinition, event: Event) {
  update(field, (event.target as HTMLInputElement).checked ? 1 : 0)
}
function charValue(field: FieldDefinition, event: Event) {
  const parsed = characterToValue((event.target as HTMLInputElement).value)
  if (parsed !== null) update(field, parsed)
}
</script>

<template>
  <template v-for="field in definitions" :key="field.name">
  <span v-if="shown(field)"
    :data-expression-field="bindable(field) ? field.name : undefined"
    :data-expression-owner="bindable(field) ? block.id : undefined"
     :class="[$style.fieldSlot, bindable(field) ? $style.dropSlot : '', hasMultipleVisibleFields && field.type !== 'matrix_grid' ? $style.labeledField : '']"
    @dragover="onDragOver($event, field)" @drop="onDrop($event, field)">
    <span v-if="hasMultipleVisibleFields && field.type !== 'matrix_grid'" :class="$style.fieldCaption" :data-input-caption="field.name">{{ inputCaption(field) }}</span>
    <template v-if="isFieldReference(block.fields[field.name]) || isFieldOperation(block.fields[field.name]) || isFieldParameterReference(block.fields[field.name]) || isFieldFunctionCall(block.fields[field.name]) || isFieldBuiltin(block.fields[field.name])">
      <span :class="$style.valueWithUnit">
        <ExpressionValue :block-id="block.id" :field-name="field.name" :value="block.fields[field.name] ?? 0" :default-value="field.default ?? field.options?.[0] ?? 0" />
        <span v-if="field.unit" :class="$style.unitSuffix" :data-field-unit="field.name" aria-hidden="true">{{ field.unit }}</span>
      </span>
    </template>
    <select v-else-if="block.key === 'param' && field.name === 'parameterId'"
      aria-label="Paramètre utilisé" :value="block.fields.parameterId"
      @change="update(field, ($event.target as HTMLSelectElement).value)"
      @click.stop @mousedown.stop :class="$style.fieldName3">
      <option v-for="param in workspace.functionParameters(workspace.containingFunction(block.id) ?? '')"
        :key="param.id" :value="param.id">{{ param.name || param.id }}</option>
    </select>
    <select v-else-if="block.key === 'function_call' && field.name === 'functionId'"
      aria-label="Fonction à appeler" :value="block.fields.functionId"
      @change="update(field, ($event.target as HTMLSelectElement).value)"
      @click.stop @mousedown.stop :class="$style.fieldName3">
      <option v-for="fn in workspace.functions" :key="fn.id" :value="fn.id">{{ fn.fields.name || fn.id }}</option>
    </select>
    <span v-else-if="field.name.startsWith('arg_') && block.key === 'function_call'" :class="$style.argument">
      <span v-if="!hasMultipleVisibleFields">{{ argumentLabel(field) }}</span>
      <input v-if="valueEditor(field).kind === 'checkbox'" type="checkbox" role="switch"
        :aria-label="`Argument ${argumentLabel(field)}`" :checked="block.fields[field.name] === 1"
        @change="checkboxValue(field, $event)" @click.stop @mousedown.stop :class="$style.switchInput" />
      <input v-else-if="valueEditor(field).kind === 'character'" type="text" maxlength="1" inputmode="text"
        :aria-label="`Argument ${argumentLabel(field)}`" :value="characterFromValue(block.fields[field.name])"
        @input="charValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName1" />
      <input v-else type="number" :aria-label="`Argument ${argumentLabel(field)}`"
        :value="block.fields[field.name]" :step="valueEditor(field).step"
        :min="valueEditor(field).min" :max="valueEditor(field).max" :inputmode="valueEditor(field).inputMode"
        @input="numberValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName1" />
    </span>
    <span v-else-if="field.type === 'select'" :class="$style.valueWithUnit">
      <select :aria-label="field.name" :value="block.fields[field.name]"
        @change="selectValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName3">
        <option v-for="option in field.options" :key="option" :value="option">
          {{ field.name === 'mode' ? (({ init: 'Initialisation', use: 'Utilisation', assign: 'Assignation' } as Record<string, string>)[String(option)] || option) : option }}
        </option>
      </select>
      <span v-if="field.unit" :class="$style.unitSuffix" :data-field-unit="field.name" aria-hidden="true">{{ field.unit }}</span>
    </span>
    <select v-else-if="field.name === 'name' && selectsDeclaredName()" :aria-label="field.name"
      :value="nameOptions().includes(String(block.fields.name ?? '')) ? block.fields.name : ''"
      :disabled="nameOptions().length === 0"
      @change="update(field, ($event.target as HTMLSelectElement).value)"
      @click.stop @mousedown.stop :class="$style.fieldName3">
      <option value="" disabled>{{ nameOptions().length ? 'Choisir une déclaration' : 'Aucune déclaration' }}</option>
      <option v-for="name in nameOptions()" :key="name" :value="name">{{ name }}</option>
    </select>
    <input v-else-if="field.type === 'text'" type="text" :aria-label="field.name" :value="block.fields[field.name]" placeholder="Nom..."
      @input="update(field, ($event.target as HTMLInputElement).value)" @click.stop @mousedown.stop :class="$style.fieldName2" />
    <input v-else-if="field.type === 'number' && valueEditor(field).kind === 'checkbox'"
      type="checkbox" role="switch" :aria-label="field.name" :checked="block.fields[field.name] === 1"
      @change="checkboxValue(field, $event)" @click.stop @mousedown.stop :class="$style.switchInput" />
    <input v-else-if="field.type === 'number' && valueEditor(field).kind === 'character'"
      type="text" maxlength="1" inputmode="text" :aria-label="field.name"
      :value="characterFromValue(block.fields[field.name])"
      @input="charValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName1" />
    <span v-else-if="field.type === 'number'" :class="$style.valueWithUnit">
      <input type="number" :aria-label="field.name" :value="block.fields[field.name]"
        :min="valueEditor(field).min" :max="valueEditor(field).max"
        :step="valueEditor(field).step" :inputmode="valueEditor(field).inputMode"
        @input="numberValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName1" />
      <span v-if="field.unit" :class="$style.unitSuffix" :data-field-unit="field.name" aria-hidden="true">{{ field.unit }}</span>
    </span>
  </span>
  </template>
</template>

<style module>
.fieldName3 {
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--abs-muted);
background-color: var(--abs-muted);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--abs-accent-soft);
&:focus {
    border-color: var(--abs-accent);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}

.fieldName2 {
width: calc(var(--spacing) * 28);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--abs-muted);
background-color: var(--abs-muted);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-pink-400);
&:focus {
    border-color: var(--color-pink-500);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}

.fieldName1 {
width: calc(var(--spacing) * 20);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--abs-muted);
background-color: var(--abs-muted);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--abs-success);
&:focus {
    border-color: var(--abs-accent);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}
.switchInput { width:15px; height:15px; margin-inline:5px; accent-color:var(--abs-accent); cursor:pointer; }
 .fieldSlot { display:inline-flex; align-items:center; max-width:100%; }
.labeledField { flex-direction:column; align-items:flex-start; gap:4px; }
.fieldCaption { display:block; font-size:10px; line-height:1.3; font-weight:600; color: var(--abs-muted); letter-spacing:.01em; white-space:nowrap; }
.valueWithUnit { display:inline-flex; align-items:center; gap:4px; min-width:0; max-width:100%; }
.unitSuffix { flex-shrink:0; font-size:10px; line-height:1.3; font-weight:600; color: var(--abs-muted); white-space:nowrap; }
.dropSlot { border-radius:5px; outline:1px dashed transparent; min-height:26px; }
.dropSlot:hover { outline-color:rgba(45,212,191,.35); }
.dropSlot:has(> .referenceChip) { outline:none; }
.referenceChip { display:inline-flex; align-items:center; gap:5px; border:1px solid var(--abs-accent); border-radius:6px; background:#0f3b3a; padding:3px 5px; color:#99f6e4; font-size:10px; cursor:default; }
.referenceName { width:76px; min-width:0; background:var(--abs-surface); padding:3px; border:1px solid #115e59; border-radius:3px; color:var(--abs-on-accent); font:inherit; }
.removeRef { color:#fda4af; font-weight:bold; padding:0 3px; }
 .argument { display:inline-flex; align-items:center; gap:4px; color:var(--abs-muted); font-size:10px; }

/* Keep field editors dense on phones without changing input semantics. */
@media (max-width: 600px) {
  .fieldSlot { min-width: 0; }
  .labeledField { gap: 2px; }
  .fieldCaption { font-size: 9px; line-height: 1.2; }
  .fieldName1, .fieldName2, .fieldName3 {
    min-height: 28px;
    padding: 3px 6px;
    font-size: 11px;
    line-height: 1.25;
    max-width: 100%;
  }
  .fieldName1 { width: 58px; }
  .fieldName2 { width: 94px; }
  .fieldName3 { max-width: 135px; }
  .valueWithUnit { gap: 3px; }
  .unitSuffix { font-size: 9px; }
  .dropSlot { min-height: 28px; }
  .referenceChip { gap: 3px; padding: 2px 4px; }
  .referenceName { width: 68px; }
  .argument { gap: 3px; }
}

/* LOT2-A chips slots et champs */
.field { gap: 6px; }
.fieldInput, .fieldSelect { padding: 7px 10px; border-radius: 999px; background: rgba(255,255,255,.92); color: #0f172a; border: 1.5px solid rgba(255,255,255,.9); font-family: var(--abs-font-code); font-weight: 700; }
.referenceInput { padding: 7px 10px; border-radius: 999px; border: 1.5px dashed rgba(255,255,255,.85); background: rgba(15,23,42,.18); color: #fff; font-family: var(--abs-font-code); }
.referenceInput::placeholder { color: rgba(255,255,255,.85); font-style: italic; }
.referenceInput[readonly] { border-style: solid; background: rgba(255,255,255,.28); opacity: .92; }
.referenceBadge { padding: 3px 8px; border-radius: 999px; background: rgba(15,23,42,.35); color: #fff; font-size: 11px; font-weight: 800; }
.fieldCaption { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; opacity: .9; }
.fieldUnit { font-family: var(--abs-font-code); font-weight: 700; }

</style>
