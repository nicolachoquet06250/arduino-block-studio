<script setup lang="ts">
import { computed } from 'vue'
import blockColors from '~/assets/css/blockColors.module.css'
import { builtinType } from '~/services/builtins'
import { blockDefinitions } from '#shared/data/blocks'
import { fieldCaption } from '~/services/fieldCaptions'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { applyReferenceDrop, parseReferencePayload } from '~/services/fieldReferences'
import { characterFromValue, characterToValue, editorForType, parseEditorNumber } from '~/services/valueEditors'
import type { ExpressionSide, FieldValue, FieldDefinition } from '#shared/types/blocks'

defineOptions({ name: 'ExpressionValue' })
const props = withDefaults(defineProps<{
  blockId: string
  fieldName: string
  value: FieldValue
  path?: ExpressionSide[]
  defaultValue?: FieldValue
}>(), { path: () => [], defaultValue: 0 })
const store = useWorkspaceStore()
const reference = computed(() => isFieldReference(props.value) ? props.value : null)
const referenceType = computed(() => reference.value &&
  store.symbolDeclarations(reference.value.symbol).find(item => item.name === reference.value?.name)?.dataType)
const operation = computed(() => isFieldOperation(props.value) ? props.value : null)
const builtin = computed(() => isFieldBuiltin(props.value) ? props.value : null)
const builtinFields = computed((): FieldDefinition[] => builtin.value && builtin.value.key !== 'for_counter'
  ? [...(blockDefinitions[builtin.value.key].fields ?? [])] : [])
function showBuiltinField(field: FieldDefinition): boolean {
  if (!builtin.value) return false
  if (builtin.value.key === 'random_number' && field.name === 'min' && builtin.value.args.mode !== 'range') return false
  if (builtin.value.key === 'math_function' && field.name === 'other' && !['min','max','pow'].includes(String(builtin.value.args.mode))) return false
  if (builtin.value.key === 'time_micros' && field.name === 'from' && builtin.value.args.mode !== 'elapsed') return false
  if (builtin.value.key === 'array_data' && ['size', 'value'].includes(field.name)) return false
  if (builtin.value.key === 'eeprom_memory' && field.name === 'value') return false
  if (builtin.value.key === 'i2c_bus' && field.name === 'value') return false
  if (builtin.value.key === 'rotary_encoder' && field.name === 'mode') return true
  if (builtin.value.key === 'stepper_motor' && field.name !== 'mode') return false
  if (builtin.value.key === 'state_transition' && field.name !== 'mode') return false
  if (builtin.value.key === 'analog_joystick' && ((field.name === 'buttonPin' && builtin.value.args.mode !== 'button') || (field.name === 'deadzone' && !['direction','angle'].includes(String(builtin.value.args.mode))))) return false
  if (builtin.value.key === 'external_interrupt' && (field.name === 'mode' || field.name === 'edge')) return false
  if (builtin.value.key === 'spi_bus' && (field.name === 'mode' || field.name === 'clockMode')) return false
  if (builtin.value.key === 'op_logic' && field.name === 'right' && builtin.value.args.mode === 'not') return false
  if (builtin.value.key === 'time_millis' && field.name === 'from' && builtin.value.args.mode !== 'elapsed') return false
  return true
}
const hasMultipleBuiltinFields = computed(() => builtinFields.value.filter(showBuiltinField).length > 1)

function changeBuiltinOption(field: FieldDefinition, event: Event) {
  if (!builtin.value) return
  const raw = (event.target as HTMLSelectElement).value
  const next = typeof field.options?.[0] === 'number' ? Number(raw) : raw
  set({ ...builtin.value, args: { ...builtin.value.args, [field.name]: next } })
}
const functionCall = computed(() => isFieldFunctionCall(props.value) ? props.value : null)
const selectedFunction = computed(() => store.functions.find(fn => fn.id === functionCall.value?.functionId))
const compatibleFunctions = computed(() => store.matchingFunctionsForField(props.blockId, props.fieldName, props.path))
const functionParameters = computed(() => selectedFunction.value
  ? store.functionParameters(selectedFunction.value.id) : [])
