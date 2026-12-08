import { VANILLA_BLOCKS } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';

/**
 * Draws a build as a small isometric picture on a 2D canvas, for library
 * cards and the Continue building panel, so the library never opens a
 * WebGL context per card. Seen from the front-left, like the 3D stage's
 * step cameras. Hidden voxels are skipped and the rest painted back to front.
 */

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

function shade(hex: string, factor: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

export interface IsoOptions {
  width: number;
  height: number;
  /** Steps after this one are left out (so a card can show progress). */
  upToStepId?: number;
  /** Voxels of this step get an amber tint, like the stage's current step. */
  litStepId?: number;
  padding?: number;
}

const cache = new Map<string, string>();

export function renderIsoPreview(cacheKey: string, voxels: Voxel[], opts: IsoOptions): string {
  const key = `${cacheKey}|${opts.width}x${opts.height}|${opts.upToStepId ?? ''}|${opts.litStepId ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined' || voxels.length === 0) return '';

  const list = opts.upToStepId === undefined ? voxels : voxels.filter((v) => v.stepId <= opts.upToStepId!);
  const filled = new Set<string>();
  for (const v of list) filled.add(`${v.x},${v.y},${v.z}`);

  // Viewer sits at -x, +y, -z: closer voxels have smaller x and z.
  const visible: Voxel[] = [];
  for (const v of list) {
    const hidden =
      filled.has(`${v.x - 1},${v.y},${v.z}`) &&
      filled.has(`${v.x},${v.y + 1},${v.z}`) &&
      filled.has(`${v.x},${v.y},${v.z - 1}`);
    if (!hidden) visible.push(v);
  }
  // Back to front: far (large x + z) and low first.
  visible.sort((a, b) => b.x + b.z - b.y - (a.x + a.z - a.y) || a.y - b.y);

  const project = (x: number, y: number, z: number) => ({
    px: (-x + z) * COS,
    py: (-x - z) * SIN - y,
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of visible) {
    const p = project(v.x, v.y, v.z);
    minX = Math.min(minX, p.px - COS);
    maxX = Math.max(maxX, p.px + COS);
    minY = Math.min(minY, p.py - 1 - SIN);
    maxY = Math.max(maxY, p.py + SIN * 2);
  }

  const pad = opts.padding ?? 12;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(opts.width * dpr);
  canvas.height = Math.round(opts.height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const scale = Math.min((opts.width - pad * 2) / (maxX - minX), (opts.height - pad * 2) / (maxY - minY));
  const offX = (opts.width - (maxX - minX) * scale) / 2 - minX * scale;
  const offY = (opts.height - (maxY - minY) * scale) / 2 - minY * scale;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
  ctx.lineJoin = 'round';

  for (const v of visible) {
    const def = VANILLA_BLOCKS[v.blockId];
    let base = def?.color ?? '#8B8B94';
    if (opts.litStepId !== undefined && v.stepId === opts.litStepId) base = '#F59E0B';
    const { px, py } = project(v.x, v.y, v.z);
    ctx.globalAlpha = def?.transparent ? Math.max(0.45, def.opacity ?? 0.6) : 1;
    // Top face
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(px, py - 1 - SIN);
    ctx.lineTo(px + COS, py - 1);
    ctx.lineTo(px, py - 1 + SIN);
    ctx.lineTo(px - COS, py - 1);
    ctx.closePath();
    ctx.fill();
    // Left face (towards -x)
    ctx.fillStyle = shade(base, 0.78);
    ctx.beginPath();
    ctx.moveTo(px - COS, py - 1);
    ctx.lineTo(px, py - 1 + SIN);
    ctx.lineTo(px, py + SIN);
    ctx.lineTo(px - COS, py);
    ctx.closePath();
    ctx.fill();
    // Right face (towards -z)
    ctx.fillStyle = shade(base, 0.6);
    ctx.beginPath();
    ctx.moveTo(px, py - 1 + SIN);
    ctx.lineTo(px + COS, py - 1);
    ctx.lineTo(px + COS, py);
    ctx.lineTo(px, py + SIN);
    ctx.closePath();
    ctx.fill();
  }

  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
