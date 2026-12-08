/**
 * A visitor's own Gemini key ("bring your own key"). It's kept only in this
 * browser's localStorage on the app's origin: never in Entry data
 * collections, never sent anywhere but generativelanguage.googleapis.com,
 * never logged. With one set, AI calls go straight from the browser to
 * Google and the daily allowance doesn't apply.
 */
const STORE = 'cubelight-gemini-key';
export const OWN_KEY_EVENT = 'cubelight-own-key';
export const GET_KEY_URL = 'https://aistudio.google.com/apikey';

export function getOwnKey(): string | null {
  try {
    const v = localStorage.getItem(STORE);
    return v && v.trim() ? v.trim() : null;
  } catch {
    return null;
  }
}

export function setOwnKey(value: string) {
  try {
    localStorage.setItem(STORE, value.trim());
  } catch {
    /* storage refused */
  }
  window.dispatchEvent(new Event(OWN_KEY_EVENT));
}

export function removeOwnKey() {
  try {
    localStorage.removeItem(STORE);
  } catch {
    /* storage refused */
  }
  window.dispatchEvent(new Event(OWN_KEY_EVENT));
}

/** "AIza…x7Qk": enough to recognise it, not enough to use it. */
export function maskKey(value: string) {
  return value.length <= 8 ? '••••' : `${value.slice(0, 4)}…${value.slice(-4)}`;
}

/** Opens the "Use your own Gemini key" dialog from anywhere (App listens). */
export const OPEN_KEY_DIALOG_EVENT = 'cubelight-open-key-dialog';
export function openKeyDialog() {
  window.dispatchEvent(new Event(OPEN_KEY_DIALOG_EVENT));
}
