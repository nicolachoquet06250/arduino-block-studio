/** Browser-only chair affordance. Keeping the DOM state in sync independently
 * from the heavyweight WebGL scene repaint makes the seated state immediately
 * observable even when Chromium's software renderer is busy. */
export interface BrowserChairSession {
  readonly isSeated: boolean
  sit(): void
  stand(): void
}

export function bindBrowserChairToggle(
  button: HTMLButtonElement,
  session: BrowserChairSession,
  refreshScene: () => void,
): { sync(visible: boolean): void; dispose(): void } {
  let visible = false
  const sync = (show: boolean): void => {
    visible = show
    button.hidden = !show
    button.textContent = session.isSeated ? 'Se lever de la chaise' : 'S’asseoir sur la chaise'
    button.setAttribute('aria-pressed', String(session.isSeated))
  }
  const onClick = (): void => {
    if (!visible) return
    if (session.isSeated) session.stand()
    else session.sit()
    // Update the accessible control before repainting the entire IWSDK scene.
    sync(visible)
    refreshScene()
  }
  button.addEventListener('click', onClick)
  return { sync, dispose: () => button.removeEventListener('click', onClick) }
}
