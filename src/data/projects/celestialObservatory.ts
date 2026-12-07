import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

function buildCelestialObservatoryVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    map.set(`${x},${y},${z}`, { x, y, z, blockId, stepId, label });
  };

  // =========================================================================
  // STEP 1: Starlight Reflecting Moat, Cliff Island & Twin Bridges (Y = 0..4)
  // =========================================================================
  for (let x = -17; x <= 17; x++) {
    for (let z = -17; z <= 17; z++) {
      const r = Math.hypot(x, z);
      if (r <= 12.2) {
        // Central terraced cliff island rising to Y = 3
        set(x, 0, z, 'polished_deepslate', 1, 'Island Bedrock');
        set(x, 1, z, r > 11.2 ? 'polished_deepslate' : 'stone_bricks', 1, 'Cliff Retaining Wall');
        set(x, 2, z, r > 11.2 ? 'stone_bricks' : 'polished_deepslate', 1, 'Island Terrace Wall');
        set(x, 3, z, r > 10.6 ? 'smooth_quartz' : 'polished_deepslate', 1, 'Observatory Plaza Deck');
      } else if (r <= 15.6) {
        // Crystal circular reflecting moat
        set(x, 0, z, 'water_block', 1, 'Starlight Reflecting Moat');
      } else {
        // Outer starlight parkland
        set(x, 0, z, (x + z) % 4 === 0 ? 'moss_block' : 'grass_block', 1, 'Starlight Parkland');
      }
    }
  }

  // Front (Z = -17..-11) & Rear (Z = +11..+17) Grand Arched Quartz Bridges
  for (const sign of [-1, 1]) {
    for (let d = 11; d <= 17; d++) {
      const z = sign * d;
      const archY = d <= 12 ? 3 : d <= 15 ? 2 : 1;
      for (let x = -2; x <= 2; x++) {
        const isRail = Math.abs(x) === 2;
        set(
          x,
          archY,
          z,
          isRail ? 'smooth_quartz' : x === 0 ? 'gold_block' : 'white_concrete',
          1,
          isRail ? 'Bridge Arch Curb' : 'Bridge Walkway'
        );
        // Solid arch spandrel fill underneath steps so zero gaps show from the moat
        if (archY >= 2 && (d === 12 || d === 15) && isRail) {
          set(x, archY - 1, z, 'polished_deepslate', 1, 'Bridge Arch Pier');
        }
        if (isRail && d >= 12 && d <= 16) {
          set(x, archY + 1, z, d === 13 || d === 15 ? 'diorite_wall' : 'smooth_quartz', 1, 'Bridge Balustrade');
          if (d === 14) {
            set(x, archY + 2, z, 'lantern', 1, 'Bridge Lantern');
          }
        }
      }
    }
  }

  // Swimming Koi fishes in the reflecting moat (Y = 1)
  for (const [fx, fz, fishId] of [
    [-13, -5, 'koi_orange'],
    [-14, 3, 'koi_gold'],
    [13, -6, 'koi_gold'],
    [14, 4, 'koi_orange'],
    [-6, -13, 'koi_orange'],
    [6, -13, 'koi_gold'],
    [-7, 13, 'koi_gold'],
    [7, 13, 'koi_orange'],
  ] as const) {
    set(fx, 1, fz, fishId, 1, 'Reflecting Moat Koi Fish');
  }

  // =========================================================================
  // STEP 2: Planetary Solar System Mosaic Floor & Entry Plaza (Y = 3..4)
  // =========================================================================
  for (let x = -9; x <= 9; x++) {
    for (let z = -9; z <= 9; z++) {
      const r = Math.hypot(x, z);
      if (r > 9.3) continue;
      if (r <= 1.5) {
        // Radiant Golden Sun centerpiece at (0, 3, 0)
        set(x, 3, z, x === 0 && z === 0 ? 'glowstone' : 'gold_block', 2, 'Mosaic Sun Center');
      } else if (Math.abs(r - 4.0) <= 0.45 || Math.abs(r - 7.0) <= 0.45) {
        // Concentric Quartz & Gold celestial orbit rings
        set(x, 3, z, (x + z) % 3 === 0 ? 'gold_block' : 'smooth_quartz', 2, 'Planetary Orbit Ring');
      } else if (x === 0 || z === 0) {
        set(x, 3, z, 'light_blue_concrete', 2, 'Cardinal Star Compass');
      } else {
        set(x, 3, z, (x + z) % 2 === 0 ? 'polished_deepslate' : 'gray_concrete', 2, 'Starry Rotunda Floor');
      }
    }
  }
  // Inlaid Planet Medallions along the orbit rings
  for (const [px, pz, mat, pName] of [
    [4, 0, 'blue_concrete', 'Mosaic Earth'],
    [-4, 0, 'red_concrete', 'Mosaic Mars'],
    [0, 4, 'yellow_concrete', 'Mosaic Venus'],
    [0, -4, 'emerald_block', 'Mosaic Comet'],
    [5, 5, 'orange_wool', 'Mosaic Saturn'],
    [-5, 5, 'amethyst_block', 'Mosaic Neptune'],
    [5, -5, 'diamond_block', 'Mosaic Uranus'],
    [-5, -5, 'lime_concrete', 'Mosaic Jupiter'],
  ] as const) {
    set(px, 3, pz, mat, 2, pName);
  }

  // =========================================================================
  // STEP 3: Octagonal Starlight Rotunda Walls & Lancet Windows (Y = 4..12)
  // =========================================================================
  for (let y = 4; y <= 12; y++) {
    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) {
        const r = Math.hypot(x, z);
        if (r < 9.15 || r > 10.35) continue;

        // Grand front arched portal opening (Z < -8, X = -2..+2, Y = 4..8)
        const isFrontDoor = z <= -8 && Math.abs(x) <= 2 && y <= 8 && (y <= 7 || Math.abs(x) <= 1);
        // Rear garden balcony archway (Z > 8, X = -1..+1, Y = 4..7)
        const isRearDoor = z >= 8 && Math.abs(x) <= 1 && y <= 7;
        if (isFrontDoor || isRearDoor) continue;

        const angleDeg = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360;
        const nearest45 = Math.abs(((angleDeg + 22.5) % 45) - 22.5);
        const isWindowBay =
          y >= 6 &&
          y <= 10 &&
          nearest45 >= 7.5 &&
          nearest45 <= 16.5 &&
          !(z < -8 && Math.abs(x) <= 3);

        if (y === 4) {
          set(x, y, z, 'polished_deepslate', 3, 'Rotunda Stone Plinth');
        } else if (y === 12) {
          set(x, y, z, (x + z) % 2 === 0 ? 'gold_block' : 'smooth_quartz', 3, 'Rotunda Gold Cornice');
        } else if (isWindowBay) {
          set(x, y, z, (y + Math.round(angleDeg / 45)) % 2 === 0 ? 'light_blue_glass' : 'purple_glass', 3, 'Starlight Lancet Window');
        } else if (nearest45 < 3.5) {
          set(x, y, z, y === 11 ? 'gold_block' : 'polished_deepslate', 3, 'Rotunda Rib Pilaster');
        } else {
          set(x, y, z, 'smooth_quartz', 3, 'Rotunda Quartz Wall');
        }
      }
    }
  }
  // Gilded front entrance arch portal frame at Z = -10..-11
  for (let y = 4; y <= 10; y++) {
    set(-3, y, -10, y === 10 ? 'gold_block' : 'polished_deepslate', 3, 'Portal Pillar');
    set(3, y, -10, y === 10 ? 'gold_block' : 'polished_deepslate', 3, 'Portal Pillar');
  }
  for (let x = -2; x <= 2; x++) {
    set(x, 10, -10, Math.abs(x) === 2 ? 'smooth_quartz' : 'gold_block', 3, 'Portal Crown Arch');
    set(x, 9, -10, Math.abs(x) <= 1 ? 'amethyst_block' : 'gold_block', 3, 'Portal Crystal Tympanum');
  }

  // =========================================================================
  // STEP 4: Grand Astronomy Library, Star Globes & Mezzanine Gallery (Y = 4..10)
  // =========================================================================
  // Curved library bookshelf alcoves around the lower rotunda interior (r = 7.8..8.9, Y = 4..7)
  for (let y = 4; y <= 7; y++) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        const r = Math.hypot(x, z);
        if (r < 7.9 || r > 8.95) continue;
        // Keep front & rear doorways and side staircase pockets open
        if (Math.abs(x) <= 3 && Math.abs(z) >= 7) continue;
        if (Math.abs(z) <= 2 && Math.abs(x) >= 7) continue;
        if (y === 7) {
          set(x, y, z, 'spruce_planks', 4, 'Library Shelf Cornice');
        } else {
          set(x, y, z, 'bookshelf', 4, 'Astronomy Library Bookshelf');
        }
      }
    }
  }

  // Elevated Circular Mezzanine Ring Gallery at Y = 8 (r = 6.1..9.1)
  for (let x = -9; x <= 9; x++) {
    for (let z = -9; z <= 9; z++) {
      const r = Math.hypot(x, z);
      if (r < 6.0 || r > 9.15) continue;
      // Leave clean opening over the front portal entry
      if (z <= -6 && Math.abs(x) <= 2) continue;
      const isInnerRim = r <= 6.85;
      set(x, 8, z, isInnerRim ? 'smooth_quartz' : 'spruce_planks', 4, 'Mezzanine Gallery Floor');
      if (isInnerRim && (x + z) % 2 === 0) {
        set(x, 9, z, Math.abs(x) === 0 || Math.abs(z) === 0 ? 'gold_block' : 'diorite_wall', 4, 'Mezzanine Railing');
      }
    }
  }
  // Twin symmetrical reading desks + glowing Star Globes on the lower floor
  for (const sx of [-5, 5]) {
    set(sx, 4, -2, 'spruce_planks', 4, 'Astronomer Desk');
    set(sx, 4, -1, 'spruce_planks', 4, 'Astronomer Desk');
    set(sx, 5, -2, 'lantern', 4, 'Desk Reading Lamp');
    set(sx, 5, -1, 'amethyst_block', 4, 'Crystal Star Globe');
  }
  // Twin curved access staircases along East & West interior walls (Y = 4..7)
  for (const sx of [-7, 7]) {
    set(sx, 4, -2, 'oak_planks', 4, 'Gallery Stair');
    set(sx, 5, -1, 'oak_planks', 4, 'Gallery Stair');
    set(sx, 6, 0, 'oak_planks', 4, 'Gallery Stair');
    set(sx, 7, 1, 'oak_planks', 4, 'Gallery Stair');
  }

  // =========================================================================
  // STEP 5: Four Corner Starlight Turrets & Flying Buttress Arches (Y = 3..21)
  // =========================================================================
  const turretCenters: [number, number][] = [
    [-9, -9],
    [9, -9],
    [-9, 9],
    [9, 9],
  ];
  for (const [tx, tz] of turretCenters) {
    // Solid stone foundation down to Y = 0
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        for (let y = 0; y <= 3; y++) {
          set(tx + dx, y, tz + dz, 'polished_deepslate', 5, 'Turret Cliff Footing');
        }
      }
    }
    // Turret shaft Y = 4..15
    for (let y = 4; y <= 15; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          const onShell = Math.abs(dx) === 2 || Math.abs(dz) === 2 || (Math.abs(dx) === 1 && Math.abs(dz) === 1);
          if (!onShell) continue;
          const isWin = y >= 7 && y <= 13 && y % 2 === 1 && (dx === 0 || dz === 0);
          if (y === 4 || y === 15) {
            set(tx + dx, y, tz + dz, y === 15 ? 'gold_block' : 'polished_deepslate', 5, 'Turret Ring Trim');
          } else if (isWin) {
            set(tx + dx, y, tz + dz, y === 11 ? 'amethyst_block' : 'light_blue_glass', 5, 'Turret Star Window');
          } else {
            set(tx + dx, y, tz + dz, 'smooth_quartz', 5, 'Corner Turret Wall');
          }
        }
      }
    }
    // Watertight conical turquoise & prismarine spire roof (Y = 16..21)
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        set(tx + dx, 16, tz + dz, 'oxidized_copper', 5, 'Turret Spire Base');
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(tx + dx, 17, tz + dz, (dx + dz) % 2 === 0 ? 'oxidized_copper' : 'prismarine_bricks', 5, 'Turret Spire');
        if (Math.abs(dx) + Math.abs(dz) <= 1) {
          set(tx + dx, 18, tz + dz, 'prismarine_bricks', 5, 'Turret Spire');
        }
      }
    }
    set(tx, 19, tz, 'oxidized_copper', 5, 'Turret Needle');
    set(tx, 20, tz, 'gold_block', 5, 'Turret Gold Finial');
    set(tx, 21, tz, 'end_rod', 5, 'Turret Star Tip');

    // Sweeping Flying Buttress connecting each corner turret inward to the upper drum (Y = 11..15)
    const stepX = tx > 0 ? -1 : 1;
    const stepZ = tz > 0 ? -1 : 1;
    for (let i = 1; i <= 3; i++) {
      const bx = tx + stepX * (i + 1);
      const bz = tz + stepZ * (i + 1);
      set(bx, 11 + i, bz, 'smooth_quartz', 5, 'Flying Buttress Arch');
      set(bx, 12 + i, bz, 'gold_block', 5, 'Buttress Gold Rail');
    }
  }

  // =========================================================================
  // STEP 6: 360° Star-Gazing Balcony, Upper Drum & Astronomical Clock (Y = 13..19)
  // =========================================================================
  // Solid watertight outer balcony ring + ceiling soffit at Y = 13 (r = 7.4..11.1)
  for (let x = -11; x <= 11; x++) {
    for (let z = -11; z <= 11; z++) {
      const r = Math.hypot(x, z);
      if (r < 7.4 || r > 11.15) continue;
      const isOuter = r >= 10.3;
      set(x, 13, z, isOuter ? 'polished_deepslate' : 'smooth_quartz', 6, 'Star-Gazing Balcony Deck');
      if (isOuter && (x + z) % 2 === 0) {
        set(x, 14, z, 'diorite_wall', 6, 'Balcony Railing');
      }
    }
  }

  // Upper Observatory Drum rising from Y = 14 to Y = 19 (r = 7.5..8.7)
  for (let y = 14; y <= 19; y++) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        const r = Math.hypot(x, z);
        if (r < 7.55 || r > 8.75) continue;
        const isRibbonWindow = y >= 15 && y <= 17 && (Math.abs(x) % 3 !== 0 || Math.abs(z) % 3 !== 0);
        if (y === 14) {
          set(x, y, z, 'polished_deepslate', 6, 'Upper Drum Base');
        } else if (y === 19) {
          set(x, y, z, (x + z) % 2 === 0 ? 'gold_block' : 'polished_deepslate', 6, 'Dome Rotation Track');
        } else if (y === 18) {
          set(x, y, z, 'smooth_quartz', 6, 'Upper Drum Cornice');
        } else if (isRibbonWindow) {
          set(x, y, z, y === 16 ? 'yellow_glass' : 'light_blue_glass', 6, 'Clerestory Starlight Window');
        } else {
          set(x, y, z, 'smooth_quartz', 6, 'Upper Drum Pier');
        }
      }
    }
  }

  // Iconic Golden Astronomical Clock Face mounted on the Front Upper Facade (Z = -9..-10, Y = 13..19)
  for (let dx = -3; dx <= 3; dx++) {
    for (let dy = -3; dy <= 3; dy++) {
      const dist = Math.hypot(dx, dy);
      if (dist > 3.35) continue;
      const cy = 16 + dy;
      // Backing behind clock face so zero gaps exist
      set(dx, cy, -9, 'polished_deepslate', 6, 'Clock Backing');
      if (dist >= 2.4) {
        set(dx, cy, -10, 'gold_block', 6, 'Astronomical Clock Rim');
      } else if (dx === 0 && dy === 0) {
        set(dx, cy, -10, 'glowstone', 6, 'Clock Sun Hub');
      } else if ((dx === 0 && dy > 0) || (dy === 0 && dx > 0)) {
        set(dx, cy, -10, 'white_concrete', 6, 'Golden Clock Hand');
      } else {
        set(dx, cy, -10, (dx + dy) % 2 === 0 ? 'blue_concrete' : 'amethyst_block', 6, 'Celestial Clock Dial');
      }
    }
  }

  // =========================================================================
  // STEP 7: Watertight Great Copper & Gold Observatory Dome (Y = 19..29)
  // =========================================================================
  const domeCenterY = 19.5;
  const domeRadius = 8.45;
  for (let y = 19; y <= 29; y++) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        const d3 = Math.hypot(x, y - domeCenterY, z);
        // Thick overlapping watertight shell (zero diagonal leaks!)
        if (d3 < domeRadius - 1.15 || d3 > domeRadius + 0.35) continue;

        // Intentional Retractable Telescope Viewing Slit facing front-south (X = -1..+1, Z <= -1, Y = 21..28)
        const inSlit = Math.abs(x) <= 1 && z <= -1 && y >= 21 && y <= 28;
        if (inSlit) continue;

        // Heavy gilded shutter tracks framing both sides of the telescope slit
        const onSlitTrack = Math.abs(x) === 2 && z <= 0 && y >= 20 && y <= 29;
        const isMeridianRib = x === 0 || z === 0 || Math.abs(Math.abs(x) - Math.abs(z)) <= 0.5;
        const isSkylight = !isMeridianRib && !onSlitTrack && y >= 22 && y <= 26 && (Math.abs(x) + Math.abs(z)) % 3 === 0;

        if (onSlitTrack) {
          set(x, y, z, y % 2 === 0 ? 'gold_block' : 'polished_deepslate', 7, 'Telescope Slit Shutter Track');
        } else if (isMeridianRib) {
          set(x, y, z, 'gold_block', 7, 'Dome Meridian Gold Rib');
        } else if (isSkylight) {
          set(x, y, z, (x + y) % 2 === 0 ? 'purple_glass' : 'light_blue_glass', 7, 'Dome Starlight Skylight');
        } else {
          set(x, y, z, (x + y + z) % 2 === 0 ? 'oxidized_copper' : 'prismarine_bricks', 7, 'Great Copper Observatory Dome');
        }
      }
    }
  }

  // =========================================================================
  // STEP 8: Giant Angled Brass & Crystal Sky Telescope (Y = 18..35)
  // =========================================================================
  // Heavy Equatorial Telescope Mount Platform on the upper gallery (Z = 2..4, Y = 18..20)
  for (let x = -2; x <= 2; x++) {
    for (let z = 1; z <= 4; z++) {
      set(x, 18, z, 'polished_deepslate', 8, 'Telescope Mount Deck');
    }
  }
  set(0, 19, 3, 'gold_block', 8, 'Equatorial Gimbal Gear');
  set(-1, 19, 3, 'polished_deepslate', 8, 'Equatorial Fork Arm');
  set(1, 19, 3, 'polished_deepslate', 8, 'Equatorial Fork Arm');
  set(-1, 20, 3, 'gold_block', 8, 'Equatorial Pivot');
  set(1, 20, 3, 'gold_block', 8, 'Equatorial Pivot');

  // Giant 15-block Brass & Crystal Telescope climbing at 45° straight out through the front dome slit!
  // Base eyepiece at (0, 20, 3) -> Objective sky lens at (0, 34, -11)
  for (let t = 0; t <= 14; t++) {
    const ty = 20 + t;
    const tz = 3 - t;
    const isBrassRing = t === 0 || t === 4 || t === 8 || t === 12 || t === 14;
    const isOuterMouth = t >= 13;

    if (t === 0) {
      // Glowing Amethyst Eyepiece at the observer end
      set(0, ty, tz, 'amethyst_block', 8, 'Telescope Eyepiece');
      continue;
    }

    // Main optical tube cross-section (1-wide core + brass collar rings, flaring at the front objective lens)
    set(0, ty, tz, isBrassRing ? 'gold_block' : t % 2 === 0 ? 'polished_deepslate' : 'oxidized_copper', 8, 'Telescope Optical Barrel');
    set(0, ty + 1, tz, isBrassRing ? 'gold_block' : 'polished_deepslate', 8, 'Telescope Barrel Top');
    if (isBrassRing || isOuterMouth) {
      set(-1, ty, tz, 'gold_block', 8, 'Brass Telescope Ring');
      set(1, ty, tz, 'gold_block', 8, 'Brass Telescope Ring');
    } else {
      set(-1, ty, tz, 'oxidized_copper', 8, 'Telescope Copper Casing');
      set(1, ty, tz, 'oxidized_copper', 8, 'Telescope Copper Casing');
    }

    // Sparkling Diamond & Clear Glass Objective Lens at the outer sky mouth (t === 14)
    if (t === 14) {
      set(0, ty, tz - 1, 'diamond_block', 8, 'Primary Crystal Objective Lens');
      set(-1, ty, tz - 1, 'clear_glass', 8, 'Objective Glass Rim');
      set(1, ty, tz - 1, 'clear_glass', 8, 'Objective Glass Rim');
      set(0, ty + 1, tz - 1, 'amethyst_block', 8, 'Objective Prism Rim');
      set(0, ty - 1, tz - 1, 'gold_block', 8, 'Lens Hood Trim');
    }
  }

  // =========================================================================
  // STEP 9: Suspended Glowing Solar System Orrery Inside the Dome (Y = 11..27)
  // =========================================================================
  // Central Golden Suspension Chain dropping from the Dome Zenith (Y = 27 down to Y = 17)
  for (let y = 18; y <= 27; y++) {
    set(0, y, 0, y % 3 === 0 ? 'gold_block' : 'chain', 9, 'Orrery Suspension Chain');
  }
  // Radiant 3x3 Floating Sun Core at (0, 14..16, 0)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) <= 2) {
          set(dx, 15 + dy, dz, dx === 0 && dy === 0 && dz === 0 ? 'glowstone' : (dx + dy + dz) % 2 === 0 ? 'glowstone' : 'gold_block', 9, 'Floating Orrery Sun');
        }
      }
    }
  }
  // Six Orbiting Floating Planets suspended on slender End Rod & Gold orbital arms
  const planets: [number, number, number, string, string, boolean][] = [
    [4, 14, 0, 'blue_concrete', 'Orbiting Earth', false],
    [-4, 16, 1, 'red_concrete', 'Orbiting Mars', false],
    [0, 13, 4, 'yellow_concrete', 'Orbiting Venus', false],
    [-4, 18, -3, 'orange_wool', 'Orbiting Ringed Saturn', true],
    [4, 17, 4, 'amethyst_block', 'Orbiting Crystal Neptune', false],
    [3, 12, -4, 'emerald_block', 'Orbiting Starlight Comet', false],
  ];
  for (const [px, py, pz, mat, pLabel, hasRing] of planets) {
    set(px, py, pz, mat, 9, pLabel);
    set(px, py + 1, pz, 'end_rod', 9, 'Planet Suspension Rod');
    set(px, py + 2, pz, 'chain', 9, 'Planet Chain');
    if (hasRing) {
      set(px - 1, py, pz, 'gold_block', 9, 'Saturn Ring');
      set(px + 1, py, pz, 'gold_block', 9, 'Saturn Ring');
      set(px, py, pz - 1, 'gold_block', 9, 'Saturn Ring');
      set(px, py, pz + 1, 'gold_block', 9, 'Saturn Ring');
    }
  }
  // Warm interior lantern halo hanging beneath the Mezzanine Gallery (Y = 7)
  for (const [lx, lz] of [
    [-6, -3],
    [6, -3],
    [-6, 3],
    [6, 3],
    [-3, 6],
    [3, 6],
  ]) {
    set(lx, 7, lz, 'lantern', 9, 'Mezzanine Halo Lantern');
  }

  // =========================================================================
  // STEP 10: Crown Cupola, Golden Armillary Sphere & Zenith Star (Y = 28..45)
  // =========================================================================
  // Octagonal Crown Cupola sitting cleanly atop the dome apex (Y = 28..33)
  for (let y = 28; y <= 33; y++) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        const onRim = Math.abs(dx) === 2 || Math.abs(dz) === 2 || (Math.abs(dx) === 1 && Math.abs(dz) === 1);
        if (y === 28 || y === 33) {
          set(dx, y, dz, y === 33 ? 'gold_block' : 'polished_deepslate', 10, 'Cupola Crown Ring');
        } else if (onRim) {
          const isGlass = (dx === 0 || dz === 0) && y >= 29 && y <= 32;
          set(dx, y, dz, isGlass ? 'yellow_glass' : 'gold_block', 10, 'Observatory Lantern Cupola');
        } else if (y === 30 || y === 31) {
          set(dx, y, dz, 'glowstone', 10, 'Cupola Beacon Core');
        }
      }
    }
  }
  // Monumental 3D Golden Astrolabe Armillary Sphere (centered at 0, 38, 0, radius 3.2)
  for (let a = -3; a <= 3; a++) {
    for (let b = -3; b <= 3; b++) {
      const dist = Math.hypot(a, b);
      if (dist >= 2.55 && dist <= 3.35) {
        // North-South Vertical Gold Ring
        set(0, 38 + b, a, (a + b) % 2 === 0 ? 'gold_block' : 'amethyst_block', 10, 'Golden Armillary Ring');
        // East-West Vertical Gold Ring
        set(a, 38 + b, 0, (a + b) % 2 === 0 ? 'gold_block' : 'oxidized_copper', 10, 'Golden Armillary Ring');
        // Equatorial Horizontal Ring
        set(a, 38, b, 'gold_block', 10, 'Armillary Equator Ring');
      }
    }
  }
  // Floating Diamond Zenith Star Core + Celestial Needle Spire (Y = 38..45)
  set(0, 38, 0, 'diamond_block', 10, 'Armillary Zenith Star');
  for (let y = 34; y <= 37; y++) set(0, y, 0, 'end_rod', 10, 'Armillary Axis');
  for (let y = 42; y <= 45; y++) {
    set(0, y, 0, y === 42 || y === 44 ? 'gold_block' : 'end_rod', 10, 'Celestial Zenith Spire');
  }

  // =========================================================================
  // STEP 11: Starlight Garden Gazebos & Glowing Amethyst Obelisks (Y = 1..8)
  // =========================================================================
  // Four Glowing Crystal Amethyst Obelisks flanking the outer moat corners
  for (const [ox, oz] of [
    [-16, -9],
    [16, -9],
    [-16, 9],
    [16, 9],
  ]) {
    set(ox, 1, oz, 'polished_deepslate', 11, 'Obelisk Base');
    set(ox, 2, oz, 'smooth_quartz', 11, 'Obelisk Pedestal');
    set(ox, 3, oz, 'amethyst_block', 11, 'Starlight Crystal Core');
    set(ox, 4, oz, 'amethyst_block', 11, 'Starlight Crystal Core');
    set(ox, 5, oz, 'gold_block', 11, 'Obelisk Cap');
    set(ox, 6, oz, 'lantern', 11, 'Obelisk Beacon');
  }

  // East & West Mini Stargazing Pavilions on the Parkland Banks (X = ±16, Z = 0)
  for (const gx of [-15, 15]) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(gx + dx, 1, dz, 'smooth_quartz', 11, 'Stargazing Gazebo Base');
        set(gx + dx, 5, dz, 'oxidized_copper', 11, 'Gazebo Copper Roof');
      }
    }
    for (const [cx, cz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      for (let y = 2; y <= 4; y++) {
        set(gx + cx, y, cz, 'diorite_wall', 11, 'Gazebo Pillar');
      }
    }
    set(gx, 6, 0, 'gold_block', 11, 'Gazebo Finial');
    set(gx, 4, 0, 'lantern', 11, 'Gazebo Hanging Lantern');
  }

  // =========================================================================
  // STEP 12: Cherry & Oak Starlight Parkland, Lily Pads & Lantern Paths (Y = 1..9)
  // =========================================================================
  const parkTrees: [number, number, 'cherry_leaves' | 'oak_leaves'][] = [
    [-15, -15, 'cherry_leaves'],
    [15, -15, 'oak_leaves'],
    [-15, 15, 'oak_leaves'],
    [15, 15, 'cherry_leaves'],
  ];
  for (const [tx, tz, leafId] of parkTrees) {
    for (let y = 1; y <= 5; y++) {
      set(tx, y, tz, 'oak_log', 12, 'Starlight Park Tree Trunk');
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = 0; dy <= 2; dy++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.hypot(dx, dy * 1.2, dz) <= 2.3) {
            const key = `${tx + dx},${5 + dy},${tz + dz}`;
            if (!map.has(key)) {
              set(tx + dx, 5 + dy, tz + dz, leafId, 12, 'Park Tree Canopy');
            }
          }
        }
      }
    }
    set(tx, 4, tz > 0 ? tz - 2 : tz + 2, 'lantern', 12, 'Hanging Tree Lantern');
  }

  // Wildflower meadows along the moat park & floating Moss Lily Pads
  for (const [fx, fz] of [
    [-11, -16],
    [-8, -16],
    [8, -16],
    [11, -16],
    [-11, 16],
    [11, 16],
    [-16, -5],
    [16, -5],
    [-16, 5],
    [16, 5],
  ]) {
    set(fx, 1, fz, 'flower_patch', 12, 'Starlight Meadow Flowers');
  }
  for (const [lx, lz] of [
    [-14, -2],
    [14, -2],
    [-10, 12],
    [10, 12],
    [-10, -12],
    [10, -12],
  ]) {
    set(lx, 1, lz, 'moss_block', 12, 'Moat Lily Pad');
  }

  return Array.from(map.values());
}

