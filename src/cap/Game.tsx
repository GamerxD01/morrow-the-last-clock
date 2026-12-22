import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Character, type CharName } from '../dungeon/Character'
import { useCap } from './state'
import { BOSS_CLAIMS, type Claim } from './claims'
import { input, bindKeyboard, readMove } from '../arcade/input'
import { sfx } from '../game/sfx'

const R = 17.5 // roof half-size
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
const CHARS: CharName[] = ['Knight', 'Mage', 'Rogue', 'Barbarian', 'Rogue_Hooded', 'Skeleton_Minion']

/* ------------------------------------------------------------------ environment */
function windowTexture(seed: number) {
  const c = document.createElement('canvas')
  c.width = 64; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#1a1526'; g.fillRect(0, 0, 64, 128)
  let s = seed
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
  for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 10) {
    const on = rnd() < 0.45
    g.fillStyle = on ? (rnd() < 0.7 ? '#ffcf7a' : '#9fd8ff') : '#2a2338'
    g.fillRect(x, y, 6, 5)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.NearestFilter
  return t
}

function Sky() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 4; c.height = 256
    const g = c.getContext('2d')!
    const grd = g.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, '#120c24'); grd.addColorStop(0.45, '#3b1d4f'); grd.addColorStop(0.7, '#b1456a'); grd.addColorStop(0.85, '#f08a4b'); grd.addColorStop(1, '#f6c26b')
    g.fillStyle = grd; g.fillRect(0, 0, 4, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return <mesh scale={[-1, 1, 1]}><sphereGeometry args={[160, 32, 16]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} /></mesh>
}

function Skyline() {
  const blds = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number; h: number; tex: THREE.Texture }[] = []
    const texs = [1, 2, 3, 4, 5].map(windowTexture)
    let k = 7
    for (let i = 0; i < 70; i++) {
      k = (k * 16807) % 2147483647
      const a = (i / 70) * Math.PI * 2 + (k % 100) / 300
      const dist = 34 + (k % 40)
      const w = 6 + (k % 7), h = 10 + (k % 34)
      out.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, w, d: 6 + (k % 5), h, tex: texs[i % 5] })
    }
    return out
  }, [])
  return (
    <group>
      {blds.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2 - 22, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial map={b.tex} emissiveMap={b.tex} emissive="#ffffff" emissiveIntensity={0.9} color="#3a3150" />
        </mesh>
      ))}
    </group>
  )
}

function Billboard() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024; c.height = 384
    const g = c.getContext('2d')!
    g.fillStyle = '#17181c'; g.fillRect(0, 0, 1024, 384)
    g.fillStyle = '#e0952b'; g.font = '900 170px "Bricolage Grotesque", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('CAP HUNTER', 512, 160)
    g.fillStyle = '#f3eee3'; g.font = '600 46px "IBM Plex Mono", monospace'
    g.fillText('shoot the cap · spare the real ones', 512, 290)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return (
    <group position={[0, 0, -R - 2]}>
      {[-5, 5].map((x) => <mesh key={x} position={[x, 3, 0]}><boxGeometry args={[0.4, 6, 0.4]} /><meshStandardMaterial color="#2a2338" /></mesh>)}
      <mesh position={[0, 7.5, 0]}><planeGeometry args={[14, 5.25]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={1.1} /></mesh>
    </group>
  )
}

function StringLights() {
  const bulbs = useMemo(() => {
    const out: [number, number, number, string][] = []
    const cols = ['#ffcf7a', '#ff7aa8', '#7ad7ff', '#b4ff7a']
    for (let line = 0; line < 3; line++) {
      const z = -10 + line * 10
      for (let i = 0; i <= 18; i++) {
        const x = -R + (i / 18) * R * 2
        const sag = Math.sin((i / 18) * Math.PI) * 1.2
        out.push([x, 4.6 - sag, z, cols[(i + line) % 4]])
      }
    }
    return out
  }, [])
  return <>{bulbs.map(([x, y, z, c], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.09, 8, 8]} /><meshBasicMaterial color={c} /></mesh>)}</>
}

