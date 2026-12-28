/**
 * Featured packs: collections of pack files shipped with the app, in
 * public/packs/. They are ordinary Cubelight files, offered in the library as
 * Cubelight's own packs (src/data/libraryPacks.ts reads them on demand).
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
  {
    id: 'canal-city',
    title: 'Canal City',
    tagline: 'A city along one long canal: tree-lined banks under red-brick and blackstone towers, a quay of lit canal houses with a brick arch bridge, a wild reach of overgrown stone towers, and glass skyscrapers at its head.',
    image: 'packs/canal-city/canal-city.webp',
    note: 'Five packs on one shared map. Build the canal and streets first; the towers, houses and skyline stand on its plots, with the canal running down the middle at X 0.',
    packs: [
      { file: 'packs/canal-city/canal-city-land.cubelight.json', title: 'Canal and streets', blurb: 'The canal end to end, the tree banks, the house quays, the wild north banks, the roads and every bridge', builds: 5, blocks: 18_617 },
      { file: 'packs/canal-city/canal-city-south-towers.cubelight.json', title: 'Brick and blackstone towers', blurb: 'Six towers on the south reach: red brick, dark blackstone with warm lit windows, and grey glass', builds: 6, blocks: 27_806 },
      { file: 'packs/canal-city/canal-city-canal-houses.cubelight.json', title: 'Canal houses', blurb: 'Sixteen lit canal houses with flower boxes in four terraces, and the lantern tower', builds: 5, blocks: 10_993 },
      { file: 'packs/canal-city/canal-city-overgrown.cubelight.json', title: 'Overgrown towers', blurb: 'Six mossy stone towers with vines, wooden balconies and trees on their roofs', builds: 6, blocks: 27_391 },
      { file: 'packs/canal-city/canal-city-skyline.cubelight.json', title: 'Skyline', blurb: 'Three glass skyscrapers at the head of the canal', builds: 3, blocks: 19_301 },
    ],
  },
  {
    id: 'neon-pyramid',
    title: 'Neon Pyramid City',
    tagline: 'A cyberpunk city inside a square wall: a black stepped pyramid ribbed with white light, dark towers with glowing windows, neon screens and helipads, a monorail down the canal into the pyramid’s gate, and a skyrail ring over the streets.',
    image: 'packs/neon-pyramid/neon-pyramid.webp',
    note: 'Four packs on one shared map. Lay the streets and canal first; the pyramid stands on the bare square in the middle and the tower blocks fill the squares the streets leave.',
    packs: [
      { file: 'packs/neon-pyramid/neon-pyramid-streets.cubelight.json', title: 'Streets and canal', blurb: 'The rim wall, every street and avenue, the canal and the monorail viaduct with its train', builds: 4, blocks: 14_773 },
      { file: 'packs/neon-pyramid/neon-pyramid-pyramid.cubelight.json', title: 'Pyramid and skyrail', blurb: 'The Neon Pyramid, 77 blocks tall, with its gate and spire, and the four sides of the skyrail ring', builds: 5, blocks: 19_398 },
      { file: 'packs/neon-pyramid/neon-pyramid-inner-towers.cubelight.json', title: 'Inner towers', blurb: 'Twelve blocks of the tallest towers round the plaza, with neon screens, helipads and two spires', builds: 12, blocks: 56_219 },
      { file: 'packs/neon-pyramid/neon-pyramid-outer-towers.cubelight.json', title: 'Outer towers', blurb: 'Twenty blocks of lower towers along the rim wall, with neon bands, helipads and four spires', builds: 20, blocks: 54_422 },
    ],
  },
];
