/**
 * IWSDK and WebXR tooling may insert their own central "Enter VR" button
 * (often #VRButton) outside the application's action card.
 *
 * Our #vr-help #enter-vr button already calls World.launchXR()/exitXR(), so
 * this extra entry point is redundant. Keep the app card fully functional.
 */
const externalVrEntrySelector = 'button, input[type="button"], [role="button"], a'

function isExternalVrEntry(element: Element): boolean {
  // Never touch the application's own XR/2D controls or loading overlay.
  if (element.closest('#vr-help, #app-loading')) return false
  if (element.id === 'VRButton') return true

  const label = element instanceof HTMLInputElement
    ? element.value
    : element.textContent ?? ''

  // Match the standalone label, not longer toolbars or unrelated controls.
  return /^enter vr$/i.test(label.replace(/\s+/g, ' ').trim())
}

/**
 * Hide both already-mounted and subsequently injected WebXR entry buttons.
 * Only child-list and text changes are observed; hiding a button doesn't
 * trigger the observer again, and no global click handlers are intercepted.
 */
export function hideExternalVrEntryButtons(root: HTMLElement = document.body): () => void {
  const hide = () => {
    for (const element of root.querySelectorAll<HTMLElement>(externalVrEntrySelector)) {
      if (!isExternalVrEntry(element)) continue
      element.classList.add('vr-external-entry--hidden')
      element.hidden = true
      element.setAttribute('aria-hidden', 'true')
      element.setAttribute('tabindex', '-1')
    }
  }

  hide()
  const observer = new MutationObserver(hide)
  observer.observe(root, { childList: true, subtree: true, characterData: true })
  return () => observer.disconnect()
}
