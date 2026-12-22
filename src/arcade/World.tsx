import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useArcade } from './state'
import { bindKeyboard, readMove } from './input'
import { fx } from './fx'

/* ---------- layout ---------- */
const HALF = 46
type Zone = { id: 'hostel' | 'cell' | 'chai' | 'library'; x: number; z: number; w: number; d: number; door: [number, number]; label: string; color: string; roof: string }
export const ZONES: Zone[] = [
  { id: 'hostel', x: -26, z: -24, w: 16, d: 10, door: [-26, -16.5], label: 'HOSTEL H4', color: '#e9e2d3', roof: '#4a4b52' },
  { id: 'cell', x: 26, z: -24, w: 16, d: 10, door: [26, -16.5], label: 'PLACEMENT CELL', color: '#fbf8f1', roof: '#17181c' },
  { id: 'chai', x: -26, z: 25, w: 10, d: 7, door: [-26, 19.5], label: 'CHAI TAPRI', color: '#e9e2d3', roof: '#e0952b' },
  { id: 'library', x: 26, z: 25, w: 14, d: 9, door: [26, 18.5], label: 'LIBRARY', color: '#fbf8f1', roof: '#8a4a3a' },
]
const TREES: [number, number, number][] = [[-8, -36, 1.2], [10, -38, 1], [-42, -4, 1.3], [42, 4, 1.1], [-12, 38, 1.2], [12, 40, 1], [0, 0, 2.2], [-40, 38, 0.9], [40, -40, 0.9], [-18, 6, 0.8], [18, -6, 0.8]]
const R = 0.7
function blocked(x: number, z: number) {
  if (Math.abs(x) > HALF || Math.abs(z) > HALF) return true
  for (const b of ZONES) if (Math.abs(x - b.x) < b.w / 2 + R && Math.abs(z - b.z) < b.d / 2 + R) return true
  for (const [tx, tz, s] of TREES) if (Math.hypot(x - tx, z - tz) < 0.9 * s + R) return true
  return false
}
const randomOpenSpot = (avoid?: THREE.Vector3, minDist = 10) => {
  for (let i = 0; i < 60; i++) {
    const x = (Math.random() * 2 - 1) * (HALF - 4)
    const z = (Math.random() * 2 - 1) * (HALF - 4)
    if (blocked(x, z)) continue
    if (avoid && Math.hypot(x - avoid.x, z - avoid.z) < minDist) continue
    return new THREE.Vector3(x, 0, z)
  }
  return new THREE.Vector3(0, 0, 8)
}

/* ---------- scene pieces ---------- */
function Building({ z }: { z: Zone }) {
  const h = z.id === 'chai' ? 3.2 : 6
  const windows = useMemo(() => {
    if (z.id === 'chai') return []
    const out: [number, number][] = []
    const cols = Math.floor(z.w / 3)
    for (let c = 0; c < cols; c++) for (let r = 0; r < 2; r++) out.push([-z.w / 2 + 1.8 + c * ((z.w - 3.6) / Math.max(1, cols - 1)), 1.8 + r * 2.2])
    return out
  }, [z])
  return (
    <group position={[z.x, 0, z.z]}>
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[z.w, h, z.d]} />
        <meshStandardMaterial color={z.color} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, h + 0.35, 0]}>
        <boxGeometry args={[z.w + 0.8, 0.7, z.d + 0.8]} />
        <meshStandardMaterial color={z.roof} roughness={0.8} />
      </mesh>
      {windows.map(([x, y], i) => (
        <mesh key={i} position={[x, y, z.d / 2 + 0.02]}>
          <planeGeometry args={[1.1, 1.2]} />
          <meshStandardMaterial color="#ffd38a" emissive="#ffb347" emissiveIntensity={i % 3 === 0 ? 1.4 : 0.35} />
        </mesh>
      ))}
      {z.id === 'chai' && (
        <>
          {[-3, -1, 1, 3].map((x, i) => (
            <mesh key={x} position={[x, 3.5, z.d / 2 + 0.6]} rotation={[-0.5, 0, 0]} castShadow>
              <boxGeometry args={[2, 0.12, 2.2]} />
              <meshStandardMaterial color={i % 2 ? '#fbf8f1' : '#e0952b'} />
            </mesh>
          ))}
          <mesh position={[-2.6, 1.4, z.d / 2 + 0.8]} castShadow><cylinderGeometry args={[0.55, 0.65, 1, 16]} /><meshStandardMaterial color="#4a4b52" metalness={0.6} roughness={0.3} /></mesh>
        </>
      )}
      <mesh position={[0, 1.4, z.d / 2 + 0.03]}>
        <planeGeometry args={[2, 2.8]} />
        <meshStandardMaterial color="#17181c" />
      </mesh>
      <Html position={[0, h + 1.6, 0]} center distanceFactor={22} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded border-2 border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-bold text-ink">{z.label}</div>
      </Html>
    </group>
  )
}

