import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Character, Prop, type CharName } from './Character'
import { classById } from './classes'
import { useArcade } from '../arcade/state'
import { bindKeyboard, input, readMove } from '../arcade/input'
import { burst, fx } from '../arcade/fx'
import { sfx } from '../game/sfx'

/* ------------------------------------------------------------------ layout */
const T = 4
const HALF = 18
const C = { tavern: new THREE.Vector3(-12, 0, 10), rohan: new THREE.Vector3(-13.5, 0, 13.2), library: new THREE.Vector3(12, 0, 10), boss: new THREE.Vector3(0, 0, -25) }
const PILLARS: [number, number][] = [[-10, -6], [10, -6]]
const BOXES: [number, number, number, number][] = [ // x, z, halfW, halfD
  [-12, 11.4, 2.2, 0.9], // tavern table
  [12, 11.4, 2.2, 0.9], // library desk
  [11, 16.6, 2.2, 0.8], [15, 16.6, 1.6, 0.8], // shelves
  [14.6, -14.6, 1.4, 1.4], [-14.6, -14.6, 1.6, 1.6], // barrels / crates
]
const SPAWNS = [new THREE.Vector3(0, 0, 16.5), new THREE.Vector3(-16.5, 0, 0), new THREE.Vector3(16.5, 0, 0)]

const inArena = (x: number, z: number) => Math.abs(x) < HALF - 0.8 && Math.abs(z) < HALF - 0.8
const inDoor = (x: number, z: number) => Math.abs(x) < 1.4 && z <= -16.9 && z >= -19.2
const inChamber = (x: number, z: number) => Math.abs(x) < 5.1 && z <= -18.6 && z >= -29.1
function walkable(x: number, z: number, gateOpen: boolean, r = 0.55) {
  const okArea = inArena(x, z) || ((gateOpen || inChamber(x, z) || inDoor(x, z)) && (inDoor(x, z) || inChamber(x, z)))
  if (!okArea) return false
  for (const [px, pz] of PILLARS) if (Math.hypot(x - px, z - pz) < 1 + r) return false
  for (const [bx, bz, hw, hd] of BOXES) if (Math.abs(x - bx) < hw + r && Math.abs(z - bz) < hd + r) return false
  if (Math.hypot(x - C.boss.x, z - C.boss.z) < 1.2 + r) return false
  return true
}

/* ------------------------------------------------------------------ static level */
function Floor() {
  const tiles: JSX.Element[] = []
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) tiles.push(<Prop key={`f${i}_${j}`} name="floor_tile_large" position={[i * T, 0, j * T]} />)
  for (let i = -1; i <= 1; i++) for (let j = 0; j < 3; j++) tiles.push(<Prop key={`c${i}_${j}`} name="floor_tile_large" position={[i * T, 0, -20 - j * T]} />)
  return <>{tiles}</>
}

function Walls() {
  const w: JSX.Element[] = []
  for (let i = -4; i <= 4; i++) {
    const p = i * T
    w.push(<Prop key={`n${i}`} name={i === 0 ? 'wall_doorway' : 'wall'} position={[p, 0, -HALF]} />)
    w.push(<Prop key={`s${i}`} name={i === 0 ? 'wall_doorway' : 'wall'} position={[p, 0, HALF]} rotation={[0, Math.PI, 0]} />)
    w.push(<Prop key={`w${i}`} name={i === 0 ? 'wall_doorway' : 'wall'} position={[-HALF, 0, p]} rotation={[0, Math.PI / 2, 0]} />)
    w.push(<Prop key={`e${i}`} name={i === 0 ? 'wall_doorway' : 'wall'} position={[HALF, 0, p]} rotation={[0, -Math.PI / 2, 0]} />)
  }
  for (let j = 0; j < 3; j++) {
    w.push(<Prop key={`cw${j}`} name="wall" position={[-6, 0, -20 - j * T]} rotation={[0, Math.PI / 2, 0]} />)
    w.push(<Prop key={`ce${j}`} name="wall" position={[6, 0, -20 - j * T]} rotation={[0, -Math.PI / 2, 0]} />)
  }
  for (let i = -1; i <= 1; i++) w.push(<Prop key={`cb${i}`} name="wall" position={[i * T, 0, -30]} />)
  return <>{w}</>
}

