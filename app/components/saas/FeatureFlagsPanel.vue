<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { dbBoolean, SAAS_PLANS } from '#shared/saas/plans'
import { featureFlagEnabled } from '#shared/saas/promoCode'
import AdminSwitchIcon from './AdminSwitchIcon.vue'
import ui from '~/assets/css/dashboard.module.css'

interface FlagSettings {
  key: string
  description: string
  enabledGlobally: boolean
  enabledForPlans: string | null
}
interface Flag extends FlagSettings {
  id: number
  known: boolean
  effect: string
}
const props = defineProps<{ flags: Flag[], readOnly?: boolean }>()
const emit = defineEmits<{
  save: [payload: FlagSettings]
  toggle: [flag: Flag]
  remove: [flag: Flag]
}>()
const form = ref<FlagSettings | null>(null)
const plans = ref<string[]>([])
const editing = ref(false)
const keyInput = ref<HTMLInputElement>()
const descriptionInput = ref<HTMLInputElement>()
const submittedKey = ref('')
const duplicate = computed(() => !editing.value && props.flags.some(flag => flag.key === form.value?.key.trim()))
const isOn = (flag: Flag) => dbBoolean(flag.enabledGlobally) || !!flag.enabledForPlans

async function openForm(flag?: Flag) {
  editing.value = !!flag
  submittedKey.value = ''
  plans.value = (flag?.enabledForPlans ?? '').split(',').map(code => code.trim()).filter(Boolean)
  form.value = {
    key: flag?.key ?? '', description: flag?.description ?? '',
    enabledGlobally: dbBoolean(flag?.enabledGlobally), enabledForPlans: null,
  }
  await nextTick()
  const input = flag ? descriptionInput.value : keyInput.value
  input?.focus()
}
function submit() {
  if (props.readOnly || !form.value || duplicate.value) return
  submittedKey.value = form.value.key.trim()
  emit('save', {
    ...form.value,
    key: submittedKey.value,
    enabledForPlans: !form.value.enabledGlobally && plans.value.length ? plans.value.join(',') : null,
  })
}
// Conserver la saisie si l'enregistrement échoue.
watch(() => props.flags, flags => {
  if (flags.some(flag => flag.key === submittedKey.value)) form.value = null
})
</script>