function Tree({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh castShadow position={[0, 1, 0]}><cylinderGeometry args={[0.25, 0.35, 2, 8]} /><meshStandardMaterial color="#6b4f35" /></mesh>
      <mesh castShadow position={[0, 2.7, 0]}><icosahedronGeometry args={[1.5, 0]} /><meshStandardMaterial color="#86a35c" flatShading /></mesh>
      <mesh castShadow position={[0.6, 3.4, 0.3]}><icosahedronGeometry args={[0.9, 0]} /><meshStandardMaterial color="#93ad6c" flatShading /></mesh>
    </group>
  )
}

function Lamp({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh castShadow position={[0, 1.6, 0]}><cylinderGeometry args={[0.07, 0.1, 3.2, 6]} /><meshStandardMaterial color="#17181c" /></mesh>
      <mesh position={[0, 3.3, 0]}><sphereGeometry args={[0.28, 12, 12]} /><meshStandardMaterial color="#ffe0a3" emissive="#ffb347" emissiveIntensity={2.2} /></mesh>
      <pointLight position={[0, 3.2, 0]} color="#ffb347" intensity={14} distance={9} decay={2} />
    </group>
  )
}

function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[HALF * 2 + 30, HALF * 2 + 30]} />
        <meshStandardMaterial color="#b4c98a" roughness={1} />
      </mesh>
      {/* paths */}
      {[[0, 0, 7, HALF * 2], [0, 0, HALF * 2, 6]].map(([x, z, w, d], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, z]} receiveShadow>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color="#e6dcc4" roughness={1} />
        </mesh>
      ))}
      {ZONES.map((zn) => (
        <mesh key={zn.id} rotation={[-Math.PI / 2, 0, 0]} position={[zn.door[0] / 2, 0.021, zn.door[1] - (zn.door[1] > 0 ? 0 : 0)]} receiveShadow>
          <planeGeometry args={[Math.abs(zn.door[0]) + 4, 4]} />
          <meshStandardMaterial color="#e6dcc4" roughness={1} />
        </mesh>
      ))}
      {/* boundary wall */}
      {[[0, -HALF - 1, HALF * 2 + 2, 1], [0, HALF + 1, HALF * 2 + 2, 1], [-HALF - 1, 0, 1, HALF * 2 + 2], [HALF + 1, 0, 1, HALF * 2 + 2]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.6, z]} castShadow receiveShadow><boxGeometry args={[w, 1.2, d]} /><meshStandardMaterial color="#c9b79a" /></mesh>
      ))}
    </group>
  )
}

