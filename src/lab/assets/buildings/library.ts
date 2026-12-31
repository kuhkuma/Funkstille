import { kinds, random, type BuildingRecipe, type Kind } from '../../core/contracts'
type Range = [number, number]
type Limits = { width: Range; depth: Range; floors: Range }
export function limits(kind: Kind): Limits {
  if (kind === 'tower') return { width: [4, 5], depth: [4, 5], floors: [2, 3] }
  return {
    width: [5, 8],
    depth: [5, 8],
    floors: kind === 'barn' || kind === 'boathouse' ? [1, 1] : [1, 2],
  }
}

export const palettes = {
  falun: [0xb34030, 0x823027, 0x344452, 0x53626b, 0x305764],
  fjord: [0x427985, 0x2d5664, 0xad4932, 0xcc633b, 0xa44024],
  ochre: [0xe2a447, 0xb87d39, 0x38485a, 0x516374, 0x416864],
  shell: [0xffe6b9, 0xd7b889, 0xb24a34, 0xd26c4b, 0x346159],
  sage: [0x7d9d78, 0x597c60, 0x46525b, 0x596672, 0x8e4130],
  spruce: [0x315e5c, 0x234440, 0x633f3a, 0x86544a, 0xbf6834],
  mist: [0xb2cddd, 0x829eaa, 0x304355, 0x52667c, 0x1f595b],
  plum: [0x854257, 0x683041, 0x303744, 0x525a65, 0xe7ae4c],
  lime: [0xfaf0d9, 0xcabda8, 0x36817a, 0x5ca495, 0x913d38],
  clay: [0xba6046, 0x8e4731, 0x39464c, 0x57646d, 0x1e5259],
} as const
export const paletteNames: Record<keyof typeof palettes, string> = {
  falun: 'Falunrot',
  fjord: 'Fjord',
  ochre: 'Ocker',
  shell: 'Muschel',
  sage: 'Salbei',
  spruce: 'Fichte',
  mist: 'Nebelblau',
  plum: 'Pflaume',
  lime: 'Kalkweiß',
  clay: 'Terrakotta',
}
export const titles: Record<Kind, string> = {
  fisher: 'Fischerhaus',
  cottage: 'Wohnhaus',
  cafe: 'Café',
  barn: 'Scheune',
  workshop: 'Werkstatt',
  warehouse: 'Lagerhaus',
  tower: 'Aussichtsturm',
  boathouse: 'Bootshaus',
  bakery: 'Bäckerei',
  post: 'Postamt',
  inn: 'Gasthaus',
  florist: 'Blumenladen',
  bookshop: 'Buchhandlung',
  apothecary: 'Apotheke',
  chapel: 'Kapelle',
  station: 'Bahnhof',
  mill: 'Windmühle',
  school: 'Schule',
  firehouse: 'Feuerwache',
  townhall: 'Rathaus',
}
const styles: Record<Kind, (keyof typeof palettes)[]> = {
  fisher: ['falun', 'fjord', 'spruce'],
  cottage: ['shell', 'ochre', 'sage'],
  cafe: ['ochre', 'sage', 'shell'],
  barn: ['falun', 'ochre', 'spruce'],
  workshop: ['fjord', 'falun', 'sage'],
  warehouse: ['spruce', 'shell', 'falun'],
  tower: ['shell', 'falun', 'fjord'],
  boathouse: ['falun', 'fjord', 'ochre'],
  bakery: ['shell', 'ochre', 'plum'],
  post: ['ochre', 'clay', 'mist'],
  inn: ['shell', 'falun', 'spruce'],
  florist: ['sage', 'lime', 'plum'],
  bookshop: ['plum', 'fjord', 'ochre'],
  apothecary: ['lime', 'spruce', 'sage'],
  chapel: ['lime', 'shell', 'mist'],
  station: ['clay', 'ochre', 'shell'],
  mill: ['shell', 'falun', 'sage'],
  school: ['ochre', 'falun', 'clay'],
  firehouse: ['falun', 'clay', 'plum'],
  townhall: ['mist', 'shell', 'clay'],
}

export function makeRecipe(archetype: Kind, seed: number, variant: 0 | 1 | 2 = 0): BuildingRecipe {
  const rng = random(seed ^ 0x2ac7234)
  const { width, depth, floors } = limits(archetype)
  const dimension = ([a, b]: Range) => Math.min(b, Math.round((a + 0.8 + rng() * 1.75) * 10) / 10)
  const levels =
    archetype === 'tower'
      ? 3
      : ['townhall', 'school', 'inn', 'mill', 'firehouse', 'cafe'].includes(archetype) ||
          archetype === 'warehouse' ||
          (archetype === 'fisher' ? variant === 1 : rng() > 0.57)
        ? 2
        : 1
  const recipe: BuildingRecipe = {
    schemaVersion: 2,
    ...legacyComponents(archetype, variant),
    ...design(archetype, variant),
    archetype,
    seed,
    width: dimension(width),
    depth: dimension(depth),
    floors: Math.min(levels, floors[1]),
    variant,
    palette: styles[archetype][variant],
  }
  validateBuilding(recipe)
  return recipe
}

