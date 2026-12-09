import { useEffect, useState } from 'react';
import { entryNow, loadEntry } from './entry';
import { getOwnKey, OWN_KEY_EVENT } from './ownKey';

/**
 * Free AI builds a day per visitor on the owner's Gemini key. One AI action
 * counts once however many calls it makes: writing a manual's steps
 * (import or editor), Describe it, and each Change something.
 *
 * This runs in the browser, so it's a courtesy limit. The hard caps are
 * Entry's (20 entry.fetch calls a minute per visitor, 5,000 a day per secret)
 * and the quota the owner sets on the key in Google Cloud.
 *
 * Counted in localStorage; for a visitor signed in with Entry, also in the
 * "ai_usage" collection, so it's one allowance across their devices.
 * A visitor's own key skips it.
 */
export const AI_DAILY_ALLOWANCE = 3;

export const OUT_OF_ALLOWANCE =
  "You've used today's free AI builds. Come back tomorrow, or add your own Gemini key.";

const STORE = 'cubelight-ai-usage';
const EVENT = 'cubelight-ai-usage';

/**
 * The app's owner, signed in with Entry inside the app (entry.user.current().isOwner),
 * runs on the app's key with no daily limit. Set by the Entry sync at start-up and
 * after sign-in or sign-out. Entry's own limits (20 calls a minute, 5,000 a day for
 * the key) still apply.
 */
let ownerMode = false;
export function setOwnerMode(isOwner: boolean) {
  if (ownerMode === isOwner) return;
  ownerMode = isOwner;
  window.dispatchEvent(new Event(EVENT));
}
export function isOwnerMode() {
  return ownerMode;
}

interface Usage {
  day: string;
  count: number;
}

export class AllowanceError extends Error {
  constructor() {
    super(OUT_OF_ALLOWANCE);
  }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function readLocal(): Usage {
  try {
    const u = JSON.parse(localStorage.getItem(STORE) ?? '') as Usage;
    if (u.day === today() && Number.isFinite(u.count)) return u;
  } catch {
    /* none yet */
  }
  return { day: today(), count: 0 };
}

function writeLocal(u: Usage) {
  try {
    localStorage.setItem(STORE, JSON.stringify(u));
  } catch {
    /* storage refused */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** The signed-in visitor's usage record for today, if on Entry. */
async function readRemote(): Promise<{ id?: string; usage: Usage } | null> {
  const sdk = await loadEntry();
  if (!sdk) return null;
  try {
    const me = await sdk.user.current();
    if (!me.signedIn) return null;
    const { records } = await sdk.data.collection<Usage>('ai_usage').list({ limit: 20, order: 'desc' });
    const mine = records.find((r) => r.author === me.id);
    if (!mine) return { usage: { day: today(), count: 0 } };
    return { id: mine.id, usage: mine.data.day === today() ? mine.data : { day: today(), count: 0 } };
  } catch {
    return null;
  }
}

export async function usedToday(): Promise<number> {
  const local = readLocal().count;
  const remote = await readRemote();
  return Math.max(local, remote?.usage.count ?? 0);
}

/**
 * Runs one AI action against the allowance: refuses when it's used up,
 * counts it when the action succeeds. A visitor's own key skips both.
 */
export async function withAllowance<T>(action: () => Promise<T>): Promise<T> {
  if (getOwnKey() || ownerMode) return action();
  const used = await usedToday();
  if (used >= AI_DAILY_ALLOWANCE) throw new AllowanceError();
  const result = await action();
  const next = { day: today(), count: used + 1 };
  writeLocal(next);
  const sdk = entryNow();
  if (sdk) {
    readRemote()
      .then((r) => {
        if (!r) return;
        const col = sdk.data.collection<Usage>('ai_usage');
        return r.id ? col.set(r.id, next) : col.add(next);
      })
      .catch(() => undefined);
  }
  return result;
}

/** For the UI: how many free AI builds are left today, and whether an own key is set. */
export function useAllowance() {
  const [state, setState] = useState(() => ({
    left: Math.max(0, AI_DAILY_ALLOWANCE - readLocal().count),
    ownKey: !!getOwnKey(),
    owner: ownerMode,
  }));
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      setState({ left: Math.max(0, AI_DAILY_ALLOWANCE - readLocal().count), ownKey: !!getOwnKey(), owner: ownerMode });
      if (ownerMode) return;
      void usedToday().then((u) => alive && setState({ left: Math.max(0, AI_DAILY_ALLOWANCE - u), ownKey: !!getOwnKey(), owner: ownerMode }));
    };
    refresh();
    window.addEventListener(EVENT, refresh);
    window.addEventListener(OWN_KEY_EVENT, refresh);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener(OWN_KEY_EVENT, refresh);
    };
  }, []);
  return { ...state, total: AI_DAILY_ALLOWANCE };
}
