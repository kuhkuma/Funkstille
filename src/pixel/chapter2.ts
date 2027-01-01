// Kapitel 2 – Die Freunde: Figuren, Gespräche, Ziele und Rätselregeln. Nur Daten und Regeln.
import type { Facts, Line } from './story'

export type Hero = 'mia' | 'tobi' | 'karla' | 'ole'
export const HEROES: { id: Hero; name: string; can: string; free: (f: Facts) => boolean }[] = [
  { id: 'mia', name: 'Mia', can: 'Kennt das Drüben am besten.', free: () => true },
  { id: 'tobi', name: 'Tobi', can: 'Repariert, was kaputt ist.', free: (f) => f.treff },
  { id: 'karla', name: 'Karla', can: 'Klettert überall hoch.', free: (f) => f.karlaDabei },
  { id: 'ole', name: 'Ole', can: 'Findet, was andere übersehen.', free: (f) => f.oleDabei },
]
/** Wo die Kinder im Krähenholz stehen. */
export const CAMP: Record<Hero, { x: number; y: number }> = { mia: { x: 1010, y: 648 }, tobi: { x: 1140, y: 676 }, karla: { x: 1275, y: 646 }, ole: { x: 1395, y: 682 } }
export const DIG = { x: 330, y: 700 }

export const SAY = {
  treff: [
    ['tobias', 'Da bist du ja! Ich hab den anderen alles erzählt.'],
    ['karla', 'Ein zweites Dorf ohne Wasser. Klar. Und ich bin der Klabautermann.'],
    ['mia', 'Es stimmt. Jonas sitzt dort fest.'],
    ['karla', 'Ich glaube das, wenn ich es sehe.'],
    ['ole', '… Meine Karte ist weg. Der Wind hat sie mitgenommen. Auf dem Marktplatz.'],
    ['tobias', 'Ich könnte eine Richtantenne bauen. Damit finden wir heraus, wo die Töne wirklich herkommen. Mir fehlen nur die Teile.'],
    ['tobias', 'Stab, Draht, eine Röhre und ein Kompass. Und jeder kriegt ein Funkgerät, dann können wir uns abwechseln.'],
  ],
  beweis: [
    ['karla', 'Wo … wo sind denn alle?'],
    ['mia', 'Hier ist niemand. Nur wir.'],
    ['karla', 'Gut. Ich nehme alles zurück. Was brauchst du? Ich klettere, wohin du willst.'],
  ],
  karte: [
    ['mia', 'Ole, schau mal.'],
    ['ole', 'Meine Karte! Alles noch drauf.'],
    ['ole', 'Da ist ein Kreuz, beim Fahrradständer. Das hat Jonas gemalt. Nicht ich.'],
    ['karla', 'Dann fang mal an zu graben, Ole.'],
  ],
  bauen: [
    ['tobias', 'Stab, Draht, Röhre, Kompass. Gebt mir eine Minute.'],
    ['tobias', 'Fertig! Wir peilen von drei Stellen: vom Kirchturm, vom Stegende und vom Ruderboot im Vorland.'],
    ['ole', 'Und ich zeichne die Linien ein. Wo sie sich treffen, da ist es.'],
  ],
  hinnerk: [
    ['hinnerk', 'Draht? Hab ich massig. Aber mein Radio ist hin, und ohne Seewetterbericht gibt es nix.'],
    ['mia', 'Das ist etwas für Tobi.'],
  ],
  hinnerkDank: [
    ['hinnerk', 'Hör sich das einer an. Windstärke vier aus West. Hier, die Rolle Draht gehört euch.'],
    ['hinnerk', 'Komisch nur. Nachts um zehn nach drei pfeift das Ding immer. Vier Töne.'],
  ],
  luehrs: [
    ['luehrs', 'Ach, Mia. Gibt es etwas Neues von Jonas?'],
    ['mia', 'Haben Sie etwas über die Horchstation? Von früher?'],
    ['luehrs', 'Jonas hat genau dasselbe gefragt. Hier: ein Zeitungsausschnitt, Oktober 1957.'],
    ['luehrs', '„Mädchen vermisst. Wiebke Harms, 11, zuletzt gesehen am Pfahlkreis im Watt.“ Man hat sie nie gefunden.'],
  ],
  finale: [
    ['ole', 'Alle drei Linien treffen sich. Am Pfahlkreis. Mitten im Watt.'],
    ['tobias', 'Seid mal still. Die Antenne empfängt etwas.'],
    ['fremd', '… hallo? … Hier ist Wiebke … ist da jemand?'],
    ['karla', 'Wer ist Wiebke?'],
    ['mia', 'Wiebke! Hier ist Mia. Welches Jahr habt ihr?'],
    ['fremd', '… was für eine komische Frage … 1957 … bei mir ist ein Junge. Er sagt, er heißt Jonas …'],
  ],
} satisfies Record<string, readonly Line[]>