const OBSERVATORY_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Moat & Island',
    title: 'Starlight Reflecting Moat, Cliff Island & Bridges',
    subtitle: 'Carve a circular crystal reflecting moat with swimming Koi around a 3-tall terraced cliff island connected by twin arched Quartz bridges.',
    dimensions: '35 × 35 blocks · Y 0–4',
    yRange: [0, 4],
    cameraPos: [-28, 22, -28],
    cameraTarget: [0, 2, 0],
    instructions: [
      {
        title: 'Raise the circular cliff island & circular moat',
        detail: 'Build a 25-block-diameter circular cliff platform (r ≤ 12) up to Y = 3 in Polished Deepslate & Stone Bricks capped with Smooth Quartz, surrounded by a 3-wide Water moat and swimming Koi.',
        coords: 'Radius 0..16, Y 0–3',
      },
      {
        title: 'Span the North & South Arched Quartz Bridges',
        detail: 'Connect the outer parkland across the moat at X = -2..+2 (Z = ±11..±17) with stepped White Concrete walkways, Gold center inlay, Diorite Wall rails, and bridge lanterns.',
        coords: 'X -2..+2, Z ±11..±17, Y 1–4',
      },
    ],
    kidJob: 'Let your 6-year-old fill the crystal reflecting moat with Water Buckets and release all 8 Orange and Gold Koi fishes!',
    symmetryTip: 'Mark center (0, 3, 0) with a temporary beacon or Gold Block so the circular island and twin bridges stay dead-center.',
    blueprintId: 'rotunda',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Planet Floor',
    title: 'Solar System Planetary Mosaic Rotunda Floor',
    subtitle: 'Inlay an extraordinary Solar System floor mosaic inside the circular Great Hall with a glowing Sun hub, concentric orbit rings, and 8 colorful planets.',
    dimensions: '19 × 19 blocks · Y 3',
    yRange: [3, 3],
    cameraPos: [0, 22, -14],
    cameraTarget: [0, 3, 0],
    instructions: [
      {
        title: 'Lay the starry Polished Deepslate & concentric orbit rings',
        detail: 'Fill the 19-wide circular floor at Y = 3 in dark Polished Deepslate and Gray Concrete, inlaying a Glowstone + Gold Sun at (0, 3, 0) and Smooth Quartz orbit rings at radius 4 and radius 7.',
        coords: 'Radius ≤ 9, Y 3',
      },
      {
        title: 'Set the 8 colorful Planet Medallions',
        detail: 'Place Blue Concrete (Earth), Red Concrete (Mars), Yellow Concrete (Venus), Emerald, Orange Wool (Saturn), Amethyst (Neptune), Diamond (Uranus), and Lime (Jupiter) around the rings.',
        coords: 'Cardinal & diagonal orbit points, Y 3',
      },
    ],
    kidJob: 'Super fun astronomy job: let them place every colorful Planet block on the floor and name the planets together!',
    symmetryTip: 'Open the 2D Rotunda Blueprint at Y = 3 to check off each planet coordinate block-by-block.',
    blueprintId: 'rotunda',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Rotunda Walls',
    title: 'Octagonal Starlight Rotunda Walls & Gilded Portal',
    subtitle: 'Raise towering Smooth Quartz & Polished Deepslate curved walls pierced by glowing Purple and Light Blue stained-glass lancets and a crystal-crowned entry arch.',
    dimensions: '21 × 21 blocks · Y 4–12',
    yRange: [4, 12],
    cameraPos: [-22, 14, -24],
    cameraTarget: [0, 8, 0],
    instructions: [
      {
        title: 'Build the curved Rotunda walls & 8 Starlight windows',
        detail: 'Stack Polished Deepslate plinth (Y 4), Smooth Quartz walls with dark rib pilasters, Purple & Light Blue Stained Glass lancets (Y 6–10), and a gleaming Gold cornice ring at Y = 12.',
        coords: 'Radius 9.2..10.3, Y 4–12',
      },
      {
        title: 'Frame the Gilded Front Portal & Amethyst tympanum',
        detail: 'Leave a 5-wide grand doorway at Z = -10 flanked by Polished Deepslate piers and crowned with Gold Blocks and shimmering Amethyst crystals at Y = 9–10.',
        coords: 'X -3..+3, Z -10, Y 4–10',
      },
    ],
    kidJob: 'Let them alternate Purple and Light Blue Stained Glass inside every tall lancet window and place the shiny Amethyst crystals over the front door!',
    symmetryTip: 'Build the left half of the circular wall first, then mirror every window directly across X = 0.',
    blueprintId: 'rotunda',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Star Library',
    title: 'Grand Astronomy Library, Star Globes & Mezzanine',
    subtitle: 'Line the lower Great Hall with curved Bookshelf alcoves, Amethyst star globes, twin wooden staircases, and an elevated 360° Mezzanine Gallery.',
    dimensions: '19 × 19 blocks · Y 4–9',
    yRange: [4, 9],
    cameraPos: [0, 7.5, -9],
    cameraTarget: [0, 6.5, 4],
    instructions: [
      {
        title: 'Line curved Bookshelf alcoves & Astronomer Desks',
        detail: 'Tuck 3-tall curved Bookshelf walls topped with Spruce cornices inside the lower rotunda piers (Y 4–7), and place twin Spruce study desks with Lanterns and Amethyst globes.',
        coords: 'Inner radius 8–9, Y 4–7',
      },
      {
        title: 'Build the circular Mezzanine Gallery & twin stairs',
        detail: 'Ring the interior at Y = 8 (r = 6..9) with Spruce Planks edged in Smooth Quartz, add Diorite & Gold railings at Y = 9, and run Oak Plank stairs up the east and west walls.',
        coords: 'Radius 6..9, Y 8–9',
      },
    ],
    kidJob: 'Have them place all the colorful Bookshelves, desk lamps, and glowing purple Amethyst star globes!',
    symmetryTip: 'Switch to the Inside Dome camera preset (or press W/A/S/D) to walk around the Mezzanine Gallery.',
    blueprintId: 'rotunda',
  },
  {
    id: 5,
    phase: 1,
    stageNumber: 5,
    shortLabel: '4 Turrets',
    title: 'Four Corner Starlight Turrets & Flying Buttresses',
    subtitle: 'Anchor the four diagonal corners with tall Quartz watch turrets capped in turquoise Oxidized Copper spires and linked to the observatory by gilded flying buttresses.',
    dimensions: '23 × 23 blocks · Y 0–21',
    yRange: [0, 21],
    cameraPos: [-26, 20, -24],
    cameraTarget: [0, 12, 0],
    instructions: [
      {
        title: 'Raise the 4 Corner Turrets at (±9, ±9)',
        detail: 'Foot each 5×5 rounded turret in Polished Deepslate, stack Smooth Quartz shafts with Light Blue Glass & Amethyst windows up to Y = 15, and cap with Gold cornice rings.',
        coords: 'Centers (±9, ±9), Y 0–15',
      },
      {
        title: 'Crown with turquoise spires & flying buttress arches',
        detail: 'Taper watertight Oxidized Copper & Prismarine Brick roofs from Y = 16 to Y = 21 with Gold + End Rod star tips, then arch Smooth Quartz & Gold flying buttresses inward.',
        coords: 'Y 11–21',
      },
    ],
    kidJob: 'Build one corner turret together, then let your co-builder place the Gold finials and glowing End Rod star tips on all four towers!',
    symmetryTip: 'All four turrets are 100% identical copies mirrored at X = ±9, Z = ±9.',
    blueprintId: 'rotunda',
  },
  {
    id: 6,
    phase: 1,
    stageNumber: 6,
    shortLabel: 'Clock & Drum',
    title: 'Star-Gazing Balcony, Upper Drum & Astronomical Clock',
    subtitle: 'Cap the lower rotunda with a 360° outdoor viewing balcony, raise the glazed upper observatory drum, and mount a monumental Golden Astronomical Clock on the front facade.',
    dimensions: '23 × 23 blocks · Y 13–19',
    yRange: [13, 19],
    cameraPos: [0, 18, -25],
    cameraTarget: [0, 16, -6],
    instructions: [
      {
        title: 'Build the 360° Balcony & Upper Clerestory Drum',
        detail: 'Deck the outer viewing ring at Y = 13 (r = 7.4..11.1) with Diorite Wall railings, then raise the upper circular drum (r = 7.6..8.7, Y 14–19) with Yellow & Light Blue ribbon windows and a Gold track ring at Y = 19.',
        coords: 'Radius 7.5..11.1, Y 13–19',
      },
      {
        title: 'Mount the 7×7 Golden Astronomical Clock Face',
        detail: 'Build a circular Gold Block clock bezel on the front facade (Z = -10, Y = 13–19) filled with Blue Concrete & Amethyst dial tiles, a Glowstone sun center, and White Concrete hands.',
        coords: 'X -3..+3, Z -10..-9, Y 13–19',
      },
    ],
    kidJob: 'Let them build the giant Golden Astronomical Clock face on the front—open the 2D Clock Blueprint to follow every pixel!',
    symmetryTip: 'Check the 2D Astronomical Clock blueprint to align the circular Gold rim and White hands effortlessly.',
    blueprintId: 'clock',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Great Dome',
    title: 'Watertight Copper & Gold Great Observatory Dome',
    subtitle: 'Construct a sweeping hemispherical turquoise Oxidized Copper & Gold dome with starry skylights and a framed retractable viewing slit for the giant telescope.',
    dimensions: '19 × 19 blocks · Y 19–29',
    yRange: [19, 29],
    cameraPos: [-22, 28, -22],
    cameraTarget: [0, 23, 0],
    instructions: [
      {
        title: 'Sweep the watertight Oxidized Copper & Prismarine dome',
        detail: 'Build thick overlapping circular rings tapering smoothly from radius 8.4 at Y = 19 up to the zenith at Y = 29, divided by 8 Gold meridian ribs and glowing Purple/Light Blue skylights.',
        coords: 'Radius ≤ 8.5, Y 19–29',
      },
      {
        title: 'Frame the front retractable Telescope Slit',
        detail: 'Leave a clean 3-wide viewing slot open on the front face (X = -1..+1, Z ≤ -1, Y = 21–28), framed on both sides (X = ±2) with alternating Gold & Polished Deepslate shutter rails.',
        coords: 'X -2..+2, Z -9..-1, Y 20–29',
      },
    ],
    kidJob: 'Let your co-builder place the sparkling Purple and Light Blue skylight glass panels scattered across the dome!',
    symmetryTip: 'Use the 2D Dome & Telescope Blueprint slider (Y = 19..29) to lay each circular dome ring cleanly with zero gaps.',
    blueprintId: 'dome',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Telescope',
    title: 'Giant Angled Brass & Crystal Sky Telescope',
    subtitle: 'Mount a dramatic 15-block-long equatorial Brass, Copper, and Amethyst sky telescope aiming upward at 45° straight out through the open dome slit.',
    dimensions: '5 × 16 blocks · Y 18–35',
    yRange: [18, 35],
    cameraPos: [-19, 31, -21],
    cameraTarget: [0, 27, -5],
    instructions: [
      {
        title: 'Build the Equatorial Fork Mount inside the dome',
        detail: 'Set a 5×4 Polished Deepslate turntable platform at Y = 18 (Z = 1..4) with Gold pivot gears and an Amethyst eyepiece at (0, 20, 3).',
        coords: 'X -2..+2, Z 1..4, Y 18–20',
      },
      {
        title: 'Angle the giant Brass & Diamond optical barrel skyward',
        detail: 'Step forward 1 block (-Z) and upward 1 block (+Y) for 14 blocks in Polished Deepslate & Oxidized Copper banded with Gold rings, finishing at Z = -12, Y = 34 with a Diamond + Amethyst + Clear Glass lens!',
        coords: 'X -1..+1, Z 3..-12, Y 20–35',
      },
    ],
    kidJob: 'Hand over the Diamond Block, Amethyst, and Gold Blocks so they can craft the giant sparkling telescope lens pointing at the stars!',
    symmetryTip: 'Use the Telescope camera preset to verify every 45° step along the optical barrel.',
    blueprintId: 'dome',
  },
  {
    id: 9,
    phase: 2,
    stageNumber: 9,
    shortLabel: 'Solar Orrery',
    title: 'Suspended Indoor Solar System Orrery & Halo Lights',
    subtitle: 'Hang a jaw-dropping glowing 3×3 Sun and 6 orbiting miniature planets (including ringed Saturn!) down the grand open vertical heart of the Observatory.',
    dimensions: '11 × 11 blocks · Y 7–27',
    yRange: [7, 27],
    cameraPos: [0, 8.5, -7.5],
    cameraTarget: [0, 17, 1],
    instructions: [
      {
        title: 'Suspend the glowing 3×3 Sun Core from the Dome Zenith',
        detail: 'Drop Chains and Gold links from (0, 27, 0) down to a radiant 3×3 Glowstone & Gold Block Sun hovering at Y = 14–16.',
        coords: 'X -1..+1, Z -1..+1, Y 14–27',
      },
      {
        title: 'Hang 6 orbiting Planets & Ringed Saturn',
        detail: 'Suspend Earth (Blue), Mars (Red), Venus (Yellow), Ringed Saturn (Orange + Gold ring), Neptune (Amethyst), and an Emerald Comet on End Rods & Chains around the Sun, plus 6 Mezzanine Lanterns.',
        coords: 'X -5..+5, Z -4..+4, Y 12–21',
      },
    ],
    kidJob: 'Best interior moment: let your 6-year-old build Ringed Saturn and hang every floating planet inside the dome!',
    symmetryTip: 'Click the Inside Dome preset and drag upward—our unlocked 3D camera lets you look straight up at the entire floating Solar System!',
    blueprintId: 'dome',
  },
  {
    id: 10,
    phase: 2,
    stageNumber: 10,
    shortLabel: 'Armillary Spire',
    title: 'Crown Cupola, Golden Armillary Sphere & Zenith Star',
    subtitle: 'Top the observatory zenith with a glowing lantern cupola, interlocking 3D Golden Astrolabe rings around a floating Diamond star, and a slender sky spire reaching Y = 45.',
    dimensions: '7 × 7 blocks · Y 28–45',
    yRange: [28, 45],
    cameraPos: [18, 40, -18],
    cameraTarget: [0, 36, 0],
    instructions: [
      {
        title: 'Build the glowing Lantern Cupola at Y = 28–33',
        detail: 'Cap the dome apex with an octagonal Polished Deepslate & Gold lantern cupola glazed in Yellow Stained Glass around a Glowstone beacon.',
        coords: 'X -2..+2, Z -2..+2, Y 28–33',
      },
      {
        title: 'Sculpt the 3D Golden Armillary Sphere & Spire',
        detail: 'Interlock three 7-wide circular rings (horizontal Gold, vertical Gold/Amethyst, vertical Gold/Copper) centered around a Diamond Star at (0, 38, 0), and top with a Gold & End Rod needle to Y = 45.',
        coords: 'X -3..+3, Z -3..+3, Y 34–45',
      },
    ],
    kidJob: 'Let them place the sparkling floating Diamond Star right in the dead center of the giant golden Armillary Sphere!',
    symmetryTip: 'Build the horizontal Gold equator ring at Y = 38 first, then weave the two vertical rings straight through X = 0 and Z = 0.',
    blueprintId: 'dome',
  },
  {
    id: 11,
    phase: 2,
    stageNumber: 11,
    shortLabel: 'Obelisks',
    title: 'Starlight Garden Gazebos & Amethyst Obelisks',
    subtitle: 'Frame the outer moat park with four glowing Amethyst crystal obelisks and twin domed Oxidized Copper stargazing gazebos on the east and west banks.',
    dimensions: '33 × 21 blocks · Y 1–6',
    yRange: [1, 6],
    cameraPos: [-28, 16, -16],
    cameraTarget: [-14, 3, 0],
    instructions: [
      {
        title: 'Stand 4 glowing Amethyst Starlight Obelisks',
        detail: 'Stack Polished Deepslate base, Smooth Quartz pedestal, 2 shimmering Amethyst Blocks, Gold cap, and glowing Lantern at (±16, ±9).',
        coords: 'X ±16, Z ±9, Y 1–6',
      },
      {
        title: 'Build twin East & West Stargazing Gazebos',
        detail: 'Set 3×3 Smooth Quartz platforms at (±15, 0) with 4 Diorite Wall columns, Oxidized Copper roofs, Gold finials, and warm hanging Lanterns.',
        coords: 'X ±15, Z -1..+1, Y 1–6',
      },
    ],
    kidJob: 'Let them build all four glowing purple crystal Obelisks—they chime like magic bells whenever you walk past them in Minecraft!',
    symmetryTip: 'Mirror the East and West gazebos at X = ±15, Z = 0 to balance the observatory silhouette.',
    blueprintId: 'rotunda',
  },
  {
    id: 12,
    phase: 2,
    stageNumber: 12,
    shortLabel: 'Star Park',
    title: 'Cherry & Oak Starlight Parkland, Flowers & Lily Pads',
    subtitle: 'Complete the masterpiece by planting four corner Cherry Blossom & Oak trees with hanging branch lanterns, blooming wildflower meadows, and moat lily pads.',
    dimensions: '35 × 35 blocks · Y 1–8',
    yRange: [1, 8],
    cameraPos: [-32, 26, -32],
    cameraTarget: [0, 15, 0],
    instructions: [
      {
        title: 'Plant the 4 corner Cherry Blossom & Oak Park Trees',
        detail: 'Grow Oak Log trunks topped with rounded Cherry Leaves & Oak Leaves at (±15, ±15), hanging a warm glowing Lantern beneath each canopy.',
        coords: 'Corners (±15, ±15), Y 1–8',
      },
      {
        title: 'Scatter wildflower meadows & floating moat Lily Pads',
        detail: 'Dot bright wildflowers and Pink Petals along the outer grassy banks and float green Moss Lily Pads on the reflecting moat beside the Koi.',
        coords: 'Outer Parkland & Moat, Y 1',
      },
    ],
    kidJob: 'Grand Masterpiece finale: let your 6-year-old plant the pink Cherry trees, scatter wildflowers everywhere, and watch the whole Observatory sparkle at night!',
    symmetryTip: 'Press F for Full Screen 3D mode and orbit around the entire Celestial Sky Observatory to celebrate completing all 12 steps!',
    blueprintId: 'rotunda',
  },
];

