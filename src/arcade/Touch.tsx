import { useRef, useState } from 'react'
import { Zap } from 'lucide-react'
import { input } from './input'

export function TouchControls({ stickOnly = false }: { stickOnly?: boolean } = {}) {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0, on: false })
  const move = (e: React.PointerEvent) => {
    if (!base.current) return
    const r = base.current.getBoundingClientRect()
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    const l = Math.hypot(x, y)
    if (l > 1) { x /= l; y /= l }
    input.x = x; input.y = y
    setKnob({ x, y, on: true })
  }
  const end = () => { input.x = 0; input.y = 0; setKnob({ x: 0, y: 0, on: false }) }
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5 md:hidden">
      <div ref={base} onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => knob.on && move(e)} onPointerUp={end} onPointerCancel={end}
        className="relative h-32 w-32 touch-none rounded-full border-2 border-ink bg-paper/70">
        <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2 border-ink bg-marigold" style={{ transform: `translate(calc(-50% + ${knob.x * 40}px), calc(-50% + ${knob.y * 40}px))` }} />
      </div>
      {!stickOnly && <div className="flex items-end gap-3">
      <button onPointerDown={() => { (input as { attack?: boolean }).attack = true }}
        className="grid h-20 w-20 touch-none place-items-center rounded-full border-2 border-ink bg-marigold font-mono text-xs font-bold text-ink shadow-[3px_3px_0_#17181c] active:scale-95">⚔<br />HIT</button>
      <button onPointerDown={() => { input.sprint = true }} onPointerUp={() => { input.sprint = false }} onPointerCancel={() => { input.sprint = false }}
        className="grid h-20 w-20 touch-none place-items-center rounded-full border-2 border-ink bg-danger font-mono text-xs font-bold text-paper shadow-[3px_3px_0_#17181c] active:scale-95">
        <Zap size={18} />LARP
      </button>
      </div>}
    </div>
  )
}
