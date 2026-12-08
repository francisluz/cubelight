/**
 * The Entry SDK, loaded from the app's own origin when Cubelight runs as an
 * Entry App (published or in a draft preview). On localhost and any other
 * host there's no SDK, and Cubelight keeps everything on the device and calls
 * the AI through the local dev proxy instead.
 */

export interface EntryVisitor {
  id: string;
  signedIn: boolean;
  name?: string;
  isOwner: boolean;
}

export interface EntryRecord<T = Record<string, unknown>> {
  id: string;
  collection: string;
  data: T;
  author: string;
  createdAt: number;
  updatedAt: number;
  revision: number;
}

export interface EntryCollection<T = Record<string, unknown>> {
  add(data: T): Promise<EntryRecord<T>>;
  list(options?: {
    limit?: number;
    cursor?: string;
    order?: 'asc' | 'desc';
    where?: string | Record<string, string | number | boolean>;
  }): Promise<{ records: EntryRecord<T>[]; cursor?: string }>;
  get(id: string): Promise<EntryRecord<T>>;
  update(id: string, data: Partial<T>, options?: { revision?: number }): Promise<EntryRecord<T>>;
  set(id: string, data: T, options?: { revision?: number }): Promise<EntryRecord<T>>;
  remove(id: string): Promise<void>;
}

export interface EntrySdk {
  version: string;
  data: { collection<T = Record<string, unknown>>(name: string): EntryCollection<T> };
  user: {
    current(): Promise<EntryVisitor>;
    signIn(options?: { returnTo?: string }): Promise<void>;
    signOut(): Promise<EntryVisitor | null>;
  };
  fetch(url: string, init: { secret: string; method?: string; headers?: Record<string, string>; body?: string }): Promise<Response>;
}

/** An Entry error, as the SDK rejects with. */
export interface EntryErrorLike {
  name?: string;
  code?: string;
  message?: string;
  retryAfter?: number;
  status?: number;
}

let sdk: EntrySdk | null = null;
let loading: Promise<EntrySdk | null> | null = null;

/** Loads the SDK once. Resolves null when the page isn't served by Entry. */
export function loadEntry(): Promise<EntrySdk | null> {
  if (loading) return loading;
  // The dev server has no Entry SDK; don't ask for it (it would only 404).
  if (import.meta.env.DEV) return (loading = Promise.resolve(null));
  const url = '/_entry/sdk/v1.js';
  loading = import(/* @vite-ignore */ url)
    .then((mod: { entry?: EntrySdk; default?: EntrySdk }) => {
      sdk = mod.entry ?? mod.default ?? (window as unknown as { entry?: EntrySdk }).entry ?? null;
      return sdk;
    })
    .catch(() => null);
  return loading;
}

/** The SDK if it has already loaded (for click handlers that can't await). */
export function entryNow(): EntrySdk | null {
  return sdk;
}