function Roof() {
  const props = useMemo(() => [
    { p: [-12, 0.8, -12], s: [3, 1.6, 2.2], c: '#8b8fa3' }, { p: [13, 0.8, 8], s: [2.4, 1.6, 3], c: '#8b8fa3' },
    { p: [-14, 0.6, 9], s: [2, 1.2, 2], c: '#6d7186' }, { p: [10, 0.6, -14], s: [3.2, 1.2, 1.4], c: '#6d7186' },
  ], [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[R * 2 + 1, R * 2 + 1]} /><meshStandardMaterial color="#5a5270" roughness={0.95} /></mesh>
      {/* painted helipad-style ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[5.6, 6, 64]} /><meshBasicMaterial color="#e0952b" /></mesh>
      {/* parapet */}
      {[[0, -R, R * 2 + 1, 0.4], [0, R, R * 2 + 1, 0.4], [-R, 0, 0.4, R * 2 + 1], [R, 0, 0.4, R * 2 + 1]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.55, z]} castShadow receiveShadow><boxGeometry args={[w, 1.1, d]} /><meshStandardMaterial color="#544d68" /></mesh>
      ))}
      {props.map((b, i) => (
        <mesh key={i} position={b.p as [number, number, number]} castShadow receiveShadow><boxGeometry args={b.s as [number, number, number]} /><meshStandardMaterial color={b.c} roughness={0.6} metalness={0.3} /></mesh>
      ))}
      <group position={[14, 0, -4]}>
        <mesh position={[0, 2.6, 0]} castShadow><cylinderGeometry args={[1.6, 1.6, 3.2, 20]} /><meshStandardMaterial color="#c9b79a" /></mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <mesh key={i} position={[x, 0.5, z]}><boxGeometry args={[0.2, 1, 0.2]} /><meshStandardMaterial color="#2a2338" /></mesh>)}
      </group>
      <StringLights />
    </group>
  )
}

/* ------------------------------------------------------------------ enemies */
type E = {
  alive: boolean; dying: number; pos: THREE.Vector3; claim: Claim; char: CharName; speed: number; key: number
  set?: (p: { anim?: string; claim?: Claim; char?: CharName; key?: number; shot?: 'cap' | 'real' | null }) => void
}
const POOL = 12

function Enemy({ e }: { e: E }) {
  const [view, setView] = useState<{ anim: string; claim: Claim; char: CharName; key: number; shot: 'cap' | 'real' | null }>({ anim: 'Running_A', claim: e.claim, char: e.char, key: 0, shot: null })
  useEffect(() => { e.set = (p) => setView((v) => ({ ...v, ...p })) }, [e])
  return (
    <group scale={0.85}>
      <Character key={view.key} name={view.char} anim={view.anim} speed={view.anim === 'Running_A' ? 0.9 : 1} />
      <Html position={[0, 3.25, 0]} center distanceFactor={14} zIndexRange={[8, 0]}>
        <div className={`pointer-events-none w-max max-w-[240px] rounded-xl border-2 border-ink px-3 py-1.5 text-center text-[15px] font-bold leading-tight shadow-[3px_3px_0_#17181c] ${view.shot === 'cap' ? 'bg-ok text-paper' : view.shot === 'real' ? 'bg-danger text-paper' : 'bg-[#fbf8f1] text-ink'}`}>
          {view.shot === 'cap' ? '🧢 CAP!' : view.shot === 'real' ? '💔 that was real' : `"${view.claim.text}"`}
        </div>
      </Html>
    </group>
  )
}

/* ------------------------------------------------------------------ boss */
function Boss({ claimRef }: { claimRef: React.MutableRefObject<Claim> }) {
  const boss = useCap((s) => s.boss)
  const [claim, setClaim] = useState(BOSS_CLAIMS[0])
  const [anim, setAnim] = useState('Idle')
  useEffect(() => {
    if (!boss) return
    let i = 0
    const iv = setInterval(() => { i = (i + 1) % BOSS_CLAIMS.length; const c = BOSS_CLAIMS[(i * 7 + Math.floor(Math.random() * 3)) % BOSS_CLAIMS.length]; claimRef.current = c; setClaim(c) }, 2300)
    claimRef.current = BOSS_CLAIMS[0]
    return () => clearInterval(iv)
  }, [boss !== null]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (boss) { setAnim('Cheer'); const t = setTimeout(() => setAnim('Idle'), 1600); return () => clearTimeout(t) } }, [boss?.hp]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!boss) return null
  return (
    <group position={[0, 0, -7]} scale={2.4}>
      <Character name="Barbarian" anim={anim} tint="#2b5fd9" />
      <Html position={[0, 3.2, 0]} center distanceFactor={18} zIndexRange={[9, 0]}>
        <div className="pointer-events-none w-max max-w-[300px] rounded-xl border-2 border-ink bg-[#0a66c2] px-3 py-2 text-center text-[16px] font-bold leading-tight text-white shadow-[3px_3px_0_#17181c]">
          <div className="font-mono text-[10px] uppercase tracking-widest opacity-80">LinkedIn Influencer · {boss.hp}/{boss.max}</div>"{claim.text}"
        </div>
      </Html>
    </group>
  )
}

