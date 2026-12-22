// Fire-and-forget visual effects, written by game logic and read by the render loop.
export const fx = { shake: 0, burst: null as null | { color: string; at: number } }
export const shake = (s: number) => { fx.shake = Math.max(fx.shake, s) }
export const burst = (color: string) => { fx.burst = { color, at: performance.now() } }
