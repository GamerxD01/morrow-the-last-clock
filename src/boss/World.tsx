import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Character } from '../dungeon/Character'
import { Enemy, Gun, Tracer, windowTexture, type E } from '../cap/Game'
import { input, bindKeyboard, readMove } from '../arcade/input'
import { sfx } from '../game/sfx'
import { hashString, mulberry32 } from '../game/rng'
import { useBoss, type Claim } from './store'
import { speak } from './voice'
import type { BossSpec } from './types'

/* ------------------------------------------------------------------ shared refs the HUD reads */
export const nav = { yaw: 0, angle: 0, dist: 0, label: '', x: 0, z: 0, enemies: [] as { x: number; z: number; cap: boolean }[] }
export const ctl = { paused: false }
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export const CHARS = ['q_King', 'q_Astronaut', 'q_Witch', 'q_Punk', 'q_Hoodie', 'q_Adventurer', 'q_Beach', 'q_SciFi', 'q_Suit', 'q_Casual', 'q_Woman', 'q_PunkGirl', 'q_Hooded', 'q_Farmer', 'q_Business']
export const B = 58 // map half-size
const EYE = 1.65
const BOSS_SCALE = 2.6
export const STAGE_H = 0.42

export type Box = { x0: number; x1: number; z0: number; z1: number; top: number }
type Bld = { x: number; z: number; w: number; d: number; h: number; tex: number; tint: string }
type Sign = { x: number; y: number; z: number; ry: number; text: string; color: string }

/* ------------------------------------------------------------------ city layout */
export function buildCity(spec: BossSpec) {
  const r = mulberry32(hashString(spec.name + spec.problem))
  const blds: Bld[] = [], boxes: Box[] = [], signs: Sign[] = [], crates: Box[] = []
  const trees: [number, number, number][] = []
  const centers = [-48, -24, 0, 24, 48]
  const corners = [[24, 24], [-24, -24], [24, -24], [-24, 24]]
  const k = Math.floor(r() * 4)
  const park = corners[k], roofBlk = corners[(k + 1) % 4], alleyBlk = [corners[(k + 2) % 4][0] * 2, corners[(k + 2) % 4][1]]
  const tints = ['#3a3150', '#33405a', '#4a3346', '#2f3a48']
  const add = (b: Bld) => { blds.push(b); boxes.push({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2, top: b.h }) }
  const lies = spec.phases.flatMap((p) => p.lies)
  const signCols = [spec.color, '#ff4fa3', '#4fd6ff', '#b4ff5a', '#ffcf3a']

  for (const cx of centers) for (const cz of centers) {
    if (cx === 0 && cz === 0) continue // plaza
    if (cx === park[0] && cz === park[1]) {
      for (let i = 0; i < 14; i++) trees.push([cx + (r() - 0.5) * 13, cz + (r() - 0.5) * 13, 0.8 + r() * 0.8])
      continue
    }
    if (cx === roofBlk[0] && cz === roofBlk[1]) {
      // low warehouse you can climb with crates; shard sits on its roof
      add({ x: cx, z: cz, w: 12, d: 12, h: 4, tex: 2, tint: '#4a4058' })
      const dir = Math.sign(-cx) || 1 // crates on the side facing the plaza
      for (let i = 0; i < 9; i++) { const x = cx + dir * (6 + 9 - i - 0.5); crates.push({ x0: x - 0.5, x1: x + 0.5, z0: cz - 1.5, z1: cz + 1.5, top: 0.44 * (i + 1) }) }
      continue
    }
    if (cx === alleyBlk[0] && cz === alleyBlk[1]) {
      // two tall towers with a narrow alley between them
      add({ x: cx - 4.6, z: cz, w: 6.5, d: 15, h: 26 + r() * 10, tex: 1, tint: tints[1] })
      add({ x: cx + 4.6, z: cz, w: 6.5, d: 15, h: 22 + r() * 12, tex: 3, tint: tints[2] })
      continue
    }
    const split = r()
    const parts: [number, number, number, number][] = split < 0.3 ? [[0, 0, 15, 15]] : split < 0.65 ? [[-3.9, 0, 7.2, 15], [3.9, 0, 7.2, 15]] : [[-3.9, -3.9, 7.2, 7.2], [3.9, -3.9, 7.2, 7.2], [-3.9, 3.9, 7.2, 7.2], [3.9, 3.9, 7.2, 7.2]]
    for (const [ox, oz, w, d] of parts) {
      const edge = Math.max(Math.abs(cx), Math.abs(cz)) === 48
      add({ x: cx + ox, z: cz + oz, w, d, h: (edge ? 18 : 8) + r() * (edge ? 30 : 22), tex: Math.floor(r() * 5), tint: tints[Math.floor(r() * 4)] })
    }
  }
  // neon signs: on building faces that look at a street
  const pick = [...blds].sort(() => r() - 0.5).slice(0, 18)
  pick.forEach((b, i) => {
    const face = Math.floor(r() * 4)
    const off = 0.06
    const [x, z, ry] = face === 0 ? [b.x, b.z + b.d / 2 + off, 0] : face === 1 ? [b.x, b.z - b.d / 2 - off, Math.PI] : face === 2 ? [b.x + b.w / 2 + off, b.z, Math.PI / 2] : [b.x - b.w / 2 - off, b.z, -Math.PI / 2]
    signs.push({ x, y: Math.min(b.h - 1.5, 4.5 + r() * 4), z, ry, text: lies[i % lies.length], color: signCols[i % signCols.length] })
  })
  const shards: [number, number, number][] = [
    [park[0], 1.3, park[1]],
    [roofBlk[0], 5.3, roofBlk[1]],
    [alleyBlk[0], 1.3, alleyBlk[1] + 3],
  ]
  // stage collider in the plaza
  boxes.push({ x0: -5, x1: 5, z0: -5, z1: 5, top: STAGE_H })
  return { blds, boxes: [...boxes, ...crates], crates, signs, shards, trees, park, roofBlk, alleyBlk }
}