/* ------------------------------------------------------------------ player + loop */
function Gun({ kick, flash }: { kick: React.MutableRefObject<number>; flash: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const muzzle = useRef<THREE.Mesh>(null)
  const { camera } = useThree()
  useFrame((st, dt) => {
    if (!g.current) return
    kick.current = Math.max(0, kick.current - dt * 6)
    flash.current = Math.max(0, flash.current - dt * 12)
    g.current.position.copy(camera.position)
    g.current.quaternion.copy(camera.quaternion)
    const bob = Math.sin(st.clock.elapsedTime * 2) * 0.006
    g.current.translateX(0.3); g.current.translateY(-0.3 + bob + kick.current * 0.03); g.current.translateZ(-0.75 + kick.current * 0.1)
    g.current.rotateX(kick.current * 0.25)
    if (light.current) light.current.intensity = flash.current * 30
    if (muzzle.current) { muzzle.current.visible = flash.current > 0.2; muzzle.current.rotation.z = Math.random() * 3 }
  })
  return (
    <group ref={g} scale={0.55}>
      <mesh position={[0, 0, 0]}><boxGeometry args={[0.12, 0.16, 0.45]} /><meshStandardMaterial color="#e0952b" roughness={0.4} /></mesh>
      <mesh position={[0, 0.03, -0.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.04, 0.25, 12]} /><meshStandardMaterial color="#17181c" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0, -0.14, 0.08]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.09, 0.2, 0.1]} /><meshStandardMaterial color="#17181c" /></mesh>
      <mesh position={[0, 0.1, 0.02]}><sphereGeometry args={[0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d6452b" /></mesh>
      <mesh ref={muzzle} position={[0, 0.03, -0.46]}><circleGeometry args={[0.09, 6]} /><meshBasicMaterial color="#ffe39a" /></mesh>
      <pointLight ref={light} position={[0, 0.05, -0.5]} color="#ffcf7a" intensity={0} distance={6} />
    </group>
  )
}

function Tracer({ api }: { api: React.MutableRefObject<{ t: number; a: THREE.Vector3; b: THREE.Vector3 }> }) {
  const m = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    const a = api.current
    a.t = Math.max(0, a.t - dt)
    if (!m.current) return
    m.current.visible = a.t > 0
    if (a.t <= 0) return
    const mid = a.a.clone().add(a.b).multiplyScalar(0.5)
    m.current.position.copy(mid)
    m.current.lookAt(a.b)
    m.current.scale.set(1, 1, a.a.distanceTo(a.b))
    ;(m.current.material as THREE.MeshBasicMaterial).opacity = a.t / 0.08
  })
  return <mesh ref={m} visible={false}><boxGeometry args={[0.02, 0.02, 1]} /><meshBasicMaterial color="#ffe39a" transparent /></mesh>
}