/* ---------- actors ---------- */
function PlayerMesh({ sprinting }: { sprinting: React.MutableRefObject<boolean> }) {
  const aura = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!aura.current) return
    const on = sprinting.current
    const m = aura.current.material as THREE.MeshBasicMaterial
    m.opacity += ((on ? 0.55 : 0) - m.opacity) * 0.2
    aura.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 12) * 0.08)
  })
  return (
    <group>
      <mesh ref={aura} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.8, 1.25, 32]} />
        <meshBasicMaterial color="#d6452b" transparent opacity={0} />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}><capsuleGeometry args={[0.45, 0.8, 6, 12]} /><meshStandardMaterial color="#e0952b" roughness={0.7} /></mesh>
      <mesh castShadow position={[0, 1.15, -0.45]}><boxGeometry args={[0.7, 0.8, 0.35]} /><meshStandardMaterial color="#4a4b52" /></mesh>
      <mesh castShadow position={[0, 2.05, 0]}><sphereGeometry args={[0.38, 16, 16]} /><meshStandardMaterial color="#c98e5f" /></mesh>
      <mesh position={[0, 2.25, -0.05]}><sphereGeometry args={[0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2]} /><meshStandardMaterial color="#17181c" /></mesh>
      <mesh position={[0.14, 2.08, 0.34]}><sphereGeometry args={[0.05, 8, 8]} /><meshBasicMaterial color="#17181c" /></mesh>
      <mesh position={[-0.14, 2.08, 0.34]}><sphereGeometry args={[0.05, 8, 8]} /><meshBasicMaterial color="#17181c" /></mesh>
    </group>
  )
}

function GhostMesh() {
  return (
    <group>
      <mesh castShadow position={[0, 1.4, 0]}><sphereGeometry args={[0.75, 18, 18]} /><meshStandardMaterial color="#f4f1ff" emissive="#b8b4ff" emissiveIntensity={0.5} transparent opacity={0.85} /></mesh>
      <mesh position={[0, 0.8, 0]}><coneGeometry args={[0.75, 1.3, 18, 1, true]} /><meshStandardMaterial color="#f4f1ff" emissive="#b8b4ff" emissiveIntensity={0.5} transparent opacity={0.75} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0.25, 1.55, 0.62]}><sphereGeometry args={[0.12, 8, 8]} /><meshBasicMaterial color="#17181c" /></mesh>
      <mesh position={[-0.25, 1.55, 0.62]}><sphereGeometry args={[0.12, 8, 8]} /><meshBasicMaterial color="#17181c" /></mesh>
      <mesh position={[0, 1.2, 0.7]}><torusGeometry args={[0.14, 0.04, 6, 12, Math.PI]} /><meshBasicMaterial color="#17181c" /></mesh>
    </group>
  )
}

function Letter() {
  return (
    <group>
      <mesh castShadow><boxGeometry args={[1.1, 0.75, 0.08]} /><meshStandardMaterial color="#fbf8f1" emissive="#ffd38a" emissiveIntensity={0.35} /></mesh>
      <mesh position={[0, 0.1, 0.05]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.55, 0.55, 0.02]} /><meshStandardMaterial color="#e0952b" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.15, 0]}><ringGeometry args={[0.5, 0.75, 24]} /><meshBasicMaterial color="#e0952b" transparent opacity={0.6} /></mesh>
    </group>
  )
}

function GoldLetter() {
  return (
    <group scale={1.25}>
      <mesh castShadow><boxGeometry args={[1.1, 0.75, 0.08]} /><meshStandardMaterial color="#f5c542" emissive="#f5c542" emissiveIntensity={0.9} /></mesh>
      <mesh position={[0, 0.1, 0.05]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.5, 0.5, 0.02]} /><meshStandardMaterial color="#17181c" /></mesh>
      <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.35, 0.6, 3.4, 12, 1, true]} /><meshBasicMaterial color="#f5c542" transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  )
}

