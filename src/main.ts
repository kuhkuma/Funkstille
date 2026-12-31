import { startGame } from './core/game'

const game = startGame(document.getElementById('c') as HTMLCanvasElement)
;(window as any).funkstille = game
