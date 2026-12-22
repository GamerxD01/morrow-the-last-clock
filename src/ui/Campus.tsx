import { useCallback, useEffect, useRef } from 'react'
import type { Place } from '../game/types'

export const W = 1000
export const H = 620

export const BUILDINGS: Record<Place, { x: number; y: number; w: number; h: number; door: [number, number]; name: string; sub: string }> = {
  hostel: { x: 60, y: 50, w: 270, h: 175, door: [195, 250], name: 'Hostel H4', sub: 'laptop · inbox · bed' },
  cell: { x: 670, y: 50, w: 270, h: 175, door: [805, 250], name: 'Placement Cell', sub: 'interviews' },
  chai: { x: 70, y: 405, w: 220, h: 140, door: [180, 382], name: 'Chai Tapri', sub: 'chai · Rohan bhaiya' },
  library: { x: 690, y: 395, w: 250, h: 160, door: [815, 372], name: 'Library', sub: 'take-homes' },
}

const R = 14
const blocked = (x: number, y: number) =>
  x < 20 || y < 20 || x > W - 20 || y > H - 20 ||
  Object.values(BUILDINGS).some((b) => x > b.x - R && x < b.x + b.w + R && y > b.y - R && y < b.y + b.h + R) ||
  (Math.hypot(x - 500, y - 315) < 52 + R)

