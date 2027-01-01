import { goal2, hints2, items2, notes2 } from './chapter2'
// Kapitel 1: Gespräche, Ziele und Notizbuch. Nur Daten und Regeln, keine Darstellung.
export type Who = 'mia' | 'mama' | 'brodersen' | 'jonas' | 'tobi' | 'fremd' | 'tobias' | 'karla' | 'ole' | 'luehrs' | 'hinnerk'
export type Line = readonly [Who, string]
export const NAMES: Record<Who, string> = { mia: 'Mia', mama: 'Mama', brodersen: 'Hafenmeister Brodersen', jonas: 'Jonas, im Funk', tobi: 'Tobi, im Funk', fremd: 'Unbekannte Stimme', tobias: 'Tobi', karla: 'Karla', ole: 'Ole', luehrs: 'Frau Lührs', hinnerk: 'Hinnerk' }
export const FLAGS = ['mama', 'sawBoat', 'locked', 'asked', 'shed', 'lamp', 'key', 'coil', 'contact', 'shadow', 'tobi', 'zettel', 'gap', 'bridge', 'panel', 'batt', 'cable', 'fDorf', 'fSteg', 'fBoot', 't1', 't2', 't3', 't4', 't5', 't6', 'secret', 'treff', 'karlaDabei', 'karte', 'oleDabei', 'stab', 'draht', 'roehre', 'kompass', 'antenne', 'pSteg', 'pMarkt', 'pBoot', 'artikel', 'ende2'] as const
export type Flag = (typeof FLAGS)[number]
export type Facts = Record<Flag, boolean> & { visits: number; sec: number; sec2: number }
export const fresh = (): Facts => ({ ...(Object.fromEntries(FLAGS.map((f) => [f, false])) as Record<Flag, boolean>), visits: 0, sec: 0, sec2: 0 })

export const TALK = {
  mamaFirst: [
    ['mama', 'Mia! Es wird gleich dunkel. Bleib bitte in der Nähe.'],
    ['mia', 'Hast du was von Jonas gehört?'],
    ['mama', 'Nein. Alle sagen, er ist abgehauen. Nach unserem Streit …'],
    ['mia', 'Jonas haut nicht ab. Und schon gar nicht ohne sein Funkgerät.'],
    ['mama', 'Das Ding rauscht seit der Sturmnacht. Nimm es ruhig mit.'],
    ['mama', 'Abends stand er immer in der Telefonzelle. Ich weiß bis heute nicht, wen er da angerufen hat.'],
  ],
  mamaLater: [['mama', 'Pass auf dich auf. Und sei vom Deich weg, bevor die Flut kommt.']],
  mamaEnd: [['mama', 'Du siehst aus, als hättest du ein Gespenst gesehen.'], ['mia', 'So was Ähnliches.']],
  brodersenFirst: [
    ['brodersen', 'Moin, Deern. Bei dem Nebel noch auf dem Rad?'],
    ['mia', 'Haben Sie Jonas gesehen?'],
    ['brodersen', 'Ihn nicht. Aber in der Sturmnacht war Licht im Watt. Mitten in der Ebbe, wo keiner was verloren hat.'],
    ['brodersen', 'Und am Deichtor spielt seitdem jeder Funk verrückt.'],
  ],
  brodersenAsk: [
    ['mia', 'Ich muss ins Steuerhaus vom blauen Kutter.'],
    ['brodersen', 'So, so. Den Schlüssel hab ich. Aber erst will ich meine Öllampe wieder.'],
    ['brodersen', 'Die hängt im Netzschuppen, links vom Steg. Seit dem Sturm klemmt da die Tür.'],
  ],
  brodersenWait: [['brodersen', 'Der Netzschuppen, links vom Steg. Mit Kraft geht die Tür nicht auf, das hab ich versucht.']],
  brodersenKey: [
    ['brodersen', 'Meine Lampe! Wie hast du denn die Tür aufgekriegt?'],
    ['mia', 'Von der anderen Seite.'],
    ['brodersen', 'Hm. Hier, der Schlüssel. Und die Lampe behältst du. Manchmal ist es klug, ein Licht stehen zu lassen und selbst woanders zu sein.'],
    ['brodersen', 'Noch was. In meinem Logbuch steht: Die erste Schüssel der Station zeigte immer aufs offene Meer. Keiner weiß, warum.'],
  ],
  brodersenLater: [['brodersen', 'Wenn das Wasser geht, geh nicht hinterher. Alte Hafenregel.']],
  jonasFirst: [
    ['jonas', 'Mia? … Ich höre dich kaum … hier ist alles leer. Das Wasser ist weg …'],
    ['mia', 'Jonas! Wo bist du?'],
    ['jonas', '… du brauchst eine stärkere Spule … auf dem blauen Kutter im Hafen …'],
  ],
  jonasClear: [
    ['jonas', 'Mia! Jetzt höre ich dich klar.'],
    ['mia', 'Wo steckst du?'],
    ['jonas', 'In der Horchstation hinterm Deich. Aber auf dieser Seite. Ich komme nicht raus.'],
    ['mia', 'Ich hole dich.'],
    ['jonas', 'Dann komm durchs Deichtor. Beim alten Ruderboot, auf 103,7, kannst du hinüber. Und sei leise.'],
  ],
  shadows: [
    ['jonas', 'Mia, halt an. Siehst du sie? Die Schatten.'],
    ['jonas', 'Sie sehen schlecht, aber Licht zieht sie an. Mach die Lampe aus und versteck dich im Schilf.'],
    ['jonas', 'Oder stell ein Licht irgendwo hin. Dann laufen sie zu dem.'],
  ],
  ending: [
    ['mia', 'Jonas! Die Rufanlage geht wieder! Ich bin am Tor!'],
    ['jonas', 'Der Riegel sitzt ganz oben. Den erreichst du nicht. Und das Schloss ist auf deiner Seite zu.'],
    ['mia', 'Dann finde ich jemanden, der klettern kann. Und jemanden für das Schloss.'],
    ['tobi', 'Äh … hallo? Hier ist Tobi. Ich hab alles mitgehört.'],
    ['tobi', 'Allein schaffst du das nie. Komm morgen zum Baumhaus. Ich bringe die anderen mit.'],
  ],
} satisfies Record<string, readonly Line[]>