<template>
  <section :class="ui.stack">
    <div>
      <h2 :class="ui.pageTitle">Feature flags</h2>
      <p :class="ui.subtitle">Activez une fonctionnalité par plan, sans redéployer. Idéal pour tester une nouveauté en Maker avant de l’ouvrir à tous.</p>
    </div>

    <div :class="ui.panel">
      <h3 :class="[ui.title, $style.mobileTitle]">Fonctionnalités par plan</h3>
      <ul v-if="flags.length" :class="[ui.list, $style.flags]">
        <li v-for="flag in flags" :key="flag.id">
          <div :class="$style.identity">
            <div :class="$style.heading">
              <strong>{{ flag.key }}</strong>
              <img v-if="flag.description?.toLowerCase().includes('.ino')" src="/figma-admin/ino.svg" alt="" width="16" height="16" />
              <img v-if="flag.description?.toLowerCase().includes('.hex')" src="/figma-admin/hex.svg" alt="" width="16" height="16" />
              <span :class="ui.muted">{{ isOn(flag) ? 'activé' : 'désactivé' }}</span>
            </div>
            <p v-if="flag.description" :class="ui.muted">{{ flag.description }}</p>
            <p :class="[ui.muted, { [$style.unbound]: !flag.known }]">{{ flag.effect }}</p>
          </div>
          <div :class="$style.permissions">
            <span v-for="plan in SAAS_PLANS" :key="plan.code" :class="[ui.badge, $style.pill, {
              [$style.off]: !featureFlagEnabled(flag, flag.key, plan.code),
            }]">
              {{ plan.code === 'classe_pro' ? 'Classe' : plan.name }}
              <span :class="$style.srOnly"> · {{ featureFlagEnabled(flag, flag.key, plan.code) ? 'inclus' : 'exclu' }}</span>
            </span>
            <button v-if="!readOnly" type="button" :class="$style.toggle" :aria-pressed="isOn(flag)"
              :title="isOn(flag) ? 'Désactiver pour tous les plans' : 'Activer pour tous les plans'" @click="emit('toggle', flag)">
              <AdminSwitchIcon :active="isOn(flag)" />
              <span :class="$style.srOnly">{{ isOn(flag) ? 'Désactiver' : 'Activer' }}</span>
            </button>
          </div>
          <div v-if="!readOnly" :class="$style.edit">
            <button type="button" :class="ui.link" @click="openForm(flag)">Modifier</button>
            <button type="button" :class="$style.danger" @click="emit('remove', flag)">Supprimer</button>
          </div>
        </li>
      </ul>
      <p v-else :class="ui.muted">Aucun feature flag pour le moment.</p>
    </div>
    <template v-if="!readOnly">
      <button v-if="!form" type="button" :class="[ui.primary, $style.create]" @click="openForm()">+ Nouveau flag</button>
      <form v-else :class="ui.panel" @submit.prevent="submit">
        <h3 :class="ui.title">{{ editing ? 'Modifier le flag' : 'Nouveau flag' }}</h3>
        <div :class="$style.fields">
          <label :class="ui.field">Clé
            <input ref="keyInput" v-model="form.key" :readonly="editing" placeholder="cle_du_flag" required
              pattern="[a-z][a-z0-9_]{1,95}" title="2 à 96 caractères, minuscules, chiffres et underscores" />
          </label>
          <label :class="ui.field">Description<input ref="descriptionInput" v-model="form.description" placeholder="À quoi sert ce flag ?" /></label>
        </div>
        <p v-if="duplicate" role="alert" :class="ui.error">Cette clé existe déjà. Utilisez « Modifier » sur le flag concerné.</p>
        <fieldset :class="$style.choices">
          <legend :class="ui.muted">Plans activés</legend>
          <label v-for="plan in SAAS_PLANS" :key="plan.code">
            <input v-model="plans" type="checkbox" :value="plan.code" :disabled="form.enabledGlobally" /> {{ plan.name }}
          </label>
          <label><input v-model="form.enabledGlobally" type="checkbox" /> Activé globalement</label>
        </fieldset>
        <p :class="ui.muted">La désactivation retire le flag de tous les plans. La suppression rétablit le comportement par défaut.</p>
        <div :class="ui.actions">
          <button :class="ui.primary" :disabled="duplicate">Enregistrer le flag</button>
          <button type="button" :class="ui.secondary" @click="form = null">Annuler</button>
        </div>
      </form>
    </template>
  </section>
</template>

<style module>
.mobileTitle { display:none; }
ul.flags { list-style:none; }
ul.flags li { padding-block:30px; }
ul.flags li:first-child { padding-top:14px; }
ul.flags li:last-child { padding-bottom:14px; }
.identity { min-width:0; flex:1 1 270px; display:grid; gap:2px; }
.heading, .permissions, .edit, .choices { display:flex; flex-wrap:wrap; align-items:center; gap:16px; }
.heading { gap:8px; }
.heading strong { font-weight:600; }
.identity .unbound { color:light-dark(#92400e,#fbbf24); }
.permissions .off { color:var(--saas-muted); background:light-dark(#f1f5f9,#16203a); }
.toggle { display:grid; place-items:center; min-height:44px; }
.srOnly { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
.edit { font-size:13px; gap:12px; }
.edit button { min-height:36px; }
.danger { color:var(--saas-error); font-weight:600; }
.danger:hover { text-decoration:underline; }
.fields { display:grid; gap:16px; grid-template-columns:minmax(0,1fr) minmax(0,2fr); }
.choices { border:0; min-width:0; padding:0; }
.choices label { display:flex; align-items:center; gap:8px; min-height:36px; }
.choices input { width:18px; height:18px; }
.create { justify-self:start; }
@media (max-width:800px) {
  .mobileTitle { display:block; }
  ul.flags li { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; padding-block:12px; }
  ul.flags li:first-child { padding-top:0; }
  ul.flags li:last-child { padding-bottom:0; }
  .identity { gap:6px; }
  .permissions { gap:8px; padding-top:12px; border-top:1px solid var(--dash-divider); }
  .permissions .pill { font-size:12px; line-height:17px; padding:6px 10px; }
  .permissions .pill:not(.off) { background:light-dark(#fef3c7,#451a03); color:light-dark(#92400e,#fbbf24); }
  .permissions .off { background:light-dark(#f1f5f9,#1b2740); }
  .toggle { margin-inline-start:auto; }
  .edit { gap:20px; }
  .fields { grid-template-columns:minmax(0,1fr); }
  button.create { justify-self:stretch; background:light-dark(#b45309,#d97706); }
}
</style>