export function Campus({ onEnter, onNear, paused, hour }: { onEnter: (p: Place) => void; onNear: (p: Place | null) => void; paused: boolean; hour: number }) {
  const pos = useRef({ x: 500, y: 410 })
  const target = useRef<{ x: number; y: number; place?: Place } | null>(null)
  const keys = useRef(new Set<string>())
  const playerEl = useRef<HTMLDivElement>(null)
  const boxEl = useRef<HTMLDivElement>(null)
  const nearRef = useRef<Place | null>(null)
  const facing = useRef(1)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const enterNear = useCallback(() => { if (nearRef.current && !pausedRef.current) onEnter(nearRef.current) }, [onEnter])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return
      const k = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.current.add(k); target.current = null; e.preventDefault() }
      if ((k === 'e' || k === 'enter' || k === ' ') && !pausedRef.current) { enterNear(); e.preventDefault() }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [enterNear])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let bob = 0
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      if (!pausedRef.current) {
        let dx = 0, dy = 0
        const k = keys.current
        if (k.has('arrowleft') || k.has('a')) dx -= 1
        if (k.has('arrowright') || k.has('d')) dx += 1
        if (k.has('arrowup') || k.has('w')) dy -= 1
        if (k.has('arrowdown') || k.has('s')) dy += 1
        const tg = target.current
        if (tg && !dx && !dy) {
          const vx = tg.x - pos.current.x, vy = tg.y - pos.current.y
          const d = Math.hypot(vx, vy)
          if (d < 5) {
            target.current = null
            if (tg.place) onEnter(tg.place)
          } else { dx = vx / d; dy = vy / d }
        }
        const len = Math.hypot(dx, dy)
        if (len) {
          const sp = 290 * dt
          const nx = pos.current.x + (dx / len) * sp
          const ny = pos.current.y + (dy / len) * sp
          if (!blocked(nx, pos.current.y)) pos.current.x = nx
          else if (target.current) pos.current.y += Math.sign(dy || 1) * sp // slide around corners when auto-walking
          if (!blocked(pos.current.x, ny)) pos.current.y = ny
          else if (target.current) pos.current.x += Math.sign(dx || 1) * sp
          if (dx) facing.current = dx > 0 ? 1 : -1
          bob += dt * 14
        } else bob = 0
        let near: Place | null = null
        for (const [p, b] of Object.entries(BUILDINGS) as [Place, (typeof BUILDINGS)[Place]][]) {
          if (Math.hypot(pos.current.x - b.door[0], pos.current.y - b.door[1]) < 48) near = p
        }
        if (near !== nearRef.current) { nearRef.current = near; onNear(near) }
        if (playerEl.current) {
          const y = Math.abs(Math.sin(bob)) * -4
          playerEl.current.style.left = `${(pos.current.x / W) * 100}%`
          playerEl.current.style.top = `${(pos.current.y / H) * 100}%`
          playerEl.current.style.transform = `translate(-50%, -85%) translateY(${y}px) scaleX(${facing.current})`
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [onEnter, onNear])

  const click = (e: React.PointerEvent) => {
    if (pausedRef.current || !boxEl.current) return
    const r = boxEl.current.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const y = ((e.clientY - r.top) / r.height) * H
    const hit = (Object.entries(BUILDINGS) as [Place, (typeof BUILDINGS)[Place]][]).find(([, b]) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)
    if (hit) target.current = { x: hit[1].door[0], y: hit[1].door[1], place: hit[0] }
    else target.current = { x, y }
  }

  const night = Math.max(0, Math.min(0.42, ((hour - 18) / 6) * 0.42))

  return (
    <div ref={boxEl} onPointerDown={click} className="relative w-full cursor-pointer select-none overflow-hidden rounded-xl border-2 border-ink" style={{ aspectRatio: `${W}/${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-label="Campus map">
        <defs>
          <pattern id="tarp" width="28" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#e0952b" /><rect x="14" width="14" height="10" fill="#fbf8f1" /></pattern>
        </defs>
        <rect width={W} height={H} fill="#dfe3cd" />
        {/* paths */}
        <path d="M195 250 C 260 330, 380 330, 500 315 S 740 330, 805 250" fill="none" stroke="#efe8d8" strokeWidth="46" strokeLinecap="round" />
        <path d="M180 382 C 260 340, 400 330, 500 315 S 760 330, 815 372" fill="none" stroke="#efe8d8" strokeWidth="46" strokeLinecap="round" />
        <path d="M500 315 L 500 610" stroke="#efe8d8" strokeWidth="56" />
        <path d="M195 250 C 260 330, 380 330, 500 315 S 740 330, 805 250" fill="none" stroke="#17181c" strokeOpacity=".25" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" />
        {/* center tree */}
        <circle cx="500" cy="315" r="54" fill="#b7c49c" stroke="#17181c" strokeWidth="3" />
        <circle cx="486" cy="300" r="24" fill="#a6b68a" stroke="#17181c" strokeWidth="2" />
        <circle cx="518" cy="328" r="18" fill="#a6b68a" stroke="#17181c" strokeWidth="2" />
        <text x="500" y="392" textAnchor="middle" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="11" fill="#4a4b52">the banyan (wifi works here)</text>
        {/* trees */}
        {[[420, 90], [560, 110], [610, 560], [380, 560], [330, 330], [960, 320], [40, 320]].map(([x, y], i) => (
          <g key={i}><circle cx={x} cy={y} r="22" fill="#b7c49c" stroke="#17181c" strokeWidth="2.5" /><circle cx={x - 6} cy={y - 6} r="8" fill="#a6b68a" /></g>
        ))}

        {/* HOSTEL */}
        <g>
          <rect x="60" y="50" width="270" height="175" rx="6" fill="#e9e2d3" stroke="#17181c" strokeWidth="3" />
          <rect x="60" y="50" width="270" height="26" rx="6" fill="#17181c" />
          <text x="76" y="68" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="12" fontWeight="600" fill="#f3eee3">HOSTEL · H4</text>
          {[0, 1, 2, 3, 4].map((c) => [0, 1, 2].map((r) => (
            <rect key={`${c}${r}`} x={82 + c * 48} y={92 + r * 40} width="26" height="22" rx="2" fill={c === 3 && r === 1 ? '#e0952b' : '#fbf8f1'} stroke="#17181c" strokeWidth="2" />
          )))}
          <path d="M92 210 L 300 210" stroke="#17181c" strokeWidth="1.5" />
          {[110, 150, 200, 255].map((x, i) => <rect key={i} x={x} y="210" width="14" height="12" fill={i % 2 ? '#e0952b' : '#fbf8f1'} stroke="#17181c" strokeWidth="1.5" />)}
          <rect x="180" y="222" width="30" height="5" fill="#17181c" />
        </g>
        {/* PLACEMENT CELL */}
        <g>
          <path d="M660 90 L 805 40 L 950 90 Z" fill="#17181c" />
          <rect x="670" y="88" width="270" height="137" fill="#fbf8f1" stroke="#17181c" strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={690 + i * 52} y="100" width="14" height="112" fill="#e9e2d3" stroke="#17181c" strokeWidth="2" />)}
          <rect x="732" y="128" width="146" height="34" fill="#e0952b" stroke="#17181c" strokeWidth="2.5" />
          <text x="805" y="150" textAnchor="middle" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="12" fontWeight="700" fill="#17181c">PLACEMENT CELL</text>
          <rect x="787" y="190" width="36" height="35" fill="#17181c" />
        </g>
        {/* CHAI TAPRI */}
        <g>
          <rect x="70" y="440" width="220" height="105" fill="#e9e2d3" stroke="#17181c" strokeWidth="3" />
          <path d="M60 445 L 80 405 L 280 405 L 300 445 Z" fill="url(#tarp)" stroke="#17181c" strokeWidth="3" />
          <text x="180" y="478" textAnchor="middle" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="12" fontWeight="700">CHAI ₹20</text>
          <circle cx="120" cy="510" r="14" fill="#4a4b52" stroke="#17181c" strokeWidth="2" />
          <path d="M120 490 q 6 -10 0 -18 q -6 -8 0 -16" fill="none" stroke="#8a877f" strokeWidth="2" />
          {[200, 222, 244].map((x) => <rect key={x} x={x} y="500" width="12" height="16" rx="2" fill="#fbf8f1" stroke="#17181c" strokeWidth="2" />)}
          <rect x="95" y="560" width="170" height="10" fill="#8a6a3f" stroke="#17181c" strokeWidth="2" />
        </g>
        {/* LIBRARY */}
        <g>
          <rect x="690" y="395" width="250" height="160" fill="#fbf8f1" stroke="#17181c" strokeWidth="3" />
          <path d="M790 555 L 790 500 A 25 25 0 0 1 840 500 L 840 555" fill="#17181c" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={i} x={706 + i * 12} y={420 + (i % 3) * 2} width="9" height={40 - (i % 3) * 2} fill={i % 4 === 1 ? '#e0952b' : i % 4 === 2 ? '#d6452b' : '#4a4b52'} stroke="#17181c" strokeWidth="1.5" />)}
          <text x="905" y="450" textAnchor="end" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="12" fontWeight="700">LIBRARY</text>
          <text x="905" y="466" textAnchor="end" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="10" fill="#4a4b52">silence pls</text>
        </g>
        {/* auto rickshaw */}
        <g transform="translate(560 470)">
          <path d="M0 40 L 0 12 Q 0 0 14 0 L 52 0 Q 66 0 66 14 L 66 40 Z" fill="#2f7d4f" stroke="#17181c" strokeWidth="2.5" />
          <rect x="0" y="22" width="66" height="18" fill="#e0952b" stroke="#17181c" strokeWidth="2.5" />
          <circle cx="12" cy="44" r="7" fill="#17181c" /><circle cx="56" cy="44" r="7" fill="#17181c" />
        </g>
        {/* sleeping dog */}
        <g transform="translate(400 250)"><ellipse cx="0" cy="0" rx="18" ry="8" fill="#c9a26b" stroke="#17181c" strokeWidth="2" /><circle cx="15" cy="-3" r="6" fill="#c9a26b" stroke="#17181c" strokeWidth="2" /><text x="26" y="-10" fontFamily="IBM Plex Mono, ui-monospace, monospace" fontSize="10" fill="#4a4b52">z</text></g>
        {/* building labels on doors */}
        {(Object.entries(BUILDINGS) as [Place, (typeof BUILDINGS)[Place]][]).map(([p, b]) => (
          <g key={p}>
            <circle cx={b.door[0]} cy={b.door[1]} r="8" fill="#e0952b" stroke="#17181c" strokeWidth="2.5" />
          </g>
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 bg-[#1b1e3a] transition-opacity duration-700" style={{ opacity: night }} />
      <div ref={playerEl} className="pointer-events-none absolute" style={{ left: '50%', top: '66%', width: '4.2%', transform: 'translate(-50%,-85%)' }}>
        <Player />
      </div>
    </div>
  )
}

function Player() {
  return (
    <svg viewBox="0 0 40 56" className="w-full drop-shadow-[2px_2px_0_rgba(23,24,28,0.35)]">
      <ellipse cx="20" cy="53" rx="12" ry="3" fill="#17181c" opacity=".2" />
      <rect x="4" y="22" width="12" height="20" rx="4" fill="#4a4b52" stroke="#17181c" strokeWidth="2.5" />
      <rect x="10" y="20" width="22" height="26" rx="7" fill="#e0952b" stroke="#17181c" strokeWidth="2.5" />
      <rect x="13" y="44" width="6" height="9" rx="2" fill="#17181c" /><rect x="23" y="44" width="6" height="9" rx="2" fill="#17181c" />
      <circle cx="22" cy="12" r="10" fill="#c98e5f" stroke="#17181c" strokeWidth="2.5" />
      <path d="M12 9 Q 18 0 32 8 L 30 11 Q 22 6 14 12 Z" fill="#17181c" />
      <circle cx="26" cy="13" r="1.6" fill="#17181c" />
    </svg>
  )
}
