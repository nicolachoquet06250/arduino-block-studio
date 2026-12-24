<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed, nextTick, ref } from 'vue'
import {
  ASSIGNABLE_ADMIN_ROLES, ROLE_LABELS, canAdmin, isAssignableAdminRole,
  type AdminRole, type AssignableAdminRole, type Capability,
} from '#shared/saas/permissions'
import { sameId } from '#shared/saas/plans'
import { voiceInitials } from '#shared/saas/voiceChannel'
import ui from '~/assets/css/dashboard.module.css'

interface Administrator {
  id: number
  userId: number
  email: string
  displayName: string
  role: AdminRole
  isOwner: boolean
  designatedAt?: string
  cognitoGroup?: string | null
}
const props = defineProps<{
  admins: Administrator[]
  users: { id: number, email: string, adminRole?: string | null }[]
  owner: boolean
  readOnly: boolean
}>()
const emit = defineEmits<{
  designate: [data: { userId: number, role: AssignableAdminRole }]
  revoke: [data: { userId: number, email: string }]
}>()
const canDesignate = computed(() => props.owner && !props.readOnly)
const proprietor = computed(() => props.admins.find(a => a.isOwner))
const candidates = computed(() => props.users.filter(user =>
  user.adminRole !== 'proprietaire' && !sameId(user.id, proprietor.value?.userId)))