export const CELESTIAL_OBSERVATORY_PROJECT: BuildProject = {
  id: 'celestial-sky-observatory',
  projectNumber: '06',
  title: 'Celestial Sky Observatory & Orrery',
  shortTitle: 'Sky Observatory',
  tagline:
    'A monumental Vanilla Minecraft Masterpiece atop a moat-ringed cliff island: planetary mosaic rotunda, curved astronomy library, 4 turquoise turrets, golden astronomical clock, watertight copper dome, 15-block brass & diamond sky telescope, and floating indoor Solar System orrery.',
  difficulty: 'Masterpiece',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '3–4 hours · 12-Step Masterpiece',
  dimensionsLabel: '35 × 35 × 46',
  footprintCenter: [0, 0],
  footprintRadius: 27,
  heroPalette: [
    'oxidized_copper',
    'gold_block',
    'amethyst_block',
    'smooth_quartz',
    'polished_deepslate',
  ],
  phases: [
    { id: 1, title: 'Phase 1 · Moat, Planetary Rotunda, Turrets & Clock', stageRange: 'Steps 1–6' },
    { id: 2, title: 'Phase 2 · Great Dome, Telescope, Orrery & Armillary Spire', stageRange: 'Steps 7–12' },
  ],
  steps: OBSERVATORY_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [-26, 22, -34], target: [0, 16, 0] },
    { key: 'inside', label: 'Inside Dome', pos: [0, 7.5, -7.5], target: [0, 17, 1] },
    { key: 'telescope', label: 'Telescope', pos: [-20, 32, -22], target: [0, 26, -5] },
    { key: 'spire', label: 'Armillary', pos: [18, 40, -18], target: [0, 36, 0] },
    { key: 'top', label: 'Top', pos: [0, 62, -4], target: [0, 10, 0] },
  ],
  blueprints: [
    {
      id: 'rotunda',
      label: 'Rotunda & Moat Plan',
      title: 'Observatory Moat, Planetary Floor & Library Plan',
      subtitle: 'Slide from Y = 0 (Moat & Bridges) to Y = 3 (Solar System Floor Mosaic), Y = 5 (Curved Bookshelves), and Y = 8 (Mezzanine Gallery).',
      mode: 'top-down',
      xRange: [-16, 16],
      zRange: [-16, 16],
      yRange: [0, 16],
      defaultY: 3,
      linkedStepId: 2,
      layerDescription: (y) =>
        y === 0
          ? 'Starlight Reflecting Moat & Parkland'
          : y <= 2
          ? 'Cliff Island Retaining Walls, Koi & Bridges'
          : y === 3
          ? 'Solar System Planetary Mosaic Floor'
          : y <= 7
          ? 'Rotunda Walls, Lancet Windows & Astronomy Library'
          : y <= 12
          ? 'Mezzanine Ring Gallery & 4 Corner Turrets'
          : '360° Star-Gazing Balcony & Upper Drum',
    },
    {
      id: 'clock',
      label: 'Clock & Balcony Slice',
      title: 'Upper Observatory Drum & Astronomical Clock',
      subtitle: 'Inspect the 360° outdoor viewing balcony, ribbon clerestory windows, and front Astronomical Clock mount (Y = 13..19).',
      mode: 'top-down',
      xRange: [-11, 11],
      zRange: [-11, 11],
      yRange: [13, 19],
      defaultY: 16,
      linkedStepId: 6,
      layerDescription: (y) =>
        y === 13
          ? '360° Star-Gazing Balcony Deck'
          : y <= 18
          ? 'Upper Drum Clerestory & Astronomical Clock Face'
          : 'Gold Dome Rotation Track Ring',
    },
    {
      id: 'dome',
      label: 'Dome, Telescope & Orrery',
      title: 'Great Observatory Dome, Telescope & Armillary Spire',
      subtitle: 'Layer-by-layer guide from the floating Solar System Orrery (Y = 15) through every watertight Dome ring (Y = 19..29) to the Golden Armillary Sphere (Y = 38).',
      mode: 'top-down',
      xRange: [-10, 10],
      zRange: [-12, 10],
      yRange: [14, 42],
      defaultY: 23,
      linkedStepId: 7,
      layerDescription: (y) =>
        y <= 18
          ? 'Floating Indoor Solar System Orrery & Planets'
          : y <= 28
          ? 'Watertight Copper Dome Rings, Slit & Angled Telescope'
          : y <= 33
          ? 'Crown Lantern Cupola & Telescope Sky Lens'
          : '3D Golden Armillary Sphere & Zenith Star',
    },
  ],
  referenceSheets: [],
  vanillaCorrections: [
    {
      draftText: 'Brass & Copper Observatory Rings',
      issue: 'Vanilla Minecraft does not have a dedicated Brass block.',
      vanillaFix: 'Gold Blocks paired with Waxed Oxidized Cut Copper and Polished Deepslate create an authentic steampunk brass-and-verdigris look',
      whereUsed: 'Step 6 Astronomical Clock, Step 7 Great Dome & Step 8 Giant Telescope',
    },
    {
      draftText: 'Floating Planets & Glowing Star Rod',
      issue: 'Planets need visible suspension or clean architectural supports in Survival.',
      vanillaFix: 'Chains and End Rods suspending Glowstone, Blue/Red/Yellow Concrete, Orange Wool, Amethyst, and Emerald blocks',
      whereUsed: 'Step 9 Indoor Solar System Orrery & Step 10 Armillary Sphere',
    },
  ],
  buildVoxels: () => buildCelestialObservatoryVoxels(),
};