/** Gespräch unter vier Augen: Wer gerade fährt, spricht auch. */
export const asHero = (talk: readonly Line[], hero: Hero): Line[] => talk.map(([who, text]) => [who === 'mia' ? (hero === 'tobi' ? 'tobias' : hero) : who, text.replace(/\bMia\b/g, HEROES.find((h) => h.id === hero)!.name)] as const)

export const partsDone = (f: Facts) => f.stab && f.draht && f.roehre && f.kompass
export const bearingsDone = (f: Facts) => f.pSteg && f.pMarkt && f.pBoot
/** Wollen die Kinder am Baumhaus gerade etwas Wichtiges sagen? */
export const campNews = (f: Facts) => f.tobi && (!f.treff || (f.karte && !f.oleDabei) || (partsDone(f) && !f.antenne) || (bearingsDone(f) && !f.ende2))

export function goal2(f: Facts) {
  if (f.ende2) return 'Kapitel 2 geschafft. Fortsetzung folgt.'
  if (!f.treff) return 'Triff Tobi am Baumhaus.'
  if (bearingsDone(f)) return 'Zeig Ole die drei Peilungen.'
  if (f.antenne) return `Peile von drei Stellen. (${[f.pSteg, f.pMarkt, f.pBoot].filter(Boolean).length} von 3)`
  if (!f.karlaDabei) return 'Überzeuge Karla vom Drüben.'
  if (!f.oleDabei) return f.karte ? 'Bring Ole seine Karte.' : 'Finde Oles Karte.'
  return partsDone(f) ? 'Bring Tobi die vier Teile.' : `Sammle die Teile für die Antenne. (${[f.stab, f.draht, f.roehre, f.kompass].filter(Boolean).length} von 4)`
}
export function hints2(f: Facts): [string, string] {
  if (f.ende2) return ['Mehr gibt es in Kapitel 2 nicht zu tun.', 'Vielleicht fehlen noch Funkspuren aus Kapitel 1?']
  if (!f.treff) return ['Das Baumhaus steht im Krähenholz.', 'Fahr im Dorf den Weg nach unten und sprich am Lagerplatz mit den anderen.']
  if (bearingsDone(f)) return ['Ole hat die Karte.', 'Fahr zum Baumhaus und sprich mit den anderen.']
  if (f.antenne) return ['Tobi hat drei Stellen genannt: Kirchturm, Stegende, Ruderboot.', `${f.pMarkt ? '' : 'Auf den Kirchturm kommt nur Karla. '}${f.pSteg ? '' : 'Am Stegende peilst du Richtung Nordwest. '}${f.pBoot ? '' : 'Am Ruderboot im Vorland peilst du Richtung Ostnordost.'}`.trim()]
  if (!f.karlaDabei) return ['Karla glaubt nur, was sie sieht.', 'Wechsle an einem Funkort ins Drüben, zum Beispiel am Deichtor auf 94,5.']
  if (!f.oleDabei) return f.karte ? ['Ole wartet im Krähenholz.', 'Sprich am Baumhaus mit ihm.'] : ['Die Karte flog über den Marktplatz. Papier bleibt gern oben hängen.', 'Sie liegt auf dem Wartehäuschen. Wechsle zu Karla und klettere hinauf.']
  if (partsDone(f)) return ['Tobi hat jetzt alles, was er braucht.', 'Fahr zum Baumhaus und sprich mit den anderen.']
  const left = [
    f.stab ? '' : 'Stab: Karla klettert auf dem Schrottplatz zur Antenne unten rechts.', f.draht ? '' : 'Draht: Tobi repariert Hinnerks Radio im Schuppen.',
    f.roehre ? '' : 'Röhre: Tobi baut sie im Drüben aus dem flimmernden Fernseher.', f.kompass ? '' : 'Kompass: Ole gräbt im Krähenholz beim Fahrradständer.',
  ].filter(Boolean)
  return ['Drei Teile gibt es auf dem Schrottplatz, eines liegt im Krähenholz. Nicht jeder kann alles.', left.join(' ')]
}
export function items2(f: Facts): [string, string][] {
  if (!f.treff) return []
  const all: [boolean, string, string][] = [
    [f.karte && !f.oleDabei, 'Oles Karte', 'Etwas zerknittert, aber heil.'],
    [f.stab && !f.antenne, 'Antennenstab', 'Vom höchsten Mast auf dem Schrottplatz.'],
    [f.draht && !f.antenne, 'Rolle Draht', 'Von Hinnerk, im Tausch gegen den Seewetterbericht.'],
    [f.roehre && !f.antenne, 'Glimmende Röhre', 'Leuchtet ganz ohne Strom.'],
    [f.kompass && !f.antenne, 'Jonas’ Kompass', 'Die Nadel zeigt nicht nach Norden. Sie zeigt aufs Watt.'],
    [f.antenne, 'Richtantenne', 'Tobis Meisterwerk. Zeigt, woher ein Signal kommt.'],
  ]
  return all.filter(([on]) => on).map(([, a, b]) => [a, b])
}
export function notes2(f: Facts): [string, string][] {
  const all: [boolean, string, string][] = [
    [f.treff, 'Die Bande', 'Alle haben jetzt ein Funkgerät. Über das Bild unter dem Buch wechselst du die Figur. Tobi repariert, Karla klettert, Ole findet Verstecktes.'],
    [f.oleDabei, 'Das Kreuz auf der Karte', 'Jonas hat es gemalt, beim Fahrradständer im Krähenholz.'],
    [f.draht, 'Vier Töne', 'Auch Hinnerks Radio pfeift nachts um zehn nach drei.'],
    [f.artikel, 'Oktober 1957', 'Wiebke Harms, 11, zuletzt gesehen am Pfahlkreis im Watt. Sie wurde nie gefunden.'],
    [f.pMarkt, 'Peilung Kirchturm', 'Nordost, 41 Grad.'], [f.pSteg, 'Peilung Stegende', 'Nordwest, 337 Grad.'], [f.pBoot, 'Peilung Ruderboot', 'Ostnordost, 68 Grad.'],
    [f.ende2, 'Wiebke', 'Sie funkt aus dem Herbst 1957. Und Jonas ist bei ihr.'],
  ]
  return all.filter(([on]) => on).map(([, a, b]) => [a, b])
}