const accountId = ref(0)
const role = ref<AssignableAdminRole>('support')
const roleField = ref<HTMLSelectElement>()
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' })
const columns = ['super_admin', 'support', 'finance'] as const
const permissions: [Capability, string][] = [
  ['users', 'Voir les clients et leurs fiches'],
  ['suspend', 'Gérer le support et la modération'],
  ['plans', 'Gérer les limites des plans et les codes promo'],
  ['subscriptions', 'Consulter les paiements et les factures'],
  ['flags', 'Gérer les feature flags'],
  ['audit', 'Consulter le journal d’audit'],
]
async function changeRole(admin: Administrator) {
  if (admin.isOwner || !isAssignableAdminRole(admin.role)) return
  accountId.value = Number(admin.userId)
  role.value = admin.role
  await nextTick()
  roleField.value?.focus()
}
function submit() {
  if (canDesignate.value && candidates.value.some(u => sameId(u.id, accountId.value)))
    emit('designate', { userId: accountId.value, role: role.value })
}
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Super admins &amp; rôles</AdminViewTitle>
      <p :class="ui.subtitle">Consultez les personnes qui ont accès à l’administration et les droits de chacun.</p>
    </div>
    <p :class="$style.rule">
      Seul le propriétaire<template v-if="proprietor?.displayName"> ({{ proprietor.displayName }})</template> peut désigner ou révoquer un super admin.
      Son accès est non révocable. Un administrateur ne peut pas étendre ses propres droits.
    </p>
    <section :class="ui.panel">
      <div>
        <h3 :class="ui.title">Personnes ayant accès à l’administration</h3>
        <p :class="ui.muted">{{ admins.length }} accès actif{{ admins.length > 1 ? 's' : '' }} · rôle et groupe Cognito de chacun</p>
      </div>
      <ul :class="$style.people">
        <li v-for="admin in admins" :key="admin.id">
          <span :class="[$style.avatar, admin.isOwner && $style.owner]" aria-hidden="true">{{ voiceInitials(admin.displayName || admin.email) }}</span>
          <div :class="$style.identity">
            <div :class="$style.name">
              <strong>{{ admin.displayName || admin.email }}</strong>
              <span :class="[ui.badge, admin.isOwner && $style.ownerBadge]">{{ ROLE_LABELS[admin.role] }}</span>
            </div>
            <p :class="ui.muted">
              {{ admin.email }}
              <template v-if="admin.isOwner"> · accès total, non révocable</template>
              <template v-else>
                <template v-if="admin.designatedAt"> · rôle attribué le {{ date.format(new Date(admin.designatedAt)) }}</template>
                <template v-if="admin.cognitoGroup"> · groupe Cognito « {{ admin.cognitoGroup }} »</template>
              </template>
            </p>
          </div>
          <span :class="ui.success">Actif</span>
          <div v-if="canDesignate && !admin.isOwner" :class="$style.actions">
            <button v-if="candidates.some(u => sameId(u.id, admin.userId))" type="button" :class="ui.secondary"
              @click="changeRole(admin)">Changer le rôle</button>
            <button type="button" :class="ui.secondary"
              @click="emit('revoke', { userId: admin.userId, email: admin.email })">Révoquer</button>
          </div>
        </li>
      </ul>
    </section>
    <div :class="[ui.stack, canDesignate && $style.columns]">
      <form v-if="canDesignate" :class="[ui.panel, $style.designate]" @submit.prevent="submit">
        <div>
          <h3 :class="ui.title">Désigner un administrateur</h3>
          <p :class="ui.muted">Choisissez un compte existant. La double authentification est obligatoire pour accéder à l’administration.</p>
        </div>
        <label :class="ui.field">Email de la personne à désigner
          <select v-model.number="accountId" required>
            <option :value="0" disabled>Choisir un utilisateur</option>
            <option v-for="user in candidates" :key="user.id" :value="user.id">{{ user.email }}</option>
          </select>
        </label>
        <label :class="ui.field">Rôle accordé
          <select ref="roleField" v-model="role">
            <option v-for="key in ASSIGNABLE_ADMIN_ROLES" :key="key" :value="key">{{ ROLE_LABELS[key] }}</option>
          </select>
        </label>
        <p :class="ui.muted">La synchronisation est automatique. Pour un compte existant, attribuer un rôle ajoute la personne au groupe Cognito du même nom. Le nouveau rôle prend effet à sa prochaine connexion.</p>
        <button type="submit" :class="ui.primary" :disabled="!accountId">Désigner</button>
      </form>
      <section :class="ui.panel">
        <div>
          <h3 :class="ui.title">Matrice de permissions par rôle</h3>
          <p :class="ui.muted">Le propriétaire a tous les droits. Le rôle Super admin Readonly donne accès à tout le dashboard en lecture seule.</p>
        </div>
        <table :class="$style.matrix" aria-label="Permissions par rôle">
          <thead>
            <tr>
              <th scope="col">Permission</th>
              <th v-for="key in columns" :key="key" scope="col">{{ ROLE_LABELS[key] }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="[capability, label] in permissions" :key="capability">
              <th scope="row">{{ label }}</th>
              <td v-for="key in columns" :key="key">
                <span :class="$style.column">{{ ROLE_LABELS[key] }} </span>
                <span role="img" :aria-label="canAdmin(key, capability) ? 'Autorisé' : 'Refusé'">{{ canAdmin(key, capability) ? '✓' : '—' }}</span>
              </td>
            </tr>
            <tr>
              <th scope="row">Désigner ou révoquer un administrateur, modifier les prix et les jours d’essai</th>
              <td colspan="3" :class="$style.exclusive">Propriétaire seul</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </section>
</template>

<style module>
.rule { padding: 20px; border: 1.5px solid #f59e0b; border-radius: 12px; color: var(--admin-label); background: light-dark(#fffbeb, #2a2008); }
.people { list-style: none; }
.people li { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding-block: 30px; }
.people li:first-child { padding-top: 14px; }
.people li:last-child { padding-bottom: 14px; }
.people li + li { border-top: 1px solid var(--dash-divider); }
.avatar { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; font-size: 15px; font-weight: 700; color: white; background: light-dark(#0f172a, #0b1220); }
.owner { background: #d97706; }
.identity { min-width: 0; flex: 1 1 220px; display: grid; gap: 3px; }
.name, .actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.name strong { font-size: 15px; font-weight: 700; }
.name .ownerBadge { background: var(--admin-soft); color: light-dark(#92400e, #fcd34d); }
.actions { gap: 14px; }
.actions button { min-height: 34px; padding: 8px 14px; font-size: 12px; line-height: 17px; }
div.columns { grid-template-columns: minmax(0, 40%) minmax(0, 1fr); align-items: start; }
.designate { margin-top: 56px; }
.designate select { max-width: 100%; }
.designate button { justify-self: start; }
.matrix { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 13px; }
.matrix th { font-weight: inherit; }
.matrix tr + tr, .matrix tbody { border-top: 1px solid var(--dash-divider); }
.matrix th:first-child { width: 38%; text-align: left; }
.matrix thead { font-size: 11px; color: var(--saas-muted); font-weight: 700; }
.matrix thead th { padding: 0 4px 6px; }
.matrix tbody th, .matrix td { padding: 12px 4px; }
.matrix td { text-align: center; }
.column { display: none; }
.exclusive { color: light-dark(#b45309, #fbbf24); font-weight: 600; }
@media (max-width: 1120px) {
  div.columns { grid-template-columns: minmax(0, 1fr); }
  .designate { margin-top: 0; }
}
@media (max-width: 800px) {
  .rule { padding: 12px 14px; border: 0; border-radius: 14px; font-size: 13px; font-weight: 500; background: var(--admin-badge); }
  .people li { display: grid; grid-template-columns: 38px minmax(0, 1fr); align-items: start; gap: 6px 10px; padding-block: 12px; }
  .people li:first-child { padding-top: 0; }
  .people li:last-child { padding-bottom: 0; }
  .people .avatar { width: 38px; height: 38px; font-size: 12px; background: var(--admin-badge); color: var(--admin-label); }
  .identity { display: contents; }
  .identity p, .people li > span:last-of-type, .actions { grid-column: 1 / -1; }
  .name { display: block; }
  .name strong, .name span { font-size: 14px; font-weight: 600; }
  .name span, .name .ownerBadge { display: inline; padding: 0; background: none; color: inherit; }
  .name span::before { content: ' · '; }
  .actions { gap: 8px; }
  .actions button { padding: 6px 10px; border-radius: 999px; border: 0; min-height: 29px; font-weight: 500; color: var(--saas-muted); background: light-dark(#f1f5f9, #1b2740); }
  .designate button { justify-self: stretch; background: light-dark(#b45309, #d97706); }
  .matrix, .matrix tbody { display: block; border: 0; }
  .matrix thead { display: none; }
  .matrix tbody tr { display: flex; flex-wrap: wrap; padding-block: 12px; gap: 6px; }
  .matrix tbody th { flex: 0 0 100%; font-size: 14px; font-weight: 600; }
  .matrix tbody th, .matrix td { padding: 0; text-align: left; }
  .column { display: inline; margin-right: 3px; }
  .matrix td { color: var(--saas-muted); }
}
</style>
