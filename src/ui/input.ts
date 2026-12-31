export type Action = 'act' | 'bike' | 'lamp' | 'radio' | 'book' | 'map' | 'menu' | 'char' | 'lure' | 'tuneUp' | 'tuneDown'

/** Tastatur, Maus und Touch. Der Knüppel erscheint dort, wo der linke Daumen aufsetzt. */
export function createInput(root: HTMLElement, stickEl: HTMLElement, knobEl: HTMLElement) {
  const move = { x: 0, y: 0 }
  const keys = new Set<string>()
  const listeners: ((a: Action) => boolean | void)[] = []
  let zoom = 1
  let enabled = true
  // Ein Zuhörer, der `true` liefert, hat die Eingabe verbraucht.
  const fire = (a: Action) => {
    for (const l of listeners) if (l(a) === true) return
  }
  const map: Record<string, Action> = {
    KeyE: 'act', Enter: 'act', Space: 'bike', KeyB: 'bike', KeyF: 'lamp', KeyR: 'radio', KeyN: 'book', KeyM: 'map',
    Escape: 'menu', Tab: 'char', KeyQ: 'lure', KeyC: 'tuneUp', KeyY: 'tuneDown', KeyZ: 'tuneDown',
  }
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return
    keys.add(e.code)
    const a = map[e.code]
    if (a && (!e.repeat || a.startsWith('tune'))) {
      e.preventDefault()
      fire(a)
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())
  addEventListener('wheel', (e) => (zoom = Math.min(1.8, Math.max(0.55, zoom * (e.deltaY > 0 ? 1.08 : 0.93)))), { passive: true })

  // Touch: linke Bildhälfte = Knüppel, zwei Finger = Zoom.
  let stickId = -1,
    ox = 0,
    oy = 0
  const touch = { x: 0, y: 0 }
  let pinch = 0
  const pointers = new Map<number, { x: number; y: number }>()
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      pinch = Math.hypot(a.x - b.x, a.y - b.y)
    }
    if (stickId < 0 && e.clientX < innerWidth * 0.5 && pointers.size === 1) {
      stickId = e.pointerId
      ox = e.clientX
      oy = e.clientY
      stickEl.style.display = 'block'
      stickEl.style.left = ox + 'px'
      stickEl.style.top = oy + 'px'
      knobEl.style.transform = 'translate(-50%,-50%)'
    }
  })
  root.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    p.x = e.clientX
    p.y = e.clientY
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      zoom = Math.min(1.8, Math.max(0.55, (zoom * pinch) / d))
      pinch = d
      touch.x = touch.y = 0
      return
    }
    if (e.pointerId !== stickId) return
    let dx = e.clientX - ox,
      dy = e.clientY - oy
    const len = Math.hypot(dx, dy),
      max = 52
    if (len > max) {
      dx *= max / len
      dy *= max / len
    }
    touch.x = dx / max
    touch.y = dy / max
    knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`
  })
  const end = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    if (pointers.size < 2) pinch = 0
    if (e.pointerId === stickId) {
      stickId = -1
      touch.x = touch.y = 0
      stickEl.style.display = 'none'
    }
  }
  root.addEventListener('pointerup', end)
  root.addEventListener('pointercancel', end)
  root.addEventListener('contextmenu', (e) => e.preventDefault())

  return {
    on: (l: (a: Action) => boolean | void) => void listeners.push(l),
    fire,
    get zoom() {
      return zoom
    },
    set enabled(v: boolean) {
      enabled = v
      if (!v) touch.x = touch.y = 0
    },
    /** Bewegungswunsch, Länge höchstens 1. x = Osten, y = Süden. */
    read() {
      if (!enabled) return (move.x = move.y = 0), move
      let x = touch.x,
        y = touch.y
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1
      const len = Math.hypot(x, y)
      if (len > 1) {
        x /= len
        y /= len
      }
      move.x = Math.abs(x) < 0.12 && Math.abs(y) < 0.12 ? 0 : x
      move.y = Math.abs(x) < 0.12 && Math.abs(y) < 0.12 ? 0 : y
      return move
    },
  }
}
export type Input = ReturnType<typeof createInput>