function changeFunction(event: Event) {
  store.setFunctionValue(props.blockId, props.fieldName, props.path,
    (event.target as HTMLSelectElement).value)
}
const parameter = computed(() => isFieldParameterReference(props.value) ? props.value : null)
const parameterOptions = computed(() => parameter.value
  ? store.matchingParametersForField(props.blockId, props.fieldName, props.path) : [])
const selectedParameterId = computed(() => parameter.value?.parameterId ?? '')
function onParameter(event: Event) {
  if (!parameter.value) return
  set({ ...parameter.value, parameterId: (event.target as HTMLSelectElement).value })
}
const names = computed(() => reference.value
  ? store.matchingSymbolsForField(reference.value.symbol, props.blockId, props.fieldName, props.path) : [])
const valueEditor = computed(() => editorForType(store.inputValueType(props.blockId, props.fieldName, props.path)))
const tokenPath = computed(() => props.path.join('.'))
const referenceLabel = computed(() => props.path.length ? `Référence ${props.path.at(-1)}` : `Référence ${props.fieldName}`)

function set(next: FieldValue) {
  store.setExpressionValue(props.blockId, props.fieldName, props.path, next)
}
function onNumber(event: Event) {
  const parsed = parseEditorNumber((event.target as HTMLInputElement).value, valueEditor.value)
  if (parsed !== null) set(parsed)
}
function onCheckbox(event: Event) { set((event.target as HTMLInputElement).checked ? 1 : 0) }
function onCharacter(event: Event) {
  const parsed = characterToValue((event.target as HTMLInputElement).value)
  if (parsed !== null) set(parsed)
}
function onReference(event: Event) {
  if (!reference.value) return
  set({ ...reference.value, name: (event.target as HTMLSelectElement).value })
}
function reset() { set(props.path.length ? 0 : props.defaultValue) }
function drop(event: DragEvent) {
  const payload = parseReferencePayload(event.dataTransfer?.getData('text/plain') ?? '')
  applyReferenceDrop(store, payload, props.blockId, props.fieldName, props.path)
}
function dragover(event: DragEvent) {
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
}
function sidePath(side: ExpressionSide): ExpressionSide[] { return [...props.path, side] }
function argumentPath(parameterId: string): ExpressionSide[] { return sidePath(`arg_${parameterId}`) }
</script>