// ---------- Karte und Peilung: Die Richtungen ergeben sich aus Oles Karte. ----------
export const TARGET = [200, 30] as const
export const POSTS = { pSteg: { at: [250, 150], name: 'Steg' }, pMarkt: { at: [60, 190], name: 'Kirche' }, pBoot: { at: [100, 70], name: 'Boot' } } as const
export type Post = keyof typeof POSTS
/** Falsche Orte liegen je auf genau einer Linie, nur der Pfahlkreis auf allen dreien. */
export const MARKS = [{ name: 'Sandbank', at: [150, 50] }, { name: 'Wrack', at: [150, 87] }, { name: 'Leuchtturm', at: [225, 90] }, { name: 'Pfahlkreis', at: [200, 30] }] as const
export const bearing = (p: Post) => { const [x, y] = POSTS[p].at; return Math.round(((Math.atan2(TARGET[0] - x, y - TARGET[1]) * 180) / Math.PI + 360) % 360) }
export const offBy = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) }

// ---------- Radio: Jeder Tipp schaltet die Röhre und ihre Nachbarn um. Alle fünf müssen glühen. ----------
export const press = (t: boolean[], i: number) => t.map((on, k) => (Math.abs(k - i) <= 1 ? !on : on))
export const tubesStart = () => [0, 1, 3].reduce(press, [true, true, true, true, true])