/* ------------------------------------------------------------------ visuals */
export function canvasText(text: string, color: string, w = 512, h = 128, font = 46) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#0b0a12'; g.fillRect(0, 0, w, h)
  g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12)
  g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 18
  g.font = `800 ${font}px "Bricolage Grotesque", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  const words = text.replace(/[.!?]$/, '').split(' ')
  const lines: string[] = []; let cur = ''
  for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > w - 50 && cur) { lines.push(cur); cur = wd } else cur = t }
  lines.push(cur)
  const lh = font * 1.05
  lines.slice(0, 2).forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (Math.min(2, lines.length) - 1) / 2) * lh))
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function Sky({ spec }: { spec: BossSpec }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256
    const g = c.getContext('2d')!
    const grd = g.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, '#05040a'); grd.addColorStop(0.35, spec.sky[0]); grd.addColorStop(0.78, spec.sky[1]); grd.addColorStop(1, spec.color)
    g.fillStyle = grd; g.fillRect(0, 0, 4, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [spec])
  return <mesh scale={[-1, 1, 1]}><sphereGeometry args={[260, 32, 16]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} /></mesh>
}

export function City({ city, spec }: { city: ReturnType<typeof buildCity>; spec: BossSpec }) {
  const texs = useMemo(() => [1, 2, 3, 4, 5].map((s) => { const t = windowTexture(s); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }), [])
  const signTex = useMemo(() => city.signs.map((s) => canvasText(s.text, s.color)), [city])
  const lamps = useMemo(() => {
    const out: [number, number][] = []
    for (const c of [-36, -12, 12, 36]) for (let t = -54; t <= 54; t += 18) { out.push([c + 3.6, t]); out.push([t, c - 3.6]) }
    return out.filter(([x, z]) => Math.abs(x) > 10 || Math.abs(z) > 10)
  }, [])
  return (
    <group>
      {/* asphalt + sidewalks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[B * 2 + 40, B * 2 + 40]} /><meshStandardMaterial color="#24202e" roughness={0.9} /></mesh>
      {[-48, -24, 0, 24, 48].flatMap((x) => [-48, -24, 0, 24, 48].map((z) => (
        <mesh key={`${x}${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, z]} receiveShadow>
          <planeGeometry args={[16.5, 16.5]} />
          <meshStandardMaterial color={x === city.park[0] && z === city.park[1] ? '#2f5a3a' : x === 0 && z === 0 ? '#3d3550' : '#4a4458'} roughness={0.95} />
        </mesh>
      )))}
      {/* lane dashes */}
      {[-36, -12, 12, 36].flatMap((c) => Array.from({ length: 15 }, (_, i) => -56 + i * 8).flatMap((t) => [
        <mesh key={`a${c}${t}`} rotation={[-Math.PI / 2, 0, 0]} position={[c, 0.03, t]}><planeGeometry args={[0.25, 2.4]} /><meshBasicMaterial color="#8a7f5a" /></mesh>,
        <mesh key={`b${c}${t}`} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[t, 0.03, c]}><planeGeometry args={[0.25, 2.4]} /><meshBasicMaterial color="#8a7f5a" /></mesh>,
      ]))}
      {city.blds.map((b, i) => {
        const t = texs[b.tex].clone(); t.repeat.set(Math.max(1, Math.round(b.w / 4)), Math.max(1, Math.round(b.h / 8))); t.needsUpdate = true
        return (
          <mesh key={i} position={[b.x, b.h / 2, b.z]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            {[0, 1, 2, 3, 4, 5].map((f) => f === 2 || f === 3
              ? <meshStandardMaterial key={f} attach={`material-${f}`} color="#2a2534" roughness={0.9} />
              : <meshStandardMaterial key={f} attach={`material-${f}`} map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={0.75} color={b.tint} />)}
          </mesh>
        )
      })}
      {city.crates.map((c, i) => (
        <mesh key={i} position={[(c.x0 + c.x1) / 2, c.top / 2, (c.z0 + c.z1) / 2]} castShadow receiveShadow>
          <boxGeometry args={[c.x1 - c.x0, c.top, c.z1 - c.z0]} /><meshStandardMaterial color="#b07a45" roughness={0.8} />
        </mesh>
      ))}
      {city.signs.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}>
          <planeGeometry args={[5.2, 1.3]} /><meshBasicMaterial map={signTex[i]} toneMapped={false} />
        </mesh>
      ))}
      {city.trees.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.15, 0.2, 1.6, 6]} /><meshStandardMaterial color="#4a3326" /></mesh>
          <mesh position={[0, 2.3, 0]} castShadow><coneGeometry args={[1.1, 2.6, 7]} /><meshStandardMaterial color="#2f7d4f" /></mesh>
        </group>
      ))}
      {lamps.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.07, 0.09, 4.4, 6]} /><meshStandardMaterial color="#1b1824" /></mesh>
          <mesh position={[0, 4.45, 0]}><sphereGeometry args={[0.22, 8, 8]} /><meshBasicMaterial color={i % 3 ? '#ffd38a' : spec.color} toneMapped={false} /></mesh>
        </group>
      ))}
      {/* plaza stage */}
      <mesh position={[0, STAGE_H / 2, 0]} receiveShadow castShadow><boxGeometry args={[10, STAGE_H, 10]} /><meshStandardMaterial color="#17181c" metalness={0.4} roughness={0.5} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, STAGE_H + 0.01, 0]}><ringGeometry args={[3.8, 4.3, 48]} /><meshBasicMaterial color={spec.color} toneMapped={false} /></mesh>
      <PlazaBillboard spec={spec} />
    </group>
  )
}

