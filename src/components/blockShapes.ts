import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BlockShape } from '../data/blocks';

/** The box a shape fills inside its block (sizes in blocks, `y` is its centre's offset). */
export interface ShapeBox {
  w: number;
  h: number;
  d: number;
  y: number;
  /** Thin along Z; a voxel facing "x" turns it a quarter turn. */
  turns?: boolean;
}

export const SHAPE_BOX: Record<BlockShape, ShapeBox> = {
  cube: { w: 0.996, h: 0.996, d: 0.996, y: 0 },
  slab: { w: 0.996, h: 0.5, d: 0.996, y: -0.249 },
  stairs: { w: 0.996, h: 0.996, d: 0.996, y: 0, turns: true },
  pillar: { w: 0.56, h: 0.996, d: 0.56, y: 0 },
  fence: { w: 0.3, h: 0.996, d: 0.3, y: 0 },
  gate: { w: 0.96, h: 0.7, d: 0.16, y: 0.08, turns: true },
  pane: { w: 0.996, h: 0.996, d: 0.14, y: 0, turns: true },
  panel: { w: 0.86, h: 0.62, d: 0.1, y: 0.06, turns: true },
  door: { w: 0.96, h: 0.996, d: 0.24, y: 0, turns: true },
  trapdoor: { w: 0.996, h: 0.19, d: 0.996, y: -0.4 },
  carpet: { w: 0.996, h: 0.07, d: 0.996, y: -0.464 },
  lantern: { w: 0.46, h: 0.62, d: 0.46, y: 0 },
  rod: { w: 0.22, h: 0.996, d: 0.22, y: 0 },
  torch: { w: 0.14, h: 0.62, d: 0.14, y: -0.19 },
  small: { w: 0.36, h: 0.26, d: 0.36, y: -0.37 },
  head: { w: 0.52, h: 0.52, d: 0.52, y: -0.24 },
  pot: { w: 0.4, h: 0.46, d: 0.4, y: -0.27 },
  plant: { w: 0.86, h: 0.84, d: 0.86, y: -0.08 },
  flower: { w: 0.84, h: 0.32, d: 0.84, y: -0.34 },
  fish: { w: 0.74, h: 0.26, d: 0.32, y: -0.26 },
};

function box(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** The mesh for each shape, its offset baked in. */
export function makeShapeGeometries(): Record<BlockShape, THREE.BufferGeometry> {
  const out = {} as Record<BlockShape, THREE.BufferGeometry>;
  for (const [shape, b] of Object.entries(SHAPE_BOX) as [BlockShape, ShapeBox][]) {
    out[shape] = box(b.w, b.h, b.d, 0, b.y, 0);
  }
  out.stairs.dispose();
  out.stairs = mergeGeometries([box(0.996, 0.5, 0.996, 0, -0.249, 0), box(0.996, 0.5, 0.5, 0, 0.249, 0.249)])!;
  out.plant.dispose();
  const leaf = (turn: number) => {
    const g = box(0.86, 0.84, 0.05);
    g.rotateY(turn);
    g.translate(0, -0.08, 0);
    return g;
  };
  out.plant = mergeGeometries([leaf(Math.PI / 4), leaf(-Math.PI / 4)])!;
  out.fence.dispose();
  // A post with a short rail either way, so a row of fence reads as a fence.
  out.fence = mergeGeometries([box(0.3, 0.996, 0.3), box(0.996, 0.12, 0.12, 0, 0.22, 0), box(0.996, 0.12, 0.12, 0, -0.16, 0)])!;
  return out;
}
