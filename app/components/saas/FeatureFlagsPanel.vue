<script setup lang="ts">
// Feature flags admin (demande Nicolas 2026-12-18) : activables,
// désactivables et supprimables. Effet réel affiché pour les flags
// branchés, signalement honnête pour les autres. Section plate.
import { ref } from 'vue'
defineProps<{ flags: any[], readOnly?: boolean }>()
const emit = defineEmits<{
  save: [payload: any]
  toggle: [flag: any]
  remove: [flag: any]
}>()
const form = ref({ key: '', description: '', enabledGlobally: false, enabledForPlans: '' })
const isOn = (f: any) => f.enabledGlobally === true || f.enabledGlobally === 1 || f.enabledGlobally === '1'
</script>
<template>
  <div :class="$style.wrap">
    <p :class="$style.muted">Droits : super admin et propriétaire uniquement (refus serveur pour les autres rôles). Désactiver coupe le flag partout (global et plans). Supprimer revient au comportement par défaut de la fonctionnalité. Toute action est journalisée dans l'audit.</p>
    <form v-if="!readOnly" :class="$style.form" @submit.prevent="emit('save', { ...form, enabledForPlans: form.enabledForPlans || null }); form.key = ''; form.description = ''">
      <label>Clé<input v-model="form.key" placeholder="cle_du_flag" required /></label>
      <label>Description<input v-model="form.description" placeholder="À quoi sert ce flag ?" /></label>
      <label>Plans activés (optionnel)<input v-model="form.enabledForPlans" placeholder="classe_pro,maker" /></label>
      <label :class="$style.check"><input v-model="form.enabledGlobally" type="checkbox" /> Activé globalement</label>
      <button :class="$style.primary">Enregistrer le flag</button>
    </form>
    <ul :class="$style.list">
      <li v-for="f in flags" :key="f.id">
        <div :class="$style.main">
          <strong>{{ f.key }}</strong>
          <span :class="$style.badge">{{ isOn(f) ? 'activé' : f.enabledForPlans ? `activé pour ${f.enabledForPlans}` : 'désactivé' }}</span>
          <span>{{ f.description }}</span>
          <span :class="f.known ? $style.effect : $style.noEffect">{{ f.effect }}</span>
        </div>
        <div :class="$style.actions">
          <button v-if="!readOnly" type="button" @click="emit('toggle', f)">{{ isOn(f) || f.enabledForPlans ? 'Désactiver' : 'Activer' }}</button>
          <button v-if="!readOnly" type="button" :class="$style.danger" @click="emit('remove', f)">Supprimer</button>
        </div>
      </li>
    </ul>
    <p v-if="!flags.length">Aucun feature flag pour le moment.</p>
  </div>
</template>
<style module>
.wrap { display: grid; gap: 18px; }
.muted { color: var(--saas-muted, var(--abs-muted)); line-height: 1.65; max-width: 900px; }
.form { display: flex; flex-wrap: wrap; gap: 14px; align-items: end; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label, var(--abs-line)); }
.form input { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 14px; color: var(--saas-fg, #e6f4f1); min-height: 46px; }
.check { display: flex !important; align-items: center; gap: 8px; min-height: 46px; }
.check input { width: 18px; height: 18px; min-height: 0; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border: 0; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.list { display: grid; list-style: none; padding: 0; margin: 0; }
.list li { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 16px 4px; }
.main { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; color: var(--saas-muted, var(--abs-muted)); max-width: 900px; }
.main strong { color: var(--saas-fg, var(--abs-text)); }
.badge { border: 1px solid #1d5a55; color: var(--saas-link, var(--abs-accent-soft)); border-radius: 999px; padding: 3px 10px; font-size: 13px; font-weight: 700; }
.effect { color: var(--saas-link, var(--abs-accent-soft)); }
.noEffect { color: var(--abs-amber-soft); }
.actions { display: flex; gap: 10px; flex-wrap: wrap; }
.actions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 10px 14px; background: transparent; color: var(--saas-label, var(--abs-line)); cursor: pointer; min-height: 44px; }
.actions .danger { color: var(--saas-error, #fca5a5); border-color: var(--saas-error, #7f1d1d); }
</style>