function Torch({ p, r }: { p: [number, number, number]; r: number }) {
  const light = useRef<THREE.PointLight>(null)
  const seed = useRef(Math.random() * 10)
  useFrame(({ clock }) => { if (light.current) light.current.intensity = 26 + Math.sin(clock.elapsedTime * 9 + seed.current) * 3 + Math.sin(clock.elapsedTime * 23 + seed.current) * 2 })
  const fwd = new THREE.Vector3(Math.sin(r), 0, Math.cos(r)).multiplyScalar(1.2)
  return (
    <>
      <Prop name="torch_mounted" position={p} rotation={[0, r, 0]} />
      <pointLight ref={light} position={[p[0] + fwd.x, p[1] + 0.8, p[2] + fwd.z]} color="#ff9a3c" intensity={26} distance={15} decay={1.6} />
    </>
  )
}

function Level() {
  return (
    <group>
      <Floor />
      <Walls />
      <Torch p={[-8, 2.4, -17.5]} r={0} />
      <Torch p={[8, 2.4, -17.5]} r={0} />
      <Torch p={[-8, 2.4, 17.5]} r={Math.PI} />
      <Torch p={[8, 2.4, 17.5]} r={Math.PI} />
      <Torch p={[-17.5, 2.4, -8]} r={Math.PI / 2} />
      <Torch p={[17.5, 2.4, 8]} r={-Math.PI / 2} />
      <Torch p={[-5.5, 2.4, -26]} r={Math.PI / 2} />
      {PILLARS.map(([x, z]) => <Prop key={`${x}${z}`} name="pillar" position={[x, 0, z]} />)}
      {/* tavern = chai tapri */}
      <Prop name="table_long_decorated_A" position={[-12, 0, 11.4]} />
      <Prop name="chair" position={[-13.5, 0, 13.4]} rotation={[0, Math.PI, 0]} />
      <Prop name="banner_patternA_yellow" position={[-12, 0, 17.4]} rotation={[0, Math.PI, 0]} />
      {/* library = take-homes */}
      <Prop name="table_long_decorated_A" position={[12, 0, 11.4]} />
      <Prop name="shelf_large" position={[11, 0, 16.6]} rotation={[0, Math.PI, 0]} />
      <Prop name="shelf_large" position={[15, 0, 16.6]} rotation={[0, Math.PI, 0]} />
      <Prop name="candle_lit" position={[12, 1.7, 11.4]} />
      {/* clutter */}
      <Prop name="barrel_large" position={[14.6, 0, -14.6]} />
      <Prop name="crates_stacked" position={[-14.6, 0, -14.6]} />
      <Prop name="box_stacked" position={[15.5, 0, -10]} />
      <Prop name="banner_red" position={[-4, 0, -17.4]} />
      <Prop name="banner_red" position={[4, 0, -17.4]} />
      {/* interview chamber */}
      <Prop name="chest_gold" position={[0, 0, -28.5]} />
      <Prop name="coin_stack_large" position={[-3, 0, -28.6]} />
      <Prop name="coin_stack_large" position={[3, 0, -28.6]} />
      <Prop name="banner_patternA_yellow" position={[0, 0, -29.4]} />
      <group position={[C.boss.x, 0, C.boss.z]}><Character name="Skeleton_Mage" anim="Idle_B" /></group>
      <group position={[C.rohan.x, 0.15, C.rohan.z + 0.2]} rotation={[0, Math.PI, 0]}><Character name="Rogue_Hooded" anim="Sit_Chair_Idle" /></group>
      <Labels />
    </group>
  )
}

