<script setup lang="ts">
// Feature flags admin (demande Nicolas 2026-12-18) : activables,
// désactivables et supprimables. Effet réel affiché pour les flags
// branchés, signalement honnête pour les autres. Section plate.
import { ref } from 'vue'
import { featureFlagEnabled, KNOWN_FEATURE_FLAGS } from '#shared/saas/promoCode'
defineProps<{ flags: any[], plans?: { code: string, name: string }[], readOnly?: boolean }>()
const emit = defineEmits<{
  save: [payload: any]
  toggle: [flag: any]
  remove: [flag: any]
}>()
const editing = ref(false)
const form = ref({ key: '', description: '', enabledGlobally: false, enabledForPlans: '' })
const isOn = (f: any) => f.enabledGlobally === true || f.enabledGlobally === 1 || f.enabledGlobally === '1'
</script>
<template>
  <div :class="$style.wrap">
    <h3 :class="$style.title">Fonctionnalités par plan</h3>
    <ul v-if="flags.length" :class="$style.list">
      <li v-for="f in flags" :key="f.id">
        <div :class="$style.main">
          <strong>{{ KNOWN_FEATURE_FLAGS[f.key]?.label ?? f.key }}</strong>
          <span v-if="KNOWN_FEATURE_FLAGS[f.key]">{{ f.key }}</span>
          <span :class="$style.badge">{{ isOn(f) ? 'activé' : f.enabledForPlans ? `activé pour ${f.enabledForPlans}` : 'désactivé' }}</span>
          <span>{{ f.description }}</span>
          <span :class="f.known ? $style.effect : $style.noEffect">{{ f.effect }}</span>
        </div>
        <div :class="$style.plans">
          <span v-for="plan in plans" :key="plan.code" :class="$style.badge" :data-enabled="featureFlagEnabled(f, f.key, plan.code)">
            {{ plan.name }}
          </span>
        </div>
        <div :class="$style.actions">
          <button v-if="!readOnly" type="button" :class="$style.toggle" :aria-pressed="isOn(f) || !!f.enabledForPlans" @click="emit('toggle', f)">{{ isOn(f) || f.enabledForPlans ? 'Désactiver' : 'Activer' }}</button>
          <button v-if="!readOnly" type="button" :class="$style.danger" @click="emit('remove', f)">Supprimer</button>
        </div>
      </li>
    </ul>
    <p v-else :class="$style.muted">Aucun feature flag pour le moment.</p>
    <button v-if="!readOnly" type="button" :class="$style.primary" aria-controls="flag-form" :aria-expanded="editing" @click="editing = !editing">
      {{ editing ? 'Fermer le formulaire' : '+ Créer ou modifier un flag' }}
    </button>
    <form v-if="!readOnly && editing" id="flag-form" :class="$style.form" @submit.prevent="emit('save', { ...form, enabledForPlans: form.enabledForPlans || null }); form.key = ''; form.description = ''">
      <label>Clé<input v-model="form.key" placeholder="cle_du_flag" required /></label>
      <label>Description<input v-model="form.description" placeholder="À quoi sert ce flag ?" /></label>
      <label>Plans activés (optionnel)<input v-model="form.enabledForPlans" placeholder="classe_pro,maker" /></label>
      <label :class="$style.check"><input v-model="form.enabledGlobally" type="checkbox" /> Activé globalement</label>
      <button :class="$style.primary">Enregistrer le flag</button>
    </form>
    <p v-if="editing || readOnly" :class="$style.muted">Droits : super admin et propriétaire uniquement (refus serveur pour les autres rôles). Désactiver coupe le flag partout (global et plans). Supprimer revient au comportement par défaut de la fonctionnalité. Toute action est journalisée dans l'audit.</p>
  </div>
</template>
<style module src="./adminControls.css"></style>
