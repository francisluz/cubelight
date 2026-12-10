/**
 * Featured packs: collections of pack files shipped with the app, in
 * public/packs/. They are ordinary Cubelight files: opening one reads it
 * through the import review, exactly as if the visitor had dropped it in.
 * Paths are relative, so they load wherever the app is served.
 */
export interface FeaturedPackFile {
  /** Path under public/, e.g. packs/dubai/dubai.cubelight.json */
  file: string;
  title: string;
  /** What this pack adds, in a few words. */
  blurb: string;
  /** Builds and blocks in the file; scripts/test-format.ts checks they match. */
  builds: number;
  blocks: number;
}

export interface FeaturedCollection {
  id: string;
  title: string;
  tagline: string;
  /** Picture of the whole collection built together. */
  image: string;
  /** How the packs fit together. */
  note: string;
  /** In the order to build them. */
  packs: FeaturedPackFile[];
}

export const FEATURED_COLLECTIONS: FeaturedCollection[] = [
  {
    id: 'dubai',
    title: 'Dubai',
    tagline: 'A whole city on one map: Burj Khalifa, Burj Al Arab, the Palm, the Marina, Downtown, DIFC, Business Bay and the old Creek.',
    image: 'packs/dubai/dubai-map.webp',
    note: 'Eight packs on one shared map. Lay the land first: its stakes mark where every other build goes and which way it faces.',
    packs: [
      { file: 'packs/dubai/dubai-land.cubelight.json', title: 'Land and roads', blurb: 'The city, the beach, the Gulf and the Palm, every road and a stake on each plot', builds: 3, blocks: 54_923 },
      { file: 'packs/dubai/dubai.cubelight.json', title: 'Landmarks', blurb: 'Burj Khalifa, Burj Al Arab, Atlantis, Ain Dubai, the Frame, Emirates Towers, the Museum of the Future, JBR, the Marina, Deira and the old Creek', builds: 11, blocks: 59_554 },
      { file: 'packs/dubai/dubai-marina-bluewaters.cubelight.json', title: 'Marina Mall and Bluewaters', blurb: 'Dubai Marina Mall and its hotel tower, and Bluewaters island', builds: 2, blocks: 7_519 },
      { file: 'packs/dubai/dubai-palm.cubelight.json', title: 'Palm Jumeirah', blurb: 'Villas down the fronds, and The Pointe with The Palm Fountain', builds: 3, blocks: 1_524 },
      { file: 'packs/dubai/dubai-downtown.cubelight.json', title: 'Dubai Mall and Dubai Opera', blurb: 'The mall with its aquarium, and the dhow-shaped opera house', builds: 2, blocks: 5_406 },
      { file: 'packs/dubai/dubai-difc.cubelight.json', title: 'DIFC and the Museum area', blurb: 'The Gate, Gate Village, Index Tower and the gold Emirates Towers station', builds: 2, blocks: 7_594 },
      { file: 'packs/dubai/dubai-business-bay-land.cubelight.json', title: 'Business Bay land and roads', blurb: 'The strip south of Al Khail Road: the canal, the creek and the Ras Al Khor lagoon', builds: 2, blocks: 24_439 },
      { file: 'packs/dubai/dubai-business-bay.cubelight.json', title: 'Business Bay and Creek Harbour', blurb: 'Canal-side towers, The Opus, O-14, Creek Harbour and the flamingo wetlands', builds: 6, blocks: 20_762 },
    ],
  },
];

/** A featured pack as a File, ready for the import review. */
export async function fetchFeaturedPack(file: string): Promise<File> {
  const res = await fetch(file);
  if (!res.ok) throw new Error(`Couldn’t load ${file} (${res.status}).`);
  const name = file.split('/').pop() ?? 'pack.cubelight.json';
  return new File([await res.text()], name, { type: 'application/json' });
}