<template>
  <span :class="$style.expression" :data-expression-owner="blockId"
    :data-expression-field="fieldName" :data-expression-path="tokenPath"
    @dragover.stop.prevent="dragover" @drop.stop.prevent="drop"
    @click.stop @mousedown.stop>
    <span v-if="reference" :class="[$style.reference, blockColors[reference.symbol]]" data-usage-locked="true">
      <span :class="$style.referenceBadge"><i class="fa-solid fa-lock" aria-hidden="true" /> Lecture seule</span>
      <select :aria-label="referenceLabel" :value="names.includes(reference.name) ? reference.name : ''"
        :disabled="names.length === 0" @change="onReference" @pointerdown.stop @mousedown.stop>
        <option value="" disabled>{{ names.length ? 'Choisir une déclaration' : 'Aucune déclaration' }}</option>
        <option v-for="name in names" :key="name" :value="name">{{ name }}</option>
      </select>
      <span v-if="referenceType">· {{ referenceType }}</span>
      <button type="button" :aria-label="`Retirer la référence ${path.at(-1) ?? fieldName}`" @click.stop="reset">×</button>
    </span>
    <span v-else-if="parameter" :class="[$style.reference, blockColors.logic]" data-parameter-reference="true">
      <i class="fa-solid fa-link" aria-hidden="true" />
      <span>Param · utilisation</span>
      <select :aria-label="`Paramètre ${path.at(-1) ?? fieldName}`"
        :value="parameterOptions.some(p => p.id === selectedParameterId) ? selectedParameterId : ''"
        :disabled="parameterOptions.length === 0"
        @change="onParameter" @click.stop @mousedown.stop @pointerdown.stop>
        <option value="" disabled>{{ parameterOptions.length ? 'Choisir un paramètre' : 'Aucun paramètre' }}</option>
        <option v-for="option in parameterOptions" :key="option.id" :value="option.id">{{ option.name || option.id }}</option>
      </select>
      <button type="button" :aria-label="`Retirer le paramètre ${path.at(-1) ?? fieldName}`" @click.stop="reset">×</button>
    </span>
    <span v-else-if="functionCall" :class="[$style.operation, blockColors.logic]" data-function-expression>
      <span :class="$style.operator">ƒ</span>
      <span :class="[$style.argument, functionParameters.length ? $style.stackedArgument : '']">
        <span v-if="functionParameters.length" :class="$style.inputCaption" data-input-caption="functionId">Fonction</span>
        <select aria-label="Fonction utilisée en valeur" :value="functionCall.functionId"
          @change="changeFunction" @click.stop @mousedown.stop @pointerdown.stop>
          <option v-for="fn in compatibleFunctions" :key="fn.id" :value="fn.id">{{ fn.fields.name || fn.id }}</option>
        </select>
      </span>
      <span v-for="arg in functionParameters" :key="arg.id" :class="[$style.argument, $style.stackedArgument]">
        <span :class="$style.inputCaption" :data-input-caption="`arg_${arg.id}`">{{ arg.name }}</span>
        <ExpressionValue :block-id="blockId" :field-name="fieldName"
          :path="argumentPath(arg.id)" :value="functionCall.args[`arg_${arg.id}`] ?? 0" />
      </span>
      <button type="button" :class="$style.clear" :aria-label="`Retirer l'appel de fonction ${fieldName}`"
        @click.stop="reset">×</button>
    </span>
    <span v-else-if="builtin" :class="[$style.operation, blockColors[builtin.key === 'for_counter' ? 'logic' : blockDefinitions[builtin.key].color]]" data-builtin-expression>
      <span :class="$style.operator">{{ builtin.key === 'for_counter' ? 'Compteur for' : blockDefinitions[builtin.key].title }}</span>
      <span v-for="field in builtinFields" v-show="showBuiltinField(field)" :key="field.name"
        :class="[$style.argument, hasMultipleBuiltinFields ? $style.stackedArgument : '']">
        <span :class="hasMultipleBuiltinFields ? $style.inputCaption : ''"
          :data-input-caption="hasMultipleBuiltinFields ? field.name : undefined">{{ fieldCaption(field.name) }}</span>
        <span :class="$style.valueWithUnit">
          <ExpressionValue v-if="field.type === 'number'" :block-id="blockId"
            :field-name="fieldName" :path="sidePath(`builtin_${field.name}`)"
            :value="builtin.args[field.name] ?? 0" />
          <input v-else-if="field.type === 'text'" type="text" :aria-label="`Paramètre ${field.name}`"
            :value="builtin.args[field.name]" @input="set({ ...builtin, args: { ...builtin.args, [field.name]: ($event.target as HTMLInputElement).value } })"
            @click.stop @mousedown.stop @pointerdown.stop />
          <select v-else :aria-label="`Paramètre ${field.name}`"
            :value="builtin.args[field.name]" @change="changeBuiltinOption(field, $event)"
            @click.stop @mousedown.stop @pointerdown.stop>
            <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
          </select>
          <span v-if="field.unit" :class="$style.unitSuffix" :data-field-unit="field.name" aria-hidden="true">{{ field.unit }}</span>
        </span>
      </span>
      <span>· {{ builtinType(builtin) }}</span>
      <button type="button" :class="$style.clear" :aria-label="`Retirer l'expression ${fieldName}`"
        @click.stop="reset">×</button>
    </span>
    <span v-else-if="operation" :class="[$style.operation, blockColors.operation]" data-arithmetic-expression>
      <span :class="[$style.argument, $style.stackedArgument]">
        <span :class="$style.inputCaption" data-input-caption="left">Entrée gauche</span>
        <ExpressionValue :block-id="blockId" :field-name="fieldName" :path="sidePath('left')"
          :value="operation.left" />
      </span>
      <span :class="$style.operator" :aria-label="`Opérateur ${operation.operator}`">{{ operation.operator }}</span>
      <span :class="[$style.argument, $style.stackedArgument]">
        <span :class="$style.inputCaption" data-input-caption="right">Entrée droite</span>
        <ExpressionValue :block-id="blockId" :field-name="fieldName" :path="sidePath('right')"
          :value="operation.right" />
      </span>
      <button type="button" :class="$style.clear" :aria-label="`Retirer l'opération ${fieldName}`"
        @click.stop="reset">×</button>
    </span>
    <input v-else-if="valueEditor.kind === 'checkbox'" type="checkbox" role="switch"
      :class="$style.switchInput" :aria-label="`Opérande ${path.at(-1) ?? fieldName}`"
      :checked="value === 1" @change="onCheckbox" @click.stop @pointerdown.stop @mousedown.stop />
    <input v-else-if="valueEditor.kind === 'character'" type="text" maxlength="1" inputmode="text"
      :class="$style.number" :aria-label="`Opérande ${path.at(-1) ?? fieldName}`"
      :value="characterFromValue(value)"
      @input="onCharacter" @click.stop @pointerdown.stop @mousedown.stop />
    <input v-else type="number" :class="$style.number" :aria-label="`Opérande ${path.at(-1) ?? fieldName}`"
      :value="typeof value === 'number' ? value : 0"
      :min="valueEditor.min" :max="valueEditor.max" :step="valueEditor.step" :inputmode="valueEditor.inputMode"
      @input="onNumber" @click.stop @pointerdown.stop @mousedown.stop />
  </span>