function PlazaBillboard({ spec }: { spec: BossSpec }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 384
    const g = c.getContext('2d')!
    g.fillStyle = '#0b0a12'; g.fillRect(0, 0, 1024, 384)
    g.fillStyle = spec.color; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 370, 1024, 14)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#f3eee3'; g.font = '600 34px "IBM Plex Mono", monospace'; g.fillText('FINAL BOSS', 512, 62)
    g.fillStyle = spec.color; g.shadowColor = spec.color; g.shadowBlur = 24
    let fs = 108; g.font = `900 ${fs}px "Bricolage Grotesque", system-ui`
    while (g.measureText(spec.name).width > 960 && fs > 40) { fs -= 6; g.font = `900 ${fs}px "Bricolage Grotesque", system-ui` }
    g.fillText(spec.name, 512, 180)
    g.shadowBlur = 0; g.fillStyle = '#f3eee3'; g.font = '700 40px "Bricolage Grotesque", system-ui'; g.fillText(spec.title, 512, 290)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [spec])
  return (
    <group position={[0, 0, -16]}>
      {[-6.5, 6.5].map((x) => <mesh key={x} position={[x, 5, 0]}><boxGeometry args={[0.4, 10, 0.4]} /><meshStandardMaterial color="#1b1824" /></mesh>)}
      <mesh position={[0, 11, 0]}><planeGeometry args={[16, 6]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  )
}

