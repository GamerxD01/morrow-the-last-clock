// Shared input state written by keyboard + touch joystick, read inside the render loop.
export const input = { x: 0, y: 0, sprint: false, keys: new Set<string>() }

export function bindKeyboard() {
  const down = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement
    if (t?.tagName === 'TEXTAREA' || t?.tagName === 'INPUT') return
    const k = e.key.toLowerCase()
    input.keys.add(k)
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
  }
  const up = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase())
  const blur = () => input.keys.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
}

export function readMove() {
  const k = input.keys
  let x = input.x, y = input.y
  if (k.has('a') || k.has('arrowleft')) x -= 1
  if (k.has('d') || k.has('arrowright')) x += 1
  if (k.has('w') || k.has('arrowup')) y -= 1
  if (k.has('s') || k.has('arrowdown')) y += 1
  const len = Math.hypot(x, y)
  if (len > 1) { x /= len; y /= len }
  return { x, y, sprint: input.sprint || k.has('shift') || k.has(' ') }
}