</template>

<style module>
.expression, .operation, .argument, .reference, .valueWithUnit {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  gap: 4px;
}
.operation, .reference {
  position: relative;
  padding: 2px 4px 2px 8px;
  border: 1px solid white;
  border-radius: 7px;
  background: var(--block-color);
  color: #fff;
  font-size: 11px;
  line-height: 1.3;
  font-weight: 600;
}
.reference[data-usage-locked] { margin-top: 9px; }
.referenceBadge {
  position: absolute;
  top: -11px;
  left: 6px;
  border: 1px solid #f59e0b;
  border-radius: 20px;
  padding: 1px 7px;
  font-size: 9px;
  background: #0f172a;
  white-space: nowrap;
}
.referenceBadge i { color: #fbbf24; }
.stackedArgument { flex-direction: column; align-items: flex-start; gap: 3px; }
.inputCaption { font-size: 10px; }
.operator { overflow-wrap: anywhere; }
.unitSuffix { flex: none; }
.expression :is(input:not([type="checkbox"]), select) {
  field-sizing: content;
  min-width: 5ch;
  max-width: min(100%, 20ch);
  min-height: 22px;
  padding: 2px 4px;
  border: 0;
  border-radius: 4px;
  background: rgb(0 0 0 / 18%);
  color: #fff;
  font: inherit;
}
.expression select { cursor: pointer; }
.expression option { background: var(--abs-surface); color: var(--abs-text); }
.expression :is(input, select):focus-visible { outline: 2px solid #fff; outline-offset: 0; }
.switchInput { width: 16px; height: 16px; accent-color: var(--abs-accent); cursor: pointer; }
.clear, .reference button {
  min-width: 24px;
  min-height: 24px;
  border-radius: 4px;
  font-size: 16px;
  line-height: 1;
}
.clear:hover, .reference button:hover { background: rgb(0 0 0 / 20%); }
@media (max-width: 600px), (pointer: coarse) {
  .expression :is(input:not([type="checkbox"]), select, button) { min-height: 28px; }
}
</style>