export function Shard({ p, got, color }: { p: [number, number, number]; got: boolean; color: string }) {
  const m = useRef<THREE.Mesh>(null)
  useFrame((st) => { if (m.current) { m.current.rotation.y = st.clock.elapsedTime * 1.6; m.current.position.y = p[1] + Math.sin(st.clock.elapsedTime * 2) * 0.18 } })
  if (got) return null
  return (
    <group>
      <mesh ref={m} position={p}><octahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={2.2} toneMapped={false} /></mesh>
      <mesh position={[p[0], p[1] + 30, p[2]]}><cylinderGeometry args={[0.25, 0.6, 60, 10, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <pointLight position={p} color={color} intensity={18} distance={9} />
    </group>
  )
}

/* ------------------------------------------------------------------ boss */
function BossActor({ spec, lineRef, onLine }: { spec: BossSpec; lineRef: React.MutableRefObject<Claim>; onLine: (c: Claim) => void }) {
  const phase = useBoss((s) => s.bossPhase)
  const shield = useBoss((s) => s.shards.some((x) => !x))
  const hp = useBoss((s) => s.bossHp)
  const max = useBoss((s) => s.bossMax)
  const [line, setLine] = useState<Claim>(spec.phases[0].boss[0])
  const [anim, setAnim] = useState('Idle')
  const g = useRef<THREE.Group>(null)
  const sh = useRef<THREE.Mesh>(null)
  const { camera } = useThree()
  useEffect(() => {
    let i = 0
    const iv = setInterval(() => {
      const st = useBoss.getState()
      if (st.screen !== 'play' || st.ended) return
      const lines = spec.phases[st.bossPhase].boss
      i++
      const c = lines[(i * 5 + Math.floor(Math.random() * 2)) % lines.length]
      lineRef.current = c; setLine(c); onLine(c)
      const near = camera.position.length() < 34
      if (near && (!st.shards.some((x) => !x) || i % 3 === 0)) speak(c.text)
    }, phase === 2 ? 2300 : 2900)
    lineRef.current = spec.phases[0].boss[0]
    return () => clearInterval(iv)
  }, [spec, phase]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAnim('HitRecieve'); const t = setTimeout(() => setAnim('Idle'), 700); return () => clearTimeout(t) }, [hp])
  useFrame((st) => {
    if (g.current) g.current.rotation.y = Math.atan2(camera.position.x, camera.position.z)
    if (sh.current) { sh.current.rotation.y = st.clock.elapsedTime * 0.4; (sh.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(st.clock.elapsedTime * 3) * 0.05 }
  })
  return (
    <group position={[0, STAGE_H, 0]}>
      <group ref={g} scale={BOSS_SCALE}>
        <Character name={spec.model} anim={hp <= 0 ? 'Death' : anim} />
        <Html position={[0, 2.25, 0]} center distanceFactor={26} zIndexRange={[9, 0]}>
          <div className="pointer-events-none w-max max-w-[320px] rounded-xl border-2 border-ink px-3 py-2 text-center text-[17px] font-bold leading-tight text-white shadow-[3px_3px_0_#17181c]" style={{ background: spec.color }}>
            <div className="font-mono text-[10px] uppercase tracking-widest opacity-85">{spec.name} · {Math.max(0, hp)}/{max}</div>"{line.text}"
          </div>
        </Html>
      </group>
      {shield && <mesh ref={sh} position={[0, 2.6, 0]}><icosahedronGeometry args={[4.4, 1]} /><meshBasicMaterial color={spec.color} wireframe transparent opacity={0.22} toneMapped={false} /></mesh>}
      <pointLight position={[0, 3, 2]} color={spec.color} intensity={60} distance={18} />
      <spotLight position={[0, 14, 10]} angle={0.45} penumbra={0.6} intensity={260} distance={40} color="#fff1dc" />
    </group>
  )
}

/* ------------------------------------------------------------------ the loop */
const POOL = 12
type Orb = { alive: boolean; p: THREE.Vector3; v: THREE.Vector3 }

export function pushOut(p: THREE.Vector3, rad: number, boxes: Box[], feet: number) {
  for (const b of boxes) {
    if (feet >= b.top - 0.4) continue
    const cx = THREE.MathUtils.clamp(p.x, b.x0, b.x1), cz = THREE.MathUtils.clamp(p.z, b.z0, b.z1)
    const dx = p.x - cx, dz = p.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < rad * rad) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * rad; p.z = cz + (dz / d) * rad }
      else { // inside: push to nearest edge
        const opts = [[b.x0 - rad - p.x, 0], [b.x1 + rad - p.x, 0], [0, b.z0 - rad - p.z], [0, b.z1 + rad - p.z]]
        const [ox, oz] = opts.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0]
        p.x += ox; p.z += oz
      }
    }
  }
  p.x = THREE.MathUtils.clamp(p.x, -B, B); p.z = THREE.MathUtils.clamp(p.z, -B, B)
}
export const groundAt = (x: number, z: number, feet: number, boxes: Box[]) => {
  let g = 0
  for (const b of boxes) if (x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2 && b.top <= feet + 0.45 && b.top > g) g = b.top
  return g
}
export const blocked = (x: number, z: number, boxes: Box[]) => boxes.some((b) => x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6)