function Loop({ onHitMarker }: { onHitMarker: (k: 'cap' | 'real' | 'boss') => void }) {
  const { camera, gl } = useThree()
  const runId = useCap((s) => s.runId)
  const yaw = useRef(0), pitch = useRef(0)
  const pos = useRef(new THREE.Vector3(0, 1.7, 9))
  const kick = useRef(0), flash = useRef(0)
  const tracer = useRef({ t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() })
  const bossClaim = useRef<Claim>(BOSS_CLAIMS[0])
  const enemies = useRef<E[]>(Array.from({ length: POOL }, (_, i) => ({ alive: false, dying: 0, pos: new THREE.Vector3(0, -50, 0), claim: { text: '', cap: false }, char: CHARS[i % CHARS.length], speed: 1, key: 0 })))
  const groups = useRef<(THREE.Group | null)[]>([])
  const spawnT = useRef(0)
  const waveWait = useRef(0)
  const touchLook = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  useEffect(() => bindKeyboard(), [])
  useEffect(() => {
    yaw.current = 0; pitch.current = 0; pos.current.set(0, 1.7, 9)
    enemies.current.forEach((e) => { e.alive = false; e.dying = 0; e.pos.set(0, -50, 0) })
  }, [runId])

  const shoot = (ndc?: THREE.Vector2) => {
    const st = useCap.getState()
    if (st.phase !== 'play' || st.ended) return
    kick.current = 1; flash.current = 1
    sfx('tap')
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc ?? new THREE.Vector2(0, 0), camera)
    const o = ray.ray.origin, d = ray.ray.direction
    let best: { t: number; e?: E; boss?: boolean } | null = null
    const test = (c: THREE.Vector3, r: number) => {
      const t = c.clone().sub(o).dot(d)
      if (t < 0) return null
      const dist = o.clone().addScaledVector(d, t).distanceTo(c)
      return dist < r ? t : null
    }
    for (const e of enemies.current) {
      if (!e.alive || e.dying > 0) continue
      const t1 = test(e.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0.62)
      const t2 = test(e.pos.clone().add(new THREE.Vector3(0, 1.75, 0)), 0.5)
      const t = t1 ?? t2
      if (t !== null && (!best || t < best.t)) best = { t, e }
    }
    if (st.boss) {
      const t = test(new THREE.Vector3(0, 2.4, -7), 1.8)
      if (t !== null && (!best || t < best.t)) best = { t, boss: true }
    }
    tracer.current = { t: 0.08, a: camera.position.clone().add(new THREE.Vector3(0.25, -0.2, 0).applyQuaternion(camera.quaternion)), b: o.clone().addScaledVector(d, best ? best.t : 40) }
    if (!best) { st.shot(null); return }
    if (best.boss) { st.bossHit(bossClaim.current.cap); onHitMarker(bossClaim.current.cap ? 'boss' : 'real'); return }
    const e = best.e!
    e.dying = 1.6
    e.set?.({ anim: 'Death_A', shot: e.claim.cap ? 'cap' : 'real' })
    st.shot({ cap: e.claim.cap, text: e.claim.text })
    onHitMarker(e.claim.cap ? 'cap' : 'real')
  }

  useEffect(() => {
    const el = gl.domElement
    const touch = isTouch()
    const onMove = (ev: MouseEvent) => {
      if (document.pointerLockElement !== el) return
      yaw.current -= ev.movementX * 0.0022
      pitch.current = THREE.MathUtils.clamp(pitch.current - ev.movementY * 0.0022, -1.2, 1.2)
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
      yaw.current -= dx * 0.005; pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.005, -1.2, 1.2)
      L.x = t.clientX; L.y = t.clientY
    }
    const tEnd = (ev: TouchEvent) => {
      const t = ev.changedTouches[0], L = touchLook.current
      if (L && !L.moved) {
        const r = el.getBoundingClientRect()
        shoot(new THREE.Vector2(((t.clientX - r.left) / r.width) * 2 - 1, -((t.clientY - r.top) / r.height) * 2 + 1))
      }
      touchLook.current = null
    }
    window.addEventListener('mousemove', onMove)
    el.addEventListener('mousedown', onDown)
    el.addEventListener('touchstart', tStart, { passive: true })
    el.addEventListener('touchmove', tMove, { passive: true })
    el.addEventListener('touchend', tEnd)
    return () => { window.removeEventListener('mousemove', onMove); el.removeEventListener('mousedown', onDown); el.removeEventListener('touchstart', tStart); el.removeEventListener('touchmove', tMove); el.removeEventListener('touchend', tEnd) }
  }, [gl]) // eslint-disable-line react-hooks/exhaustive-deps

  if (import.meta.env.DEV) (window as unknown as { capdev: unknown }).capdev = { enemies, pos, shoot, yaw, pitch }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useCap.getState()
    const live = st.phase === 'play' && !st.ended

    /* movement: WASD relative to view */
    const mv = live ? readMove() : { x: 0, y: 0, sprint: false }
    const fwd = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x)
    const sp = mv.sprint ? 8 : 5
    pos.current.addScaledVector(fwd, -mv.y * sp * dt).addScaledVector(right, mv.x * sp * dt)
    pos.current.x = THREE.MathUtils.clamp(pos.current.x, -R + 0.8, R - 0.8)
    pos.current.z = THREE.MathUtils.clamp(pos.current.z, -R + 0.8, R - 0.8)
    camera.position.copy(pos.current)
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')
    if (input.keys.has('f') && live) { input.keys.delete('f'); shoot() }
    const ia = input as { attack?: boolean }
    if (ia.attack) { ia.attack = false; if (live) shoot() }

    /* spawning */
    if (live && !st.banner) {
      const alive = enemies.current.filter((e) => e.alive).length
      spawnT.current -= dt
      const cap = Math.min(POOL, 3 + st.wave)
      if (st.waveLeft > 0 && spawnT.current <= 0 && alive < cap) {
        spawnT.current = Math.max(0.55, 2.1 - st.wave * 0.14) * (st.mode === 'hard' ? 0.8 : 1)
        const e = enemies.current.find((x) => !x.alive)
        if (e) {
          const a = Math.random() * Math.PI * 2
          e.pos.set(Math.cos(a) * (R - 1.2), 0, Math.sin(a) * (R - 1.2))
          if (e.pos.distanceTo(new THREE.Vector3(pos.current.x, 0, pos.current.z)) < 9) e.pos.multiplyScalar(-1)
          e.claim = st.draw()
          e.char = CHARS[Math.floor(Math.random() * CHARS.length)]
          e.speed = (1.5 + st.wave * 0.16 + Math.random() * 0.5) * (st.mode === 'hard' ? 1.25 : 1)
          e.alive = true; e.dying = 0; e.key++
          e.set?.({ anim: 'Running_A', claim: e.claim, char: e.char, key: e.key, shot: null })
          useCap.setState({ waveLeft: st.waveLeft - 1 })
        }
      }
      if (st.waveLeft <= 0 && alive === 0 && !st.boss) {
        waveWait.current += dt
        if (waveWait.current > 1.2) { waveWait.current = 0; st.nextWave() }
      } else waveWait.current = 0
    }

    /* enemies */
    const me = new THREE.Vector3(pos.current.x, 0, pos.current.z)
    enemies.current.forEach((e, i) => {
      const g = groups.current[i]
      if (g) g.visible = e.alive
      if (!e.alive) return
      if (e.dying > 0) {
        e.dying -= dt
        if (e.dying <= 0) { e.alive = false; e.pos.set(0, -50, 0) }
      } else if (live) {
        const to = me.clone().sub(e.pos)
        const d = to.length()
        if (d < 1.5) {
          st.reached(e.claim)
          e.dying = 1.2
          e.set?.({ anim: e.claim.cap ? '1H_Melee_Attack_Chop' : 'Cheer', shot: null })
        } else e.pos.addScaledVector(to.normalize(), e.speed * dt)
      }
      if (g) {
        g.position.copy(e.pos)
        g.rotation.y = Math.atan2(me.x - e.pos.x, me.z - e.pos.z)
      }
    })
  })

  return (
    <>
      <Gun kick={kick} flash={flash} />
      <Tracer api={tracer} />
      {enemies.current.map((e, i) => <group key={i} ref={(r) => { groups.current[i] = r }} visible={false}><Enemy e={e} /></group>)}
      <Boss claimRef={bossClaim} />
    </>
  )
}

export function CapWorld({ onHitMarker }: { onHitMarker: (k: 'cap' | 'real' | 'boss') => void }) {
  return (
    <Canvas shadows dpr={[1, 1.6]} camera={{ fov: 72, near: 0.05, far: 400, position: [0, 1.7, 9] }}>
      <fog attach="fog" args={['#2a1838', 30, 120]} />
      <ambientLight intensity={0.95} color="#d2c4ff" />
      <hemisphereLight args={['#ffb38a', '#2a2338', 0.7]} />
      <directionalLight castShadow position={[-20, 18, -30]} intensity={1.4} color="#ffb070" shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} />
      <pointLight position={[0, 5, 0]} color="#ff7aa8" intensity={30} distance={22} />
      <Sky />
      <Skyline />
      <Billboard />
      <Roof />
      <Suspense fallback={null}>
        <Loop onHitMarker={onHitMarker} />
      </Suspense>
    </Canvas>
  )
}

export const preloadCap = () => [...CHARS, 'Barbarian'].forEach((n) => useGLTF.preload(`/models/${n}.glb`))
