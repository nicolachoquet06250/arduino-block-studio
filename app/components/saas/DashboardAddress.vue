<script setup lang="ts">
import ui from '~/assets/css/dashboard.module.css'
import type { ADDRESS_FIELDS } from '#shared/saas/profile'

const profile = defineModel<Record<typeof ADDRESS_FIELDS[number], string>>({ required: true })
</script>

<template>
  <label :class="ui.field">Adresse de facturation<input v-model="profile.billingAddress" autocomplete="billing address-line1" placeholder="Numéro et rue" /></label>
  <label :class="ui.field">Complément d’adresse<input v-model="profile.billingAddressLine2" maxlength="190" autocomplete="billing address-line2" placeholder="Facultatif" /></label>
  <label :class="ui.field">Code postal<input v-model="profile.billingPostalCode" maxlength="20" autocomplete="billing postal-code" /></label>
  <label :class="ui.field">Ville<input v-model="profile.billingCity" maxlength="100" autocomplete="billing address-level2" /></label>
  <label :class="ui.field">Région ou État<input v-model="profile.billingState" maxlength="100" autocomplete="billing address-level1" placeholder="Facultatif" /></label>
  <label :class="ui.field">Pays<input value="France" readonly /></label>
</template>
