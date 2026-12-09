/**
 * Runs `fn` over `items` with at most `limit` running at once, and never
 * throws: each result says whether it worked. Two at a time keeps a visitor
 * well under Entry's 20 entry.fetch calls a minute and spares Vertex's shared
 * capacity, which answers bursts with 429s.
 */
export async function settleLimited<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<({ ok: true; value: R } | { ok: false; error: unknown })[]> {
  const out = new Array<{ ok: true; value: R } | { ok: false; error: unknown }>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        out[i] = { ok: true, value: await fn(items[i], i) };
      } catch (error) {
        out[i] = { ok: false, error };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export const AI_CONCURRENCY = 2;
