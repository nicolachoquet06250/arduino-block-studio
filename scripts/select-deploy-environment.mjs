#!/usr/bin/env node
// Sélection de l'environnement de déploiement (demande Nicolas 2026-12-18,
// ADR-0034) : un commit portant le tag « staging » part en staging, un
// commit sans tag part en production, tout autre tag ne déploie rien.
//
// Mécanique GitHub Actions : un push de branche ne transporte pas les tags
// du commit dans le contexte du workflow. Le workflow déclenche donc à la
// fois sur le push de la branche feat/saas-nuxt4 et sur le push du tag
// staging, et le job « route » récupère les tags (git fetch) pour lister
// ceux qui pointent sur le commit poussé (git tag --points-at <sha>) :
// - événement tag staging : déploiement staging (si le commit appartient
//   bien à la branche feat/saas-nuxt4, sinon aucun déploiement) ;
// - événement branche avec tag staging sur le commit : aucun déploiement
//   dans ce run, l'événement tag déclenche le run staging (pas de double
//   déploiement, pas de production accidentelle) ;
// - événement branche avec un autre tag sur le commit : aucun déploiement ;
// - événement branche sans tag : production, comme avant ;
// - pull request ou autre référence : aucun déploiement.
// Limite honnête : si la branche est poussée seule puis le tag quelques
// secondes plus tard, le run branche peut démarrer avant l'arrivée du tag
// et partir en production. Pousser branche et tag dans le même push
// (git push --atomic origin feat/saas-nuxt4 staging) supprime cette course.
//
// Usage pipeline : node scripts/select-deploy-environment.mjs
// Lit GITHUB_EVENT_NAME, GITHUB_REF, GITHUB_SHA ; écrit environment et
// reason dans GITHUB_OUTPUT (et un résumé dans GITHUB_STEP_SUMMARY).

import { appendFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const SAAS_BRANCH_REF = 'refs/heads/feat/saas-nuxt4'
export const STAGING_TAG_REF = 'refs/tags/staging'
export const STAGING_TAG = 'staging'

export function selectDeployEnvironment({ eventName, ref, tagsAtSha = [], isOnSaasBranch = true } = {}) {
  const tags = [...new Set(tagsAtSha.map(tag => String(tag).trim()).filter(Boolean))]
  if (eventName !== 'push') {
    return { environment: 'none', reason: `événement ${eventName || 'inconnu'} : aucun déploiement` }
  }
  if (ref === STAGING_TAG_REF) {
    if (!isOnSaasBranch) {
      return { environment: 'none', reason: 'tag staging sur un commit hors branche feat/saas-nuxt4 : aucun déploiement' }
    }
    return { environment: 'staging', reason: 'tag staging sur le commit : déploiement staging' }
  }
  if (typeof ref === 'string' && ref.startsWith('refs/tags/')) {
    return { environment: 'none', reason: `tag ${ref.slice('refs/tags/'.length)} différent de staging : aucun déploiement` }
  }
  if (ref !== SAAS_BRANCH_REF) {
    return { environment: 'none', reason: `référence ${ref || 'inconnue'} hors branche feat/saas-nuxt4 : aucun déploiement` }
  }
  if (tags.includes(STAGING_TAG)) {
    return { environment: 'none', reason: 'tag staging sur le commit : déploiement staging par le run déclenché par le push du tag, pas de production' }
  }
  if (tags.length > 0) {
    return { environment: 'none', reason: `tag(s) ${tags.join(', ')} différent(s) de staging sur le commit : aucun déploiement` }
  }
  return { environment: 'production', reason: 'commit sans tag : déploiement production' }
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function main() {
  const eventName = process.env.GITHUB_EVENT_NAME || ''
  const ref = process.env.GITHUB_REF || ''
  const sha = process.env.GITHUB_SHA || 'HEAD'
  let tagsAtSha = []
  let isOnSaasBranch = true
  try {
    const listed = git(['tag', '--points-at', sha])
    tagsAtSha = listed ? listed.split('\n') : []
  } catch {
    console.log('::warning::[select-deploy-environment] git tag --points-at a échoué, tags considérés absents.')
  }
  if (ref === STAGING_TAG_REF) {
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', sha, 'origin/feat/saas-nuxt4'])
      isOnSaasBranch = true
    } catch {
      isOnSaasBranch = false
    }
  }
  const { environment, reason } = selectDeployEnvironment({ eventName, ref, tagsAtSha, isOnSaasBranch })
  console.log(`[select-deploy-environment] environnement=${environment} — ${reason} (ref=${ref}, tags sur le commit : ${tagsAtSha.join(', ') || 'aucun'})`)
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `environment=${environment}\nreason=${reason}\n`)
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Routage déploiement\n\n- Environnement : **${environment}**\n- Raison : ${reason}\n- Référence : \`${ref}\`\n- Tags sur le commit : ${tagsAtSha.join(', ') || 'aucun'}\n`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