const PARTICLES = 22
function Particles({ origin }: { origin: React.MutableRefObject<THREE.Vector3> }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const parts = useRef(Array.from({ length: PARTICLES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 })))
  const last = useRef(0)
  const color = useRef(new THREE.Color('#e0952b'))
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    if (fx.burst && fx.burst.at !== last.current) {
      last.current = fx.burst.at
      color.current.set(fx.burst.color)
      parts.current.forEach((pt) => {
        pt.p.set(origin.current.x, 1.6, origin.current.z)
        pt.v.set((Math.random() - 0.5) * 9, 5 + Math.random() * 6, (Math.random() - 0.5) * 9)
        pt.life = 0.9
      })
    }
    parts.current.forEach((pt, i) => {
      const m = refs.current[i]
      if (!m) return
      if (pt.life <= 0) { m.visible = false; return }
      pt.life -= dt
      pt.v.y -= 22 * dt
      pt.p.addScaledVector(pt.v, dt)
      m.visible = true
      m.position.copy(pt.p)
      m.rotation.x += dt * 8
      m.rotation.z += dt * 6
      m.scale.setScalar(Math.max(0.01, pt.life))
      ;(m.material as THREE.MeshBasicMaterial).color.copy(color.current)
    })
  })
  return <>{Array.from({ length: PARTICLES }).map((_, i) => <mesh key={i} ref={(r) => { refs.current[i] = r }} visible={false}><boxGeometry args={[0.28, 0.28, 0.08]} /><meshBasicMaterial color="#e0952b" /></mesh>)}</>
}

/* ---------- game loop ---------- */
type Actor = { pos: THREE.Vector3; ref: React.RefObject<THREE.Group | null> }