export const tapes = (f: Facts) => (['t1', 't2', 't3', 't4', 't5', 't6'] as const).filter((t) => f[t]).length

/** Sagt nur, worum es geht. Wie es geht, verrät höchstens der Tipp im Buch. */
export function goal(f: Facts) {
  if (f.tobi) return goal2(f)
  if (f.contact) return f.panel ? 'Bring die Rufanlage am Stationstor zum Laufen.' : 'Finde Jonas in der Horchstation.'
  if (f.coil) return 'Funke von einem Ort mit freier Sicht zur Station.'
  if (f.lamp && !f.key) return 'Bring Brodersen seine Öllampe.'
  if (f.asked && !f.key) return 'Finde Brodersens Öllampe.'
  if (f.visits) return 'Hol die Spule vom blauen Kutter.'
  return f.mama ? 'Finde heraus, woher Jonas’ Stimme kommt.' : 'Sprich mit Mama.'
}
/** Zwei Tipps je Schritt: erst ein Schubs, dann die Lösung. */
export function hints(f: Facts): [string, string] {
  if (f.tobi) return hints2(f)
  if (f.contact) {
    if (f.panel) {
      if (f.batt && f.cable) return ['Mia hat beide Teile.', 'Geh im Drüben zurück zum Tor der Horchstation.']
      return ['Im Vorland im Drüben liegt allerlei Strandgut.', `${f.batt ? '' : 'Die Batterie steckt im Treibholz oberhalb des Weges. '}${f.cable ? '' : 'Das Kabel liegt ganz rechts unten hinter dem Schilf.'}`.trim()]
    }
    return ['Das Deichtor ist jetzt offen. Jonas ist aber auf der anderen Seite.', 'Wechsle beim Ruderboot im Vorland auf 103,7 ins Drüben und schleich nach rechts zum Tor.']
  }
  if (f.coil) return ['Vom Wasser aus sieht man die Station am besten.', 'Fahr ans äußerste Ende des Stegs und funke auf 98,2.']
  if (f.key) return ['Jetzt passt der Schlüssel zum Steuerhaus.', 'Geh im Drüben über die Laufbrücke auf den Kutter.']
  if (f.lamp) return ['Brodersen steht vor der Kneipe im Hafen.', 'Sprich in der normalen Welt noch einmal mit ihm.']
  if (f.shed) return ['Was drüben offen ist, ist auch hier offen.', 'Wechsle zurück und öffne den Netzschuppen links vom Steg.']
  if (f.asked) return ['Die Tür des Netzschuppens klemmt. Aber gilt das für beide Dörfer?', 'Öffne den Netzschuppen im Drüben.']
  if (f.locked) return ['Auf dem Schild stand, wem der Schlüssel gehört.', 'Sprich in der normalen Welt mit Hafenmeister Brodersen.']
  if (f.bridge) return ['Die Laufbrücke liegt. Auch im Drüben.', 'Geh im Drüben auf den Steg und neben dem Kutter auf „Umsehen“.']
  if (f.gap) return ['Mia braucht etwas, worüber sie laufen kann. Was im Hafen kann schwere Dinge heben?', 'Bediene den Kran ganz links im Hafen in der normalen Welt. Erst die Laufbrücke an Raste 6 holen, dann an Raste 4 absetzen.']
  if (f.visits) return ['Im Hafen im Drüben ist kein Wasser.', 'Fahr im Drüben zum Hafen, auf den Steg und sieh dich neben dem blauen Kutter um.']
  if (f.mama) return f.zettel ? ['Der Zettel nennt Ort, Zahl und Zeit.', 'Fahr zum Deichtor zwischen den Häusern, stell 94,5 ein und warte auf Ebbe.'] : ['Mama hat erwähnt, wo Jonas abends immer stand.', 'Sieh in der gelben Telefonzelle nach.']
  return ['Mama macht sich Sorgen.', 'Sie steht vor dem Reetdachhaus. Fahr hin und tippe auf „Reden“.']
}
export function items(f: Facts): [string, string][] {
  const list: [string, string][] = [['Jonas’ Funkgerät', f.coil ? 'Mit der neuen Spule reicht es bis zur Horchstation.' : 'Rauscht seit der Sturmnacht.']]
  if (f.lamp) list.push(['Öllampe', f.key ? 'Brodersen hat sie Mia geschenkt. Lockt Schatten an.' : 'Gehört Hafenmeister Brodersen.'])
  if (f.key) list.push(['Kutterschlüssel', 'Für das Steuerhaus des blauen Kutters.'])
  if (f.coil) list.push(['Funkspule', 'Vom blauen Kutter, aus dem Drüben.'])
  if (f.batt && !f.tobi) list.push(['Batterie', 'Summt noch. Für die Rufanlage.'])
  if (f.cable && !f.tobi) list.push(['Kabel', 'Für die Rufanlage.'])
  return [...list, ...items2(f)]
}
export function notes(f: Facts): [string, string][] {
  const all: [boolean, string, string][] = [
    [f.mama, 'Jonas ist weg', 'Alle glauben, er ist nach dem Streit abgehauen. Aber sein Funkgerät hat er dagelassen.'],
    [f.zettel, 'Zettel in der Telefonzelle', '„Deichtor, 94,5. Nur bei Ebbe!“'],
    [f.visits > 0, 'Das Drüben', 'Dasselbe Dorf, nur leer und grau. Es geht nur bei Ebbe hinüber. Kommt die Flut, ist Mia wieder zurück.'],
    [f.visits > 0, 'Die Spule', 'Jonas: „Auf dem blauen Kutter im Hafen.“ Im Drüben liegt der Hafen trocken.'],
    [f.gap, 'Kreide an der Bordwand', '„Stegende, 98,2.“ Zwischen Steg und Kutter ist der Schlick zu weich zum Laufen.'],
    [f.bridge, 'Die Laufbrücke', 'Mia hat sie mit dem Kran an den Kutter gelegt. Was hier bewegt wird, bewegt sich auch drüben.'],
    [f.locked, 'Das Steuerhaus', 'Abgeschlossen. Am Schloss hängt ein Schild: Hafenmeister.'],
    [f.asked, 'Brodersens Öllampe', 'Sie hängt im Netzschuppen. Die Tür klemmt, mit Kraft geht sie nicht auf.'],
    [f.shed, 'Zwei Dörfer, ein Schloss', 'Was Mia auf einer Seite öffnet, ist auch auf der anderen offen.'],
    [f.key, 'Aus dem Logbuch', 'In der Sturmnacht war Licht im Watt. Die erste Schüssel der Station zeigte immer aufs offene Meer.'],
    [f.contact, 'Jonas lebt', 'Er sitzt in der Horchstation fest, auf der anderen Seite. Beim Ruderboot im Vorland: 103,7.'],
    [f.panel, 'Die Rufanlage', 'Tot. Es fehlen Strom und ein Stück Kabel.'],
    [f.shadow, 'Die Schatten', 'Sie sehen schlecht, aber Licht zieht sie an. Lampe aus, ins Schilf, oder die Öllampe als Köder abstellen.'],
    [f.tobi, 'Nicht allein', 'Der Riegel ist zu hoch, das Schloss ist zu. Tobi bringt die anderen zum Baumhaus.'],
    [f.secret, 'Die zweite Stimme', 'Unter Jonas’ Aufnahmen funkt jemand aus Deichhaven. Im Herbst 1957.'],
  ]
  return [...all.filter(([on]) => on).map(([, a, b]) => [a, b] as [string, string]), ...notes2(f)]
}