function Loop({ spec, city, onHitMarker }: { spec: BossSpec; city: ReturnType<typeof buildCity>; onHitMarker: (k: 'cap' | 'real' | 'boss' | 'shield') => void }) {
  const { camera, gl } = useThree()
  const runId = useBoss((s) => s.runId)
  const shards = useBoss((s) => s.shards)
  const yaw = useRef(0), pitch = useRef(0)
  const pos = useRef(new THREE.Vector3(12, 0, 50)) // feet
  const vy = useRef(0)
  const kick = useRef(0), flash = useRef(0)
  const tracer = useRef({ t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() })
  const bossLine = useRef<Claim>(spec.phases[0].boss[0])
  const enemies = useRef<(E & { honest: boolean; target: THREE.Vector3; life: number })[]>(Array.from({ length: POOL }, (_, i) => ({ alive: false, dying: 0, pos: new THREE.Vector3(0, -50, 0), claim: { text: '', cap: false }, char: CHARS[i % CHARS.length], speed: 1, key: 0, honest: false, target: new THREE.Vector3(), life: 0 })))
  const groups = useRef<(THREE.Group | null)[]>([])
  const orbs = useRef<Orb[]>(Array.from({ length: 8 }, () => ({ alive: false, p: new THREE.Vector3(), v: new THREE.Vector3() })))
  const orbMesh = useRef<(THREE.Mesh | null)[]>([])
  const spawnT = useRef(1.5)
  const shieldMsg = useRef(0)
  const touchLook = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  useEffect(() => bindKeyboard(), [])
  useEffect(() => {
    yaw.current = 0; pitch.current = 0; pos.current.set(12, 0, 50); vy.current = 0
    enemies.current.forEach((e) => { e.alive = false; e.dying = 0; e.pos.set(0, -50, 0) })
    orbs.current.forEach((o) => { o.alive = false })
  }, [runId])

  const onLine = (c: Claim) => {
    const st = useBoss.getState()
    if (!c.cap || st.shards.some((x) => !x) || camera.position.length() > 40) return
    const n = st.bossPhase + 1
    for (let i = 0; i < n; i++) {
      const o = orbs.current.find((x) => !x.alive)
      if (!o) return
      o.alive = true
      o.p.set(0, STAGE_H + 2.4 * BOSS_SCALE * 0.6, 0)
      const to = camera.position.clone().sub(o.p).normalize()
      to.x += (i - (n - 1) / 2) * 0.12
      o.v.copy(to.normalize().multiplyScalar(8 + st.bossPhase * 2))
    }
  }

  const shoot = (ndc?: THREE.Vector2) => {
    const st = useBoss.getState()
    if (st.screen !== 'play' || st.ended || ctl.paused) return
    kick.current = 1; flash.current = 1
    sfx('tap')
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc ?? new THREE.Vector2(0, 0), camera)
    const o = ray.ray.origin, d = ray.ray.direction
    type Hit = { t: number; e?: (typeof enemies.current)[number]; boss?: boolean; orb?: Orb; wall?: boolean }
    let best: Hit | null = null
    const test = (c: THREE.Vector3, r: number) => {
      const t = c.clone().sub(o).dot(d)
      if (t < 0) return null
      return o.clone().addScaledVector(d, t).distanceTo(c) < r ? t : null
    }
    // walls stop bullets
    const box3 = new THREE.Box3()
    for (const b of city.boxes) {
      box3.min.set(b.x0, 0, b.z0); box3.max.set(b.x1, b.top, b.z1)
      const hp = ray.ray.intersectBox(box3, new THREE.Vector3())
      if (hp) { const t = hp.distanceTo(o); if (!best || t < best.t) best = { t, wall: true } }
    }
    for (const e of enemies.current) {
      if (!e.alive || e.dying > 0) continue
      const t = test(e.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0.75) ?? test(e.pos.clone().add(new THREE.Vector3(0, 2.15, 0)), 0.55)
      if (t !== null && (!best || t < best.t)) best = { t, e }
    }
    for (const orb of orbs.current) {
      if (!orb.alive) continue
      const t = test(orb.p, 0.6)
      if (t !== null && (!best || t < best.t)) best = { t, orb }
    }
    const shield = st.shards.some((x) => !x)
    const bt = test(new THREE.Vector3(0, STAGE_H + (shield ? 2.6 : 2.3), 0), shield ? 4.4 : 2.0)
    if (bt !== null && (!best || bt < best.t || best.wall)) best = { t: bt, boss: true }
    tracer.current = { t: 0.08, a: camera.position.clone().add(new THREE.Vector3(0.25, -0.2, 0).applyQuaternion(camera.quaternion)), b: o.clone().addScaledVector(d, best ? best.t : 60) }
    if (!best || best.wall) { st.shot(null); return }
    if (best.orb) { best.orb.alive = false; useBoss.setState({ shots: st.shots + 1, hits: st.hits + 1, score: st.score + 25 }); onHitMarker('cap'); return }
    if (best.boss) {
      if (shield) {
        useBoss.setState({ shots: st.shots + 1 }); onHitMarker('shield')
        if (performance.now() - shieldMsg.current > 3000) { shieldMsg.current = performance.now(); st.log('🛡️ Shield is up. Find the Truth Shards first.', 'meh') }
        return
      }
      st.bossHit(bossLine.current.cap); onHitMarker(bossLine.current.cap ? 'boss' : 'real'); return
    }
    const e = best.e!
    e.dying = 1.6
    e.set?.({ anim: 'Death', shot: e.claim.cap ? 'cap' : 'real' })
    st.shot(e.claim)
    onHitMarker(e.claim.cap ? 'cap' : 'real')
  }

  useEffect(() => {
    const el = gl.domElement
    const touch = isTouch()
    const onMove = (ev: MouseEvent) => {
      if (document.pointerLockElement !== el) return
      yaw.current -= ev.movementX * 0.0022
      pitch.current = THREE.MathUtils.clamp(pitch.current - ev.movementY * 0.0022, -1.3, 1.3)
    }
    const onDown = (ev: MouseEvent) => {
      if (touch || ev.button !== 0) return
      if (document.pointerLockElement !== el) { el.requestPointerLock(); return }
      shoot()
    }
    const tStart = (ev: TouchEvent) => { const t = ev.changedTouches[0]; touchLook.current = { x: t.clientX, y: t.clientY, moved: false } }
    const tMove = (ev: TouchEvent) => {
      const t = ev.changedTouches[0], L = touchLook.current
      if (!L) return
      const dx = t.clientX - L.x, dy = t.clientY - L.y
      if (Math.abs(dx) + Math.abs(dy) > 6) L.moved = true
      yaw.current -= dx * 0.005; pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.005, -1.3, 1.3)
      L.x = t.clientX; L.y = t.clientY
    }
    const tEnd = (ev: TouchEvent) => {
      const t = ev.changedTouches[0], L = touchLook.current
      if (L && !L.moved) { const r = el.getBoundingClientRect(); shoot(new THREE.Vector2(((t.clientX - r.left) / r.width) * 2 - 1, -((t.clientY - r.top) / r.height) * 2 + 1)) }
      touchLook.current = null
    }
    window.addEventListener('mousemove', onMove)
    el.addEventListener('mousedown', onDown)
    el.addEventListener('touchstart', tStart, { passive: true })
    el.addEventListener('touchmove', tMove, { passive: true })
    el.addEventListener('touchend', tEnd)
    return () => { window.removeEventListener('mousemove', onMove); el.removeEventListener('mousedown', onDown); el.removeEventListener('touchstart', tStart); el.removeEventListener('touchmove', tMove); el.removeEventListener('touchend', tEnd) }
  }, [gl]) // eslint-disable-line react-hooks/exhaustive-deps

  if (import.meta.env.DEV) (window as unknown as { fbdev: unknown }).fbdev = { enemies, pos, shoot, yaw, pitch, ctl, city }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useBoss.getState()
    const live = st.screen === 'play' && !st.ended && !ctl.paused
    const p = pos.current

    /* player movement + simple platforming */
    const mv = live ? readMove() : { x: 0, y: 0 }
    const sprint = input.keys.has('shift') || input.sprint
    const fwd = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x)
    const sp = sprint ? 9 : 5.5
    p.addScaledVector(fwd, -mv.y * sp * dt).addScaledVector(right, mv.x * sp * dt)
    pushOut(p, 0.4, city.boxes, p.y)
    const ground = groundAt(p.x, p.z, p.y, city.boxes)
    const ij = input as { jump?: boolean }
    if (live && (input.keys.has(' ') || ij.jump) && p.y <= ground + 0.02) { vy.current = 8.2; ij.jump = false; sfx('tap') }
    vy.current -= 24 * dt
    p.y += vy.current * dt
    if (p.y <= ground) { p.y = ground; vy.current = 0 }
    camera.position.set(p.x, p.y + EYE, p.z)
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')
    if (input.keys.has('f') && live) { input.keys.delete('f'); shoot() }
    const ia = input as { attack?: boolean }
    if (ia.attack) { ia.attack = false; if (live) shoot() }

    /* shards */
    city.shards.forEach((s, i) => {
      if (!st.shards[i] && live && Math.hypot(p.x - s[0], p.y + 1 - s[1], p.z - s[2]) < 1.9) st.shard(i)
    })

    /* nav for the HUD: nearest open shard, else the boss */
    const labels = ['the park', 'the warehouse roof', 'the alley']
    let ti = -1, td = 1e9
    city.shards.forEach((sh, i) => { if (!st.shards[i]) { const d = Math.hypot(p.x - sh[0], p.z - sh[2]); if (d < td) { td = d; ti = i } } })
    const tgt = ti >= 0 ? city.shards[ti] : [0, 0, 0]
    nav.label = ti >= 0 ? `Truth Shard · ${labels[ti]}` : spec.name
    nav.dist = Math.hypot(p.x - tgt[0], p.z - tgt[2])
    nav.angle = Math.atan2(-(tgt[0] - p.x), -(tgt[2] - p.z)) - yaw.current
    nav.yaw = yaw.current; nav.x = p.x; nav.z = p.z

    /* spawning around the player, never inside buildings */
    const shield = st.shards.some((x) => !x)
    const alive = enemies.current.filter((e) => e.alive).length
    const capN = shield ? 5 + st.shards.filter(Boolean).length : 7 + st.bossPhase * 2
    spawnT.current -= dt
    if (live && spawnT.current <= 0 && alive < capN) {
      spawnT.current = shield ? 1.9 : Math.max(0.9, 1.6 - st.bossPhase * 0.3)
      const e = enemies.current.find((x) => !x.alive)
      if (e) {
        for (let tries = 0; tries < 12; tries++) {
          const a = Math.random() * Math.PI * 2, r = 13 + Math.random() * 14
          const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r
          if (Math.abs(x) > B - 1 || Math.abs(z) > B - 1 || blocked(x, z, city.boxes)) continue
          e.pos.set(x, 0, z)
          e.claim = st.draw()
          e.honest = !e.claim.cap
          e.char = CHARS[Math.floor(Math.random() * CHARS.length)]
          e.speed = e.honest ? 1.3 : 2.4 + st.bossPhase * 0.45 + Math.random() * 0.5
          e.target.set(x + (Math.random() - 0.5) * 12, 0, z + (Math.random() - 0.5) * 12)
          e.life = e.honest ? 30 : 60
          e.alive = true; e.dying = 0; e.key++
          e.set?.({ anim: e.honest ? 'Walk' : 'Run', claim: e.claim, char: e.char, key: e.key, shot: null })
          break
        }
      }
    }

    /* enemies: liars hunt you, honest people wander until you walk into them */
    const me = new THREE.Vector3(p.x, 0, p.z)
    nav.enemies = []
    enemies.current.forEach((e, i) => {
      const g = groups.current[i]
      if (g) g.visible = e.alive
      if (!e.alive) return
      if (e.dying > 0) {
        e.dying -= dt
        if (e.dying <= 0) { e.alive = false; e.pos.set(0, -50, 0) }
      } else if (live) {
        e.life -= dt
        const dMe = e.pos.distanceTo(me)
        if (e.life <= 0 && dMe > 18) { e.alive = false; e.pos.set(0, -50, 0); return }
        if (dMe < 1.4 && Math.abs(p.y) < 1.2) {
          st.reached(e.claim)
          e.dying = 1.2
          e.set?.({ anim: e.claim.cap ? 'Punch_Right' : 'Wave', shot: null })
        } else {
          const goal = e.honest ? e.target : me
          const to = goal.clone().sub(e.pos); to.y = 0
          if (e.honest && to.length() < 1) e.target.set(e.pos.x + (Math.random() - 0.5) * 14, 0, e.pos.z + (Math.random() - 0.5) * 14)
          else e.pos.addScaledVector(to.normalize(), e.speed * dt)
          pushOut(e.pos, 0.45, city.boxes, 0)
        }
      }
      nav.enemies.push({ x: e.pos.x, z: e.pos.z, cap: !e.honest })
      if (g) {
        g.position.copy(e.pos)
        const look = e.honest && e.dying <= 0 ? e.target : me
        g.rotation.y = Math.atan2(look.x - e.pos.x, look.z - e.pos.z)
      }
    })

    /* lie orbs */
    orbs.current.forEach((o, i) => {
      const m = orbMesh.current[i]
      if (m) { m.visible = o.alive; if (o.alive) m.position.copy(o.p) }
      if (!o.alive || !live) return
      o.p.addScaledVector(o.v, dt)
      if (o.p.distanceTo(camera.position) < 0.9) { o.alive = false; st.orbHit(); return }
      if (o.p.y < 0 || o.p.length() > 70) o.alive = false
    })
  })

  return (
    <>
      <Gun kick={kick} flash={flash} />
      <Tracer api={tracer} />
      {enemies.current.map((e, i) => <group key={i} ref={(r) => { groups.current[i] = r }} visible={false}><Enemy e={e} /></group>)}
      {orbs.current.map((_, i) => <mesh key={i} ref={(r) => { orbMesh.current[i] = r }} visible={false}><sphereGeometry args={[0.38, 12, 10]} /><meshBasicMaterial color={spec.color} toneMapped={false} /></mesh>)}
      {city.shards.map((s, i) => <Shard key={i} p={s} got={shards[i]} color={['#7af7ff', '#ffe26a', '#b4ff7a'][i]} />)}
      <BossActor spec={spec} lineRef={bossLine} onLine={onLine} />
    </>
  )
}

export function BossWorld({ spec, onHitMarker }: { spec: BossSpec; onHitMarker: (k: 'cap' | 'real' | 'boss' | 'shield') => void }) {
  const city = useMemo(() => buildCity(spec), [spec])
  const fogCol = useMemo(() => new THREE.Color(spec.sky[1]).multiplyScalar(0.45).getStyle(), [spec])
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 70, near: 0.05, far: 500, position: [12, EYE, 50] }}>
      <fog attach="fog" args={[fogCol, 25, 150]} />
      <ambientLight intensity={0.85} color="#d2c4ff" />
      <hemisphereLight args={[spec.sky[1], '#1a1626', 0.8]} />
      <directionalLight castShadow position={[-30, 40, 20]} intensity={1.2} color="#ffd0a0" shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} />
      <Sky spec={spec} />
      <City city={city} spec={spec} />
      <Suspense fallback={null}>
        <Loop spec={spec} city={city} onHitMarker={onHitMarker} />
      </Suspense>
    </Canvas>
  )
}

export const preloadBoss = (spec?: BossSpec | null) => [...CHARS, spec?.model ?? 'q_Business', 'gun_scifi'].forEach((n) => useGLTF.preload(`/models/${n}.glb`))