function Game() {
  const { camera } = useThree()
  const player = useRef<THREE.Group>(null)
  const pos = useRef(new THREE.Vector3(0, 0, 8))
  const vel = useRef(new THREE.Vector3())
  const sprinting = useRef(false)
  const invuln = useRef(0)
  const libTimer = useRef(0)
  const libRing = useRef<THREE.Mesh>(null)
  const beacon = useRef<THREE.Group>(null)
  const gold = useRef<THREE.Group>(null)
  const goldState = useRef({ pos: new THREE.Vector3(), active: false, at: 18 })
  const chaiGlow = useRef<THREE.Mesh>(null)
  const runId = useArcade((s) => s.runId)
  const mode = useArcade((s) => s.mode)

  const letterRefs = useRef<(THREE.Group | null)[]>([])
  const letters = useRef<{ pos: THREE.Vector3; active: boolean; respawnAt: number }[]>([])
  const ghostRefs = useRef<(THREE.Group | null)[]>([])
  const ghosts = useRef<{ pos: THREE.Vector3; phase: number }[]>([])
  const MAX_GHOSTS = 8
  const LETTERS = 6

  useEffect(() => bindKeyboard(), [])
  useEffect(() => {
    pos.current.set(0, 0, 8)
    letters.current = Array.from({ length: LETTERS }, () => ({ pos: randomOpenSpot(pos.current, 6), active: true, respawnAt: 0 }))
    ghosts.current = Array.from({ length: MAX_GHOSTS }, () => ({ pos: randomOpenSpot(pos.current, 22), phase: Math.random() * 10 }))
    goldState.current = { pos: new THREE.Vector3(), active: false, at: 18 }
  }, [runId])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useArcade.getState()
    const t = state.clock.elapsedTime
    const paused = st.phase !== 'play' || !!st.overlay
    if (!paused) st.tick(dt)

    /* player movement */
    const mv = readMove()
    const wantSprint = mv.sprint && (mv.x || mv.y) && !paused
    sprinting.current = Boolean(wantSprint)
    if (wantSprint) st.addHeat(dt * 18)
    const speed = (wantSprint ? 12.5 : 7.5)
    const target = new THREE.Vector3(mv.x, 0, mv.y).multiplyScalar(paused ? 0 : speed)
    vel.current.lerp(target, Math.min(1, dt * 12))
    const nx = pos.current.x + vel.current.x * dt
    const nz = pos.current.z + vel.current.z * dt
    if (!blocked(nx, pos.current.z)) pos.current.x = nx
    if (!blocked(pos.current.x, nz)) pos.current.z = nz
    if (player.current) {
      player.current.position.set(pos.current.x, Math.abs(Math.sin(t * 14)) * (vel.current.length() > 1 ? 0.18 : 0), pos.current.z)
      if (vel.current.lengthSq() > 0.5) {
        const ang = Math.atan2(vel.current.x, vel.current.z)
        player.current.rotation.y += ((((ang - player.current.rotation.y) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 14)
      }
      invuln.current = Math.max(0, invuln.current - dt)
      player.current.visible = invuln.current <= 0 || Math.floor(t * 12) % 2 === 0
    }

    /* camera follow: third-person chase */
    const camTarget = new THREE.Vector3(pos.current.x * 0.9, 25, pos.current.z + 19)
    camera.position.lerp(camTarget, Math.min(1, dt * 4))
    if (fx.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * fx.shake * 1.6
      camera.position.y += (Math.random() - 0.5) * fx.shake * 1.2
      fx.shake = Math.max(0, fx.shake - dt * 1.8)
    }
    camera.lookAt(pos.current.x, 1.2, pos.current.z - 1)

    /* golden referral letter: rare, worth chasing */
    const gs = goldState.current
    if (!paused && !gs.active && st.elapsed >= gs.at) { gs.pos.copy(randomOpenSpot(pos.current, 16)); gs.active = true }
    if (gold.current) {
      gold.current.visible = gs.active
      gold.current.position.set(gs.pos.x, 1.6 + Math.sin(t * 3) * 0.3, gs.pos.z)
      gold.current.rotation.y = t * 2.4
    }
    if (gs.active && !paused && Math.hypot(gs.pos.x - pos.current.x, gs.pos.z - pos.current.z) < 1.8) {
      gs.active = false
      gs.at = st.elapsed + 30 + Math.random() * 15
      st.gotReferral()
    }

    /* letters (listings) */
    letters.current.forEach((l, i) => {
      const g = letterRefs.current[i]
      if (!l.active && !paused && st.elapsed >= l.respawnAt) { l.pos.copy(randomOpenSpot(pos.current, 9)); l.active = true }
      if (g) {
        g.visible = l.active
        g.position.set(l.pos.x, 1.4 + Math.sin(t * 2 + i) * 0.25, l.pos.z)
        g.rotation.y = t * 1.4 + i
      }
      if (l.active && !paused && Math.hypot(l.pos.x - pos.current.x, l.pos.z - pos.current.z) < 1.6) {
        const listing = st.draw()
        if (listing) {
          l.active = false
          l.respawnAt = st.elapsed + (st.elapsed < st.driveUntil ? 0.4 : 2.5)
          st.open({ kind: 'listing', listing })
        }
      }
    })

    /* ghosts = recruiters who ghost you */
    const extra = mode === 'hell' ? 2 : 0
    const active = Math.min(MAX_GHOSTS, 2 + extra + Math.floor(st.elapsed / 25))
    const gSpeed = 3.2 + st.elapsed / 45 + st.heat / 28 + extra * 0.4
    ghosts.current.forEach((g, i) => {
      const ref = ghostRefs.current[i]
      const on = i < active
      if (ref) ref.visible = on
      if (!on) return
      if (!paused) {
        const dir = new THREE.Vector3(pos.current.x - g.pos.x, 0, pos.current.z - g.pos.z)
        const d = dir.length()
        dir.normalize()
        const wobble = new THREE.Vector3(Math.sin(t * 1.3 + g.phase), 0, Math.cos(t * 1.1 + g.phase)).multiplyScalar(0.6)
        g.pos.addScaledVector(dir.add(wobble).normalize(), gSpeed * dt)
        if (d < 1.3 && invuln.current <= 0) {
          invuln.current = 1.6
          st.ghostHit()
          g.pos.copy(randomOpenSpot(pos.current, 26))
        }
      }
      if (ref) {
        ref.position.set(g.pos.x, Math.sin(t * 3 + g.phase) * 0.3 + 0.2, g.pos.z)
        ref.lookAt(pos.current.x, 1, pos.current.z)
      }
    })

    /* zones */
    if (!paused) {
      for (const z of ZONES) {
        const d = Math.hypot(pos.current.x - z.door[0], pos.current.z - z.door[1])
        if (d > 3.2) { if (z.id === 'library') libTimer.current = 0; continue }
        if (z.id === 'chai') st.chai()
        if (z.id === 'cell' && st.interviews.length) st.open({ kind: 'interview', listing: st.interviews[0] })
        if (z.id === 'library' && st.elapsed >= st.libReadyAt) {
          libTimer.current += dt
          if (libTimer.current >= 2.5) { libTimer.current = 0; st.shipped() }
        }
      }
    }
    if (libRing.current) {
      libRing.current.scale.setScalar(0.3 + (libTimer.current / 2.5) * 0.7)
      ;(libRing.current.material as THREE.MeshBasicMaterial).opacity = st.elapsed >= st.libReadyAt ? 0.35 + (libTimer.current / 2.5) * 0.6 : 0.08
    }
    if (beacon.current) {
      beacon.current.visible = st.interviews.length > 0
      beacon.current.rotation.y = t
    }
    if (chaiGlow.current) (chaiGlow.current.material as THREE.MeshBasicMaterial).opacity = st.elapsed >= st.chaiReadyAt ? 0.45 + Math.sin(t * 4) * 0.15 : 0.06
  })

  const cell = ZONES[1], chai = ZONES[2], lib = ZONES[3]
  return (
    <>
      <group ref={player}><PlayerMesh sprinting={sprinting} /></group>
      <group ref={gold} visible={false}><GoldLetter /></group>
      <Particles origin={pos} />
      {Array.from({ length: LETTERS }).map((_, i) => <group key={i} ref={(r) => { letterRefs.current[i] = r }}><Letter /></group>)}
      {Array.from({ length: MAX_GHOSTS }).map((_, i) => <group key={i} ref={(r) => { ghostRefs.current[i] = r }} visible={false}><GhostMesh /></group>)}
      {/* interview beacon */}
      <group ref={beacon} position={[cell.door[0], 0, cell.door[1]]} visible={false}>
        <mesh position={[0, 6, 0]}><cylinderGeometry args={[1.2, 1.6, 12, 20, 1, true]} /><meshBasicMaterial color="#2f7d4f" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}><ringGeometry args={[1.6, 2.6, 32]} /><meshBasicMaterial color="#2f7d4f" transparent opacity={0.7} /></mesh>
      </group>
      <mesh ref={chaiGlow} rotation={[-Math.PI / 2, 0, 0]} position={[chai.door[0], 0.06, chai.door[1]]}><ringGeometry args={[1.8, 2.6, 32]} /><meshBasicMaterial color="#e0952b" transparent opacity={0.4} /></mesh>
      <mesh ref={libRing} rotation={[-Math.PI / 2, 0, 0]} position={[lib.door[0], 0.06, lib.door[1]]}><circleGeometry args={[2.6, 32]} /><meshBasicMaterial color="#4a6fd6" transparent opacity={0.3} /></mesh>
    </>
  )
}

export function World() {
  return (
    <Canvas shadows flat dpr={[1, 1.75]} camera={{ fov: 48, position: [0, 21, 25] }} gl={{ antialias: true }}>
      <color attach="background" args={['#f6d2a8']} />
      <fog attach="fog" args={['#f6d2a8', 40, 95]} />
      <hemisphereLight args={['#fff1dc', '#7d8f5e', 1.15]} />
      <ambientLight intensity={0.25} />
      <directionalLight castShadow position={[-30, 40, 20]} intensity={1.5} color="#ffd8a8" shadow-mapSize={[2048, 2048]} shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={55} shadow-camera-bottom={-55} />
      <Ground />
      {ZONES.map((z) => <Building key={z.id} z={z} />)}
      {TREES.map(([x, z, s], i) => <Tree key={i} x={x} z={z} s={s} />)}
      {[[-6, -12], [6, 12], [-6, 12], [6, -12], [-38, 0], [38, 0]].map(([x, z], i) => <Lamp key={i} x={x} z={z} />)}
      <Game />
    </Canvas>
  )
}