function Label({ p, text, sub }: { p: [number, number, number]; text: string; sub?: string }) {
  return (
    <Html position={p} center distanceFactor={18} zIndexRange={[5, 0]}>
      <div className="pointer-events-none whitespace-nowrap rounded border-2 border-ink bg-parchment px-2 py-0.5 text-center font-mono text-[11px] font-bold text-ink">
        {text}{sub && <div className="font-normal text-ink-2">{sub}</div>}
      </div>
    </Html>
  )
}
function Labels() {
  const questCaps = useArcade((s) => s.questCaps)
  const questDone = useArcade((s) => s.questDone)
  const interviews = useArcade((s) => s.interviews.length)
  return (
    <>
      <Label p={[-12, 4.6, 11]} text="CHAI TAPRI" sub="restore sanity" />
      <Label p={[-13.5, 3.8, 13.5]} text="ROHAN BHAIYA" sub={questDone ? 'referral given ✓' : `side quest: cap 3 scams (${Math.min(questCaps, 3)}/3)`} />
      <Label p={[12, 4.6, 11]} text="LIBRARY" sub="ship a take-home: x1.5" />
      <Label p={[0, 6.2, -18]} text={interviews ? 'INTERVIEW: GATE OPEN' : 'INTERVIEW CHAMBER'} sub={interviews ? `${interviews} invite${interviews > 1 ? 's' : ''} waiting` : 'apply to real listings to unlock'} />
    </>
  )
}

/* ------------------------------------------------------------------ actors */
type EnemyS = { alive: boolean; pos: THREE.Vector3; hp: number; state: 'spawn' | 'chase' | 'attack' | 'hit' | 'dead'; t: number; anim: string; setAnim?: (a: string) => void; setTag?: (t: string) => void; dropped: boolean; hitDone: boolean; speedMul: number }
const MAX_ENEMIES = 9

function Enemy({ s }: { s: EnemyS }) {
  const g = useRef<THREE.Group>(null)
  const [anim, setAnim] = useState(s.anim)
  const [tag, setTag] = useState('')
  useEffect(() => { s.setAnim = (a: string) => { if (s.anim !== a) { s.anim = a; setAnim(a) } }; s.setTag = setTag }, [s])
  useFrame(() => { if (g.current) g.current.visible = s.alive })
  return (
    <group ref={g} visible={false}>
      <group name="facing"><Character name="Skeleton_Minion" anim={anim} speed={anim.startsWith('Running') ? 1.1 : 1} /></group>
      {tag && anim !== 'Death_A' && (
        <Html position={[0, 3.1, 0]} center distanceFactor={14} zIndexRange={[4, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-ink bg-parchment px-2 py-0.5 font-mono text-[10px] text-ink shadow-[1px_1px_0_#17181c]">{tag}</div>
        </Html>
      )}
    </group>
  )
}

type Scroll = { active: boolean; pos: THREE.Vector3; born: number }
function ScrollMesh({ s }: { s: Scroll }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    g.current.visible = s.active
    g.current.position.set(s.pos.x, 1.1 + Math.sin(clock.elapsedTime * 3 + s.born) * 0.18, s.pos.z)
    g.current.rotation.y = clock.elapsedTime * 1.6 + s.born
  })
  return (
    <group ref={g} visible={false}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.18, 0.18, 1.1, 12]} /><meshStandardMaterial color="#efe3c8" emissive="#ffd38a" emissiveIntensity={0.5} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.2, 0.05, 6, 16]} /><meshStandardMaterial color="#c0392b" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]}><ringGeometry args={[0.45, 0.7, 24]} /><meshBasicMaterial color="#ffd38a" transparent opacity={0.7} /></mesh>
      <pointLight color="#ffd38a" intensity={4} distance={4} />
    </group>
  )
}

const TAGS = ['Seen ✓✓', 'Will get back to you', 'Position on hold', "We'll keep your resume on file", 'Typing…', 'Hiring freeze', 'Let me check with the team', 'Unpaid trial week?', 'Reschedule pls', 'Kindly revert']

const PARTICLES = 24
function Sparks({ origin }: { origin: React.MutableRefObject<THREE.Vector3> }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const parts = useRef(Array.from({ length: PARTICLES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 })))
  const last = useRef(0)
  const color = useRef(new THREE.Color())
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const b = fx.burst
    if (b && b.at !== last.current) {
      last.current = b.at
      color.current.set(b.color)
      const x = b.x ?? origin.current.x, z = b.z ?? origin.current.z
      parts.current.forEach((pt) => { pt.p.set(x, 1.4, z); pt.v.set((Math.random() - 0.5) * 8, 3 + Math.random() * 6, (Math.random() - 0.5) * 8); pt.life = 0.7 })
    }
    parts.current.forEach((pt, i) => {
      const m = refs.current[i]
      if (!m) return
      if (pt.life <= 0) { m.visible = false; return }
      pt.life -= dt; pt.v.y -= 20 * dt; pt.p.addScaledVector(pt.v, dt)
      m.visible = true; m.position.copy(pt.p); m.scale.setScalar(Math.max(0.01, pt.life * 1.3))
      ;(m.material as THREE.MeshBasicMaterial).color.copy(color.current)
    })
  })
  return <>{Array.from({ length: PARTICLES }).map((_, i) => <mesh key={i} ref={(r) => { refs.current[i] = r }} visible={false}><octahedronGeometry args={[0.16, 0]} /><meshBasicMaterial /></mesh>)}</>
}