type Components = Pick<BuildingRecipe, 'facade' | 'windows' | 'extension' | 'roof' | 'roofPitch'>
function legacyComponents(kind: Kind, index: number): Components {
  const pitch =
    kind === 'boathouse' ? [32, 30, 36] : kind === 'workshop' ? [30, 36, 32] : [39, 33, 44]
  return {
    facade: 'boards',
    windows: 'cross',
    extension: 'none',
    roof: kind === 'tower' ? 'pyramid' : kind === 'barn' ? 'gambrel' : 'gable',
    roofPitch: pitch[index],
  }
}
function design(kind: Kind, variant: number): Partial<Components> {
  const style: Partial<Components> = {}
  if (['mill', 'inn', 'bookshop'].includes(kind)) style.facade = 'timber'
  if (['chapel', 'townhall', 'apothecary', 'florist'].includes(kind)) style.facade = 'plaster'
  if (['station', 'firehouse', 'school'].includes(kind)) style.facade = 'brick'
  if (['inn', 'mill'].includes(kind)) style.roof = 'gambrel'
  if (variant === 1) {
    style.facade = style.facade === 'timber' ? 'boards' : 'timber'
    style.extension = 'canopy'
    style.windows = 'grid'
  } else if (variant === 2) {
    style.facade = style.facade === 'plaster' ? 'brick' : 'plaster'
    style.extension = 'porch'
    style.windows = 'plain'
  }
  return style
}
export const originalKinds = [
  'fisher',
  'cottage',
  'cafe',
  'barn',
  'workshop',
  'warehouse',
  'tower',
  'boathouse',
]
const keys = [
  'schemaVersion',
  'archetype',
  'seed',
  'width',
  'depth',
  'floors',
  'variant',
  'palette',
  'roofPitch',
]
const allKeys = [...keys, 'roof', 'facade', 'windows', 'extension']
export function validateBuilding(r: BuildingRecipe): void {
  if (r?.schemaVersion !== 2) throw Error('Unbekannte BuildingRecipe-Version')
  if (Object.keys(r).some((k) => !allKeys.includes(k)))
    throw Error('Unbekanntes Feld im Hausrezept')
  if (
    !kinds.includes(r.archetype) ||
    !Number.isSafeInteger(r.seed) ||
    r.seed < 0 ||
    r.seed > 0xffffffff ||
    ![0, 1, 2].includes(r.variant) ||
    typeof r.palette !== 'string' ||
    !Object.hasOwn(palettes, r.palette)
  )
    throw Error('Ungültiger Gebäudetyp, Stil oder Seed')
  const ranges = limits(r.archetype)
  for (const key of ['width', 'depth', 'floors'] as const) {
    const [a, b] = ranges[key]
    if (!Number.isFinite(r[key]) || r[key] < a || r[key] > b)
      throw Error('Gebäudemaße außerhalb der zulässigen Grenzen')
  }
  if (
    !Number.isInteger(r.floors) ||
    !Number.isFinite(r.roofPitch) ||
    r.roofPitch < 30 ||
    r.roofPitch > 48
  )
    throw Error('Ungültige Etagenzahl oder Dachneigung')
  if (
    !(r.archetype === 'tower' ? ['pyramid'] : ['gable', 'gambrel']).includes(r.roof) ||
    !['boards', 'timber', 'plaster', 'brick'].includes(r.facade) ||
    !['grid', 'cross', 'plain'].includes(r.windows) ||
    !['none', 'canopy', 'porch'].includes(r.extension)
  )
    throw Error('Ungültige Kombination von Bauteilen')
}
export function encodeRecipe(recipe: BuildingRecipe) {
  validateBuilding(recipe)
  return JSON.stringify(recipe, allKeys, 2)
}
export function decodeRecipe(text: string): BuildingRecipe {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > 16384)
    throw Error('Rezept zu groß. Maximal 16 KiB erlaubt.')
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw Error('Keine gültige JSON-Datei')
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Hausrezept erwartet')
  const record = raw as Record<string, unknown>
  if (record.schemaVersion === 1) {
    if (
      Object.keys(record).some((k) => !keys.includes(k)) ||
      !originalKinds.includes(record.archetype as string) ||
      ![0, 1, 2].includes(record.variant as number)
    )
      throw Error('Ungültiges Rezept aus v0.1')
    raw = {
      ...legacyComponents(record.archetype as Kind, record.variant as number),
      ...record,
      schemaVersion: 2,
    }
  }
  const recipe = raw as BuildingRecipe
  validateBuilding(recipe)
  return recipe
}
