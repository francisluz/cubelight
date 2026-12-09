/**
 * Hold Cmd (Mac) or Ctrl to see every shortcut: controls that have one carry
 * data-key="…", and while the class is on the page each shows a small key badge.
 * A short delay keeps it from flashing during Cmd+C and other combos.
 */
export function installShortcutReveal() {
  const root = document.documentElement;
  let timer = 0;
  const hide = () => {
    window.clearTimeout(timer);
    root.classList.remove('cl-show-keys');
  };
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'Meta' || e.key === 'Control') && !e.repeat) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.classList.add('cl-show-keys'), 220);
    } else if (e.key !== 'Meta' && e.key !== 'Control') {
      hide();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Meta' || e.key === 'Control') hide();
  });
  window.addEventListener('blur', hide);
  window.addEventListener('pointerdown', hide);
  document.addEventListener('visibilitychange', hide);
}