function Slash({ api }: { api: React.MutableRefObject<{ t: number; yaw: number; pos: THREE.Vector3; color: string }> }) {
  const m = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    const a = api.current
    if (!m.current) return
    a.t = Math.max(0, a.t - dt)
    m.current.visible = a.t > 0
    if (a.t <= 0) return
    m.current.position.set(a.pos.x, 1.3, a.pos.z)
    m.current.rotation.set(-Math.PI / 2, 0, -a.yaw + Math.PI / 2 + (0.22 - a.t) * 6)
    ;(m.current.material as THREE.MeshBasicMaterial).opacity = (a.t / 0.22) * 0.85
    ;(m.current.material as THREE.MeshBasicMaterial).color.set(a.color)
  })
  return <mesh ref={m} visible={false}><ringGeometry args={[1.6, 2.6, 32, 1, -0.9, 1.8]} /><meshBasicMaterial transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>
}

type Orb = { active: boolean; pos: THREE.Vector3; vel: THREE.Vector3; life: number }

/* ------------------------------------------------------------------ main loop */
function Game() {
  const { camera } = useThree()
  const runId = useArcade((s) => s.runId)
  const clsId = useArcade((s) => s.cls)
  const cls = classById(clsId)
  const player = useRef<THREE.Group>(null)
  const facing = useRef<THREE.Group>(null)
  const pos = useRef(new THREE.Vector3(0, 0, 6))
  const vel = useRef(new THREE.Vector3())
  const yaw = useRef(Math.PI)
  const [anim, setAnimS] = useState({ a: 'Idle', n: 0 })
  const animRef = useRef('Idle')
  const setAnim = (a: string) => setAnimS((p) => ({ a, n: p.n + 1 }))
  const lock = useRef(0) // attack/hit animation lock
  const atkCd = useRef(0)
  const invuln = useRef(0)
  const libT = useRef(0)
  const rohanCd = useRef(0)
  const lockedCd = useRef(0)
  const spawnT = useRef(2)
  const enemies = useRef<EnemyS[]>(Array.from({ length: MAX_ENEMIES }, () => ({ alive: false, pos: new THREE.Vector3(), hp: 2, state: 'spawn', t: 0, anim: 'Idle', dropped: false, hitDone: false, speedMul: 1 })))
  const scrolls = useRef<Scroll[]>(Array.from({ length: 12 }, () => ({ active: false, pos: new THREE.Vector3(), born: Math.random() * 10 })))
  const orbs = useRef<Orb[]>(Array.from({ length: 6 }, () => ({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 })))
  const orbRefs = useRef<(THREE.Mesh | null)[]>([])
  const gate = useRef<THREE.Group>(null)
  const libRing = useRef<THREE.Mesh>(null)
  const attackQueued = useRef(false)
  const slash = useRef({ t: 0, yaw: 0, pos: new THREE.Vector3(), color: '#fff3d6' })

  if (import.meta.env.DEV) (window as unknown as { dun: unknown }).dun = { pos, enemies, scrolls }
  const play = (a: string) => { if (animRef.current !== a) { animRef.current = a; setAnim(a) } }

  useEffect(() => bindKeyboard(), [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!e.repeat && (e.key === ' ' || e.key.toLowerCase() === 'f')) attackQueued.current = true }
    const m = (e: MouseEvent) => { if ((e.target as HTMLElement)?.tagName === 'CANVAS') attackQueued.current = true }
    window.addEventListener('keydown', k)
    window.addEventListener('mousedown', m)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mousedown', m) }
  }, [])
  useEffect(() => {
    pos.current.set(0, 0, 6)
    enemies.current.forEach((e) => { e.alive = false })
    scrolls.current.forEach((s, i) => { s.active = i < 3; if (i < 3) s.pos.set([-6, 6, 0][i], 0, [2, 2, 12][i]) })
    spawnT.current = 2
  }, [runId])
  // touch attack button writes input flag
  useEffect(() => { const iv = setInterval(() => { if ((input as { attack?: boolean }).attack) { attackQueued.current = true; (input as { attack?: boolean }).attack = false } }, 30); return () => clearInterval(iv) }, [])

  const dropScroll = (p: THREE.Vector3) => {
    const s = scrolls.current.find((x) => !x.active)
    if (!s) return
    s.active = true
    s.pos.set(p.x, 0, p.z)
  }

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useArcade.getState()
    const t = state.clock.elapsedTime
    const paused = st.phase !== 'play' || !!st.overlay || st.dying
    const gateOpen = st.interviews.length > 0
    if (!paused) st.tick(dt)

    /* ---- player ---- */
    const mv = paused ? { x: 0, y: 0, sprint: false } : readMove()
    const moving = Math.hypot(mv.x, mv.y) > 0.1
    const sprint = mv.sprint && moving
    if (sprint) st.addHeat(dt * 16)
    lock.current = Math.max(0, lock.current - dt)
    atkCd.current = Math.max(0, atkCd.current - dt)
    invuln.current = Math.max(0, invuln.current - dt)
    const speed = (sprint ? 9.5 : 5.6) * cls.speed * (lock.current > 0 ? 0.35 : 1)
    vel.current.lerp(new THREE.Vector3(mv.x, 0, mv.y).multiplyScalar(speed), Math.min(1, dt * 14))
    const nx = pos.current.x + vel.current.x * dt, nz = pos.current.z + vel.current.z * dt
    if (walkable(nx, pos.current.z, gateOpen)) pos.current.x = nx
    if (walkable(pos.current.x, nz, gateOpen)) pos.current.z = nz
    if (moving) {
      const target = Math.atan2(mv.x, mv.y)
      let d = target - yaw.current
      d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
      yaw.current += d * Math.min(1, dt * 16)
    }
    if (player.current) {
      player.current.position.copy(pos.current)
      player.current.rotation.y = yaw.current
      player.current.visible = invuln.current <= 0 || Math.floor(t * 14) % 2 === 0
    }

    /* attack */
    if (attackQueued.current && !paused && atkCd.current <= 0) {
      attackQueued.current = false
      atkCd.current = cls.ranged ? 0.55 : 0.5
      lock.current = 0.42
      animRef.current = '' // force restart of the one-shot clip
      play(cls.attack)
      sfx('tap')
      const fwd = new THREE.Vector3(Math.sin(yaw.current), 0, Math.cos(yaw.current))
      if (cls.ranged) {
        const o = orbs.current.find((x) => !x.active)
        if (o) { o.active = true; o.life = 1.2; o.pos.copy(pos.current).add(new THREE.Vector3(0, 1.4, 0)).addScaledVector(fwd, 0.8); o.vel.copy(fwd).multiplyScalar(18) }
      } else {
        slash.current = { t: 0.22, yaw: yaw.current, pos: pos.current.clone().addScaledVector(fwd, 0.4), color: cls.id === 'barbarian' ? '#ffb38a' : cls.id === 'rogue' ? '#c8ffd9' : '#fff3d6' }
        setTimeout(() => {
          for (const e of enemies.current) {
            if (!e.alive || e.state === 'dead' || e.state === 'spawn') continue
            const to = new THREE.Vector3().subVectors(e.pos, pos.current)
            const d = to.length()
            if (d < cls.reach && fwd.dot(to.normalize()) > 0.25) damage(e, cls.dmg, to)
          }
        }, 170)
      }
    } else if (paused) attackQueued.current = false
    if (st.dying) play('Death_A')
    else if (lock.current <= 0) play(moving ? (sprint ? 'Running_A' : 'Running_B') : 'Idle')

    /* camera */
    const inCh = pos.current.z < -17.5
    const camT = inCh ? new THREE.Vector3(pos.current.x * 0.5, 15, pos.current.z + 4.5) : new THREE.Vector3(pos.current.x, 9.2, pos.current.z + 9.6)
    camera.position.lerp(camT, Math.min(1, dt * 5))
    if (fx.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * fx.shake
      camera.position.y += (Math.random() - 0.5) * fx.shake * 0.8
      fx.shake = Math.max(0, fx.shake - dt * 2)
    }
    camera.lookAt(inCh ? pos.current.x * 0.5 : pos.current.x, 1.4, pos.current.z - (inCh ? 2.4 : 1.6))

    /* ---- orbs (mage) ---- */
    orbs.current.forEach((o, i) => {
      const m = orbRefs.current[i]
      if (o.active && !paused) {
        o.life -= dt
        o.pos.addScaledVector(o.vel, dt)
        if (o.life <= 0 || !inArena(o.pos.x, o.pos.z)) o.active = false
        for (const e of enemies.current) {
          if (!o.active || !e.alive || e.state === 'dead' || e.state === 'spawn') continue
          if (Math.hypot(e.pos.x - o.pos.x, e.pos.z - o.pos.z) < 1) { damage(e, cls.dmg, o.vel.clone().normalize()); o.active = false }
        }
      }
      if (m) { m.visible = o.active; m.position.copy(o.pos); m.scale.setScalar(0.8 + Math.sin(t * 30) * 0.15) }
    })

    /* ---- enemies: recruiters who ghost you ---- */
    if (!paused) {
      const hell = st.mode === 'hell' ? 2 : 0
      const maxAlive = Math.min(MAX_ENEMIES, 2 + hell + Math.floor(st.elapsed / 22))
      spawnT.current -= dt
      const alive = enemies.current.filter((e) => e.alive).length
      if (spawnT.current <= 0 && alive < maxAlive) {
        spawnT.current = Math.max(1.2, 4 - st.elapsed / 40)
        const e = enemies.current.find((x) => !x.alive)
        if (e) {
          const sp = SPAWNS[Math.floor(Math.random() * SPAWNS.length)]
          Object.assign(e, { alive: true, hp: 2 + (st.elapsed > 90 ? 1 : 0), state: 'spawn', t: 1.1, dropped: false, hitDone: false, speedMul: 0.85 + Math.random() * 0.35 })
          e.pos.copy(sp).add(new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2))
          e.setAnim?.('Spawn_Ground')
          e.setTag?.(TAGS[Math.floor(Math.random() * TAGS.length)])
        }
      }
    }
    const eSpeed = (2.6 + st.elapsed / 70 + st.heat / 35) * (st.mode === 'hell' ? 1.15 : 1)
    enemies.current.forEach((e, i) => {
      if (!e.alive || paused) return
      e.t -= dt
      const to = new THREE.Vector3(pos.current.x - e.pos.x, 0, pos.current.z - e.pos.z)
      const d = to.length()
      if (e.state === 'spawn') { if (e.t <= 0) { e.state = 'chase'; e.setAnim?.('Running_A') } }
      else if (e.state === 'chase') {
        // separation so they don't stack
        for (let j = 0; j < enemies.current.length; j++) {
          const o = enemies.current[j]
          if (j === i || !o.alive) continue
          const dd = e.pos.distanceTo(o.pos)
          if (dd < 1.2 && dd > 0.001) e.pos.addScaledVector(new THREE.Vector3().subVectors(e.pos, o.pos).normalize(), (1.2 - dd) * 0.5)
        }
        if (d > 1.5) {
          to.normalize()
          const nx2 = e.pos.x + to.x * eSpeed * e.speedMul * dt, nz2 = e.pos.z + to.z * eSpeed * e.speedMul * dt
          if (walkable(nx2, e.pos.z, false, 0.45)) e.pos.x = nx2
          else e.pos.z += Math.sign(to.z || 1) * eSpeed * dt
          if (walkable(e.pos.x, nz2, false, 0.45)) e.pos.z = nz2
          else e.pos.x += Math.sign(to.x || 1) * eSpeed * dt
        } else { e.state = 'attack'; e.t = 0.9; e.hitDone = false; e.setAnim?.('1H_Melee_Attack_Chop') }
      } else if (e.state === 'attack') {
        if (!e.hitDone && e.t < 0.5) {
          e.hitDone = true
          if (d < 2 && invuln.current <= 0) {
            invuln.current = 1.0
            st.hurt(Math.round(9 * (100 / cls.hp)))
            lock.current = 0.3
            animRef.current = ''
            play('Hit_A')
          }
        }
        if (e.t <= 0) { e.state = 'chase'; e.setAnim?.('Running_A') }
      } else if (e.state === 'hit') { if (e.t <= 0) { e.state = 'chase'; e.setAnim?.('Running_A') } }
      else if (e.state === 'dead') {
        if (!e.dropped && e.t < 1.2) { e.dropped = true; if (Math.random() < 0.75) dropScroll(e.pos) }
        if (e.t <= 0) e.alive = false
      }
      // face the player
      const ref = enemyGroups.current[i]
      if (ref) { ref.position.copy(e.pos); if (e.state !== 'dead') ref.rotation.y = Math.atan2(to.x, to.z) }
    })

    /* ---- scrolls (listings) ---- */
    if (!paused) {
      // ambient drops + hiring drive
      const ambient = scrolls.current.filter((s) => s.active).length
      if (ambient < (st.elapsed < st.driveUntil ? 7 : 2) && Math.random() < dt * (st.elapsed < st.driveUntil ? 3 : 0.25)) {
        for (let k = 0; k < 20; k++) {
          const p = new THREE.Vector3((Math.random() * 2 - 1) * 15, 0, (Math.random() * 2 - 1) * 15)
          if (walkable(p.x, p.z, false, 1) && p.distanceTo(pos.current) > 5) { dropScroll(p); break }
        }
      }
      for (const s of scrolls.current) {
        if (s.active && Math.hypot(s.pos.x - pos.current.x, s.pos.z - pos.current.z) < 1.5) {
          const listing = st.draw()
          if (listing) { s.active = false; st.open({ kind: 'listing', listing }); break }
        }
      }
    }

    /* ---- zones ---- */
    if (!paused) {
      if (pos.current.distanceTo(C.tavern) < 3) st.chai()
      rohanCd.current -= dt
      if (pos.current.distanceTo(C.rohan) < 3.2 && rohanCd.current <= 0) {
        rohanCd.current = 6
        if (st.questDone) st.pop("Rohan bhaiya: 'Already referred you. Go crack it.'")
        else if (st.questCaps >= 3) st.questTalk()
        else st.pop(`Rohan bhaiya: 'Cap ${3 - st.questCaps} more scam scroll${3 - st.questCaps > 1 ? 's' : ''} and I'll refer you.'`)
      }
      if (pos.current.distanceTo(C.library) < 3 && st.elapsed >= st.libReadyAt) {
        libT.current += dt
        if (libT.current >= 2.5) { libT.current = 0; st.shipped() }
      } else libT.current = Math.max(0, libT.current - dt * 2)
      lockedCd.current -= dt
      if (inDoor(pos.current.x, pos.current.z - 0.6) && !gateOpen && lockedCd.current <= 0 && !inChamber(pos.current.x, pos.current.z)) { lockedCd.current = 5; st.pop('Gate locked. Apply to real listings to get an interview invite.') }
      if (gateOpen && inChamber(pos.current.x, pos.current.z) && pos.current.distanceTo(C.boss) < 4) st.open({ kind: 'interview', listing: st.interviews[0] })
    }
    if (gate.current) {
      const y = gate.current.position.y
      gate.current.position.y = THREE.MathUtils.lerp(y, gateOpen ? 4.2 : 0, Math.min(1, dt * 3))
    }
    if (libRing.current) {
      libRing.current.scale.setScalar(0.35 + (libT.current / 2.5) * 0.65)
      ;(libRing.current.material as THREE.MeshBasicMaterial).opacity = st.elapsed >= st.libReadyAt ? 0.35 + (libT.current / 2.5) * 0.5 : 0.06
    }
  })

  function damage(e: EnemyS, dmg: number, dir: THREE.Vector3) {
    e.hp -= dmg
    burst(e.hp <= 0 ? '#efe3c8' : '#ffd38a', e.pos.x, e.pos.z)
    fx.shake = Math.max(fx.shake, e.hp <= 0 ? 0.25 : 0.12)
    e.pos.addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), 0.9)
    if (e.hp <= 0) {
      e.state = 'dead'; e.t = 1.6
      e.setAnim?.('Death_A')
      useArcade.getState().killed()
      sfx('good')
    } else {
      e.state = 'hit'; e.t = 0.35
      e.setAnim?.('Hit_A')
    }
  }
  const enemyGroups = useRef<(THREE.Group | null)[]>([])

  return (
    <>
      <group ref={player}><group ref={facing}><Character name={cls.char as CharName} anim={anim.a} nonce={anim.n} speed={anim.a === cls.attack ? 1.6 : 1} /></group></group>
      {enemies.current.map((e, i) => <group key={i} ref={(r) => { enemyGroups.current[i] = r }}><EnemyFollow s={e} /></group>)}
      {scrolls.current.map((s, i) => <ScrollMesh key={i} s={s} />)}
      {orbs.current.map((_, i) => (
        <mesh key={i} ref={(r) => { orbRefs.current[i] = r }} visible={false}>
          <sphereGeometry args={[0.28, 12, 12]} /><meshBasicMaterial color="#8fd3ff" />
        </mesh>
      ))}
      {/* locked gate */}
      <group ref={gate} position={[0, 0, -18]}>
        <mesh position={[0, 1.8, 0]}><boxGeometry args={[2.6, 3.6, 0.3]} /><meshStandardMaterial color="#5a2a24" emissive="#c0392b" emissiveIntensity={0.25} /></mesh>
      </group>
      <mesh ref={libRing} rotation={[-Math.PI / 2, 0, 0]} position={[C.library.x, 0.08, C.library.z]}><circleGeometry args={[2.4, 32]} /><meshBasicMaterial color="#6f9bff" transparent opacity={0.3} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[C.tavern.x, 0.08, C.tavern.z]}><ringGeometry args={[1.9, 2.5, 32]} /><meshBasicMaterial color="#e0952b" transparent opacity={0.45} /></mesh>
      <InterviewBeam />
      <Sparks origin={pos} />
      <Slash api={slash} />
    </>
  )
}

/** enemy position is applied by the parent group ref each frame (rotation), position here */
function EnemyFollow({ s }: { s: EnemyS }) {
  return <Enemy s={s} />
}

function InterviewBeam() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const on = useArcade.getState().interviews.length > 0
    if (!g.current) return
    g.current.visible = on
    g.current.rotation.y = clock.elapsedTime
  })
  return (
    <group ref={g} position={[C.boss.x, 0, C.boss.z]} visible={false}>
      <mesh position={[0, 5, 0]}><cylinderGeometry args={[1.4, 1.9, 10, 20, 1, true]} /><meshBasicMaterial color="#4fd18b" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}><ringGeometry args={[2, 3, 32]} /><meshBasicMaterial color="#4fd18b" transparent opacity={0.7} /></mesh>
    </group>
  )
}

export function DungeonWorld() {
  return (
    <Canvas shadows dpr={[1, 1.6]} camera={{ fov: 52, position: [0, 11.5, 17] }}>
      <color attach="background" args={['#120f17']} />
      <fog attach="fog" args={['#120f17', 16, 40]} />
      <ambientLight intensity={0.55} color="#a99cff" />
      <hemisphereLight args={['#ffd9b0', '#2a2030', 0.5]} />
      <directionalLight castShadow position={[8, 18, 10]} intensity={0.9} color="#ffd9b0" shadow-mapSize={[2048, 2048]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-34} />
      <Suspense fallback={null}>
        <Level />
        <Game />
      </Suspense>
    </Canvas>
  )
}

const ALL = ['Knight', 'Mage', 'Rogue', 'Barbarian', 'Rogue_Hooded', 'Skeleton_Minion', 'Skeleton_Mage', 'floor_tile_large', 'wall', 'wall_doorway', 'torch_mounted', 'pillar', 'table_long_decorated_A', 'chair', 'banner_patternA_yellow', 'shelf_large', 'candle_lit', 'barrel_large', 'crates_stacked', 'box_stacked', 'banner_red', 'chest_gold', 'coin_stack_large']
export const preloadDungeon = () => ALL.forEach((n) => useGLTF.preload(`/models/${n}.glb`))
