import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Html, Sparkles, useGLTF, useTexture } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { Character } from '../dungeon/Character'
import { input, bindKeyboard, readMove } from '../arcade/input'
import { sfx } from '../game/sfx'
import { hashString, mulberry32 } from '../game/rng'
import { useBoss, type Claim } from '../boss/store'
import { speak } from '../boss/voice'
import type { BossSpec } from '../boss/types'
import { NPCS, ID_CARD, useQuests, talkTo, dialogKey, progress } from './npcs'

/* ------------------------------------------------------------------ shared state for the HUD */
export const ps = {
  stamina: 100, lock: false, prompt: '', stance: 'truth' as 'lie' | 'truth', bossNear: false,
  navAngle: 0, navDist: 0, navLabel: '', shake: 0, paused: false, perfect: 0, phone: false,
}
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

const ENEMY_CHARS = ['q_King', 'q_Astronaut', 'q_Witch', 'q_Punk', 'q_Hoodie', 'q_Adventurer', 'q_Beach', 'q_SciFi', 'q_Suit', 'q_Casual', 'q_Woman', 'q_PunkGirl', 'q_Farmer', 'q_Business']
const PLAYER = 'q_Hooded'
const R = 70
const ARENA = new THREE.Vector3(0, 0, -36)
const ARENA_R = 15
const BONFIRE = new THREE.Vector3(0, 0, 42)
const BOSS_SCALE = 2.7
const W = (n: string) => (n.startsWith('ph_') ? `/ph/${n.slice(3)}.glb` : `/w/${n}.glb`)

type Box = { x0: number; x1: number; z0: number; z1: number; top: number }
type Item = { p: [number, number, number]; r: number; s: number }

/* ------------------------------------------------------------------ world layout */
const PATHS: [number, number, number, number][] = [
  [0, 46, 0, -22], [0, 18, -44, 4], [0, 10, 44, 2], [-8, -6, -30, -44],
]
const distSeg = (x: number, z: number, [ax, az, bx, bz]: [number, number, number, number]) => {
  const dx = bx - ax, dz = bz - az
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - (ax + t * dx), z - (az + t * dz))
}
const nearPath = (x: number, z: number, d: number) => PATHS.some((s) => distSeg(x, z, s) < d)

export function buildRealm(spec: BossSpec) {
  const r = mulberry32(hashString(spec.name + spec.problem))
  const boxes: Box[] = []
  const box = (x: number, z: number, w: number, d: number, top = 6) => boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top })
  const scatter: Record<string, Item[]> = {}
  const put = (m: string, x: number, z: number, s = 1, rot = r() * Math.PI * 2, y = 0) => { (scatter[m] ??= []).push({ p: [x, y, z], r: rot, s }) }
  const clear = (x: number, z: number) =>
    Math.hypot(x - BONFIRE.x, z - BONFIRE.z) > 15 && Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA_R + 4 && !nearPath(x, z, 3.2) &&
    Math.hypot(x + 46, z - 4) > 6 && Math.hypot(x - 46, z - 2) > 9 && Math.hypot(x + 32, z + 46) > 6

  // dense border forest + zone trees
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = 54 + r() * 18
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    if (!clear(x, z)) continue
    const m = ['Tree', 'Tree_3', 'Pine', 'Pine', 'TwistedTree'][Math.floor(r() * 5)]
    put(m, x, z, 0.9 + r() * 0.5)
  }
  const zoneTrees = (cx: number, cz: number, n: number, rad: number, kinds: string[], s0 = 0.8) => {
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = 4 + r() * rad
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d
      if (!clear(x, z)) continue
      const m = kinds[Math.floor(r() * kinds.length)]
      put(m, x, z, s0 + r() * 0.5)
      box(x, z, 0.9, 0.9, 20)
    }
  }
  zoneTrees(-44, 6, 26, 15, ['Tree', 'Tree_3', 'Pine', 'TwistedTree_3'])      // the grove
  zoneTrees(-32, -44, 18, 13, ['DeadTree', 'DeadTree_3'], 0.7)                  // dead woods
  zoneTrees(28, 30, 10, 14, ['Tree', 'Pine'])                                    // east meadow
  zoneTrees(-26, 30, 10, 12, ['Tree_3', 'Pine'])
  zoneTrees(30, -30, 9, 12, ['DeadTree_3', 'Pine'], 0.7)
  // undergrowth everywhere (photoscanned)
  for (let i = 0; i < 380; i++) {
    const x = (r() - 0.5) * 2 * (R - 2), z = (r() - 0.5) * 2 * (R - 2)
    if (Math.hypot(x, z) > R - 2 || nearPath(x, z, 1.8) || Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA_R + 1 || Math.hypot(x - BONFIRE.x, z - BONFIRE.z) < 9) continue
    const k = r()
    if (k < 0.55) put('ph_grass_medium_01', x, z, 0.9 + r() * 0.6)
    else if (k < 0.7) put('ph_fern_02', x, z, 1 + r() * 0.8)
    else if (k < 0.82) put('ph_shrub_03', x, z, 1.2 + r() * 0.8)
    else if (k < 0.9 && clear(x, z)) put('ph_shrub_01', x, z, 1.2 + r() * 0.6)
    else if (k < 0.94) put('ph_moss_01', x, z, 4 + r() * 3)
    else if (k < 0.97) put('Grass', x, z, 0.6)
    else put('ph_tree_stump_01', x, z, 1 + r() * 0.5)
  }
  for (let i = 0; i < 30; i++) {
    const x = (r() - 0.5) * 2 * (R - 8), z = (r() - 0.5) * 2 * (R - 8)
    if (!clear(x, z)) continue
    const m = ['ph_rock_moss_set_01', 'ph_rock_moss_set_02', 'ph_namaqualand_boulder_02', 'ph_namaqualand_boulder_02'][i % 4]
    const s = m.includes('set') ? 0.8 + r() * 0.5 : 1.4 + r() * 1.6
    put(m, x, z, s); box(x, z, (m.includes('set') ? 6 : 2.2) * s * 0.6, (m.includes('set') ? 5 : 1.8) * s * 0.6, 1.2 * s)
  }
  for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, d = 6 + r() * 8; put('ph_fern_02', -44 + Math.cos(a) * d, 6 + Math.sin(a) * d, 2 + r()) }
  // dead woods: logs, roots, stumps
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = 3 + r() * 12
    const x = -32 + Math.cos(a) * d, z = -46 + Math.sin(a) * d
    if (!clear(x, z)) continue
    put(['ph_dead_tree_trunk', 'ph_dead_tree_trunk_02', 'ph_root_cluster_01', 'ph_tree_stump_01'][i % 4], x, z, 1.3 + r() * 0.6)
  }
  // border cliffs
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    put('ph_coastal_cliff_01', Math.cos(a) * 92, Math.sin(a) * 92, 1.5, -a - Math.PI / 2, -2)
  }

  // the village (spawn)
  const single: { m: string; p: [number, number, number]; r: number; s: number }[] = []
  const one = (m: string, x: number, z: number, rot: number, s: number, w = 0, d = 0, top = 6) => { single.push({ m, p: [x, m === 'k_floor_tile_large_rocks' ? -0.52 : 0, z], r: rot, s }); if (w) box(x, z, w, d, top) }
  one('FantasyInn', -11, 52, 0.4, 2.4, 9.6, 9.6)
  one('Mill', 12, 56, -0.3, 2.2, 7.4, 6.2)
  one('FantasyStable', 14, 40, -Math.PI / 2, 2.2, 6, 10)
  one('BellTower', -12, 38, 0.2, 2.2, 4.2, 4.8)
  one('FantasyBarracks', -18, 44, Math.PI / 2, 2.4, 4.8, 4.8)
  one('Well', 5, 47, 0, 2.2, 1.6, 1.6, 2)
  one('MarketStand', -5, 54, 0.1, 2.4, 2.4, 2.8, 3)
  one('MarketStand', 3, 55, -0.1, 2.4, 2.4, 2.8, 3)
  one('Cart', 8, 38, 0.6, 2.4, 1.2, 2, 2)
  one('Gazebo', -6, 32, 0, 2.6, 2.6, 3.2, 3)
  one('ph_stone_fire_pit', BONFIRE.x, BONFIRE.z, 0, 1.8)
  ;[[-2.4, 1.4], [2.4, 1.4]].forEach(([x, z]) => one('ph_wooden_lantern_01', BONFIRE.x + x, BONFIRE.z + z, 0, 2.2))
  ;[-3, -1, 1, 3].forEach((x) => one('Bench', BONFIRE.x + x * 0.9, BONFIRE.z + 3.2, Math.PI, 3))
  for (let i = 0; i < 8; i++) one('Fence', -20 + i * 3.1, 61, 0, 4)
  ;[[6, 50], [7, 51], [-15, 47]].forEach(([x, z]) => one('Crate', x, z, r(), 5, 0.8, 0.8, 0.8))

  // the ruined chapel (east)
  const cx = 46, cz = 2
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const x = cx + Math.cos(a) * 9, z = cz + Math.sin(a) * 9
    if (i === 4) continue // doorway facing the path (west)
    one(i % 2 ? 'k_column' : 'k_pillar_decorated', x, z, -a, i % 2 ? 1.8 : 1.2, 1.6, 1.6, 8)
  }
  one('k_wall_broken', cx + 3, cz + 9.5, 0, 1.4, 5.6, 1.2, 6)
  one('k_wall_arched', cx + 9.6, cz, Math.PI / 2, 1.4, 1.2, 5.6, 6)
  one('k_rubble_half', cx - 2, cz - 9.5, 0, 1.2, 5, 3, 1.2)
  one('k_banner_patternA_red', cx + 9.2, cz - 2.5, -Math.PI / 2, 1.3)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) one('k_floor_tile_large_rocks', cx + i * 4.6, cz + j * 4.6, 0, 1.15)

  // the arena (north)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12
    if (Math.abs(Math.sin(a)) > 0.92 && Math.sin(a) > 0) continue // gap on the south side (entrance)
    const x = ARENA.x + Math.cos(a) * ARENA_R, z = ARENA.z + Math.sin(a) * ARENA_R
    one('k_pillar_decorated', x, z, -a + Math.PI / 2, 1.6, 2, 2, 9)
  }
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) <= 3.4) one('k_floor_tile_large_rocks', ARENA.x + i * 4.6, ARENA.z + j * 4.6, 0, 1.15)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    if (Math.sin(a) > 0.8) continue
    const x = ARENA.x + Math.cos(a) * (ARENA_R + 2.5), z = ARENA.z + Math.sin(a) * (ARENA_R + 2.5)
    one('ph_gothic_statue', x, z, Math.atan2(ARENA.x - x, ARENA.z - z), 2.4, 1.6, 1.6, 5)
  }
  one('ph_rock_face_01', ARENA.x, ARENA.z - ARENA_R - 6, 0, 3.2)
  const torches: [number, number, number][] = []
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; torches.push([ARENA.x + Math.cos(a) * (ARENA_R - 1.8), 0, ARENA.z + Math.sin(a) * (ARENA_R - 1.8)]) }
  torches.push([cx - 9, 0, cz + 2.5], [cx - 9, 0, cz - 2.5], [BONFIRE.x - 4, 0, BONFIRE.z - 2], [BONFIRE.x + 4, 0, BONFIRE.z - 2])
  torches.forEach(([x, , z]) => one('ph_wooden_lantern_01', x, z, 0, 3))

  const shards: [number, number, number][] = [[-46, 1.2, 4], [cx, 1.4, cz], [-32, 1.2, -46]]
  const shardNames = ['the Grove', 'the Ruined Chapel', 'the Dead Woods']
  // ground messages: half real hints, half traps
  const lies = spec.phases.flatMap((p) => p.lies)
  const messages = [
    { p: [-18, 0, 10], text: 'Truth ahead, in the grove', troll: false },
    { p: [22, 0, 6], text: 'Shard in the chapel. No cap.', troll: false },
    { p: [-16, 0, -22], text: 'Dead woods hide the last shard', troll: false },
    { p: [0, 0, 12], text: 'Free chai ahead, trust', troll: true },
    { p: [6, 0, -14], text: 'Boss is weak to begging', troll: true },
    { p: [-34, 0, 18], text: `A wise one said: "${lies[0] ?? 'Try finger, but hole'}"`, troll: true },
    { p: [34, 0, -4], text: 'Try rolling through its slam', troll: false },
    { p: [-4, 0, -18], text: 'Shield? Just walk through it', troll: true },
  ].map((m, i) => ({ ...m, id: i, p: m.p as [number, number, number] }))

  return { boxes, scatter, single, torches, shards, shardNames, messages }
}

/* ------------------------------------------------------------------ rendering helpers */
function Scatter({ m, items, shadow = false }: { m: string; items: Item[]; shadow?: boolean }) {
  const { scene } = useGLTF(W(m))
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true)
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; local: THREE.Matrix4 }[] = []
    scene.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) out.push({ geo: me.geometry, mat: me.material, local: me.matrixWorld.clone() }) })
    return out
  }, [scene])
  const refs = useRef<(THREE.InstancedMesh | null)[]>([])
  useLayoutEffect(() => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
    parts.forEach((part, k) => {
      const im = refs.current[k]
      if (!im) return
      items.forEach((it, i) => {
        q.setFromAxisAngle(up, it.r); s.setScalar(it.s); p.set(...it.p)
        m4.compose(p, q, s).multiply(part.local)
        im.setMatrixAt(i, m4)
      })
      im.instanceMatrix.needsUpdate = true
      im.computeBoundingSphere()
    })
  }, [parts, items])
  return <>{parts.map((part, k) => <instancedMesh key={k} ref={(r) => { refs.current[k] = r }} args={[part.geo, part.mat as THREE.Material, items.length]} castShadow={shadow} receiveShadow frustumCulled={false} />)}</>
}

function Model({ m, p, r, s }: { m: string; p: [number, number, number]; r: number; s: number }) {
  const { scene } = useGLTF(W(m))
  const c = useMemo(() => { const x = scene.clone(); x.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true } }); return x }, [scene])
  return <primitive object={c} position={p} rotation={[0, r, 0]} scale={s} />
}

function Ground({ spec }: { spec: BossSpec }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(R * 2 + 120, R * 2 + 120, 120, 120)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position as THREE.BufferAttribute
    const cols: number[] = []
    const grass = new THREE.Color('#d8e0c0'), dry = new THREE.Color('#f0e0c0'), dirt = new THREE.Color('#9a7a5a'), dead = new THREE.Color('#8a8078'), tile = new THREE.Color('#b0aca0')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      const d = Math.hypot(x, z)
      const hill = d > R - 4 ? Math.pow((d - (R - 4)) / 14, 2) * 9 : 0
      const n = Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.25 + Math.sin(x * 0.31 + z * 0.27) * 0.08
      pos.setY(i, hill + (d < R - 6 ? n * 0.35 : n))
      let c = grass.clone().lerp(dry, Math.max(0, Math.sin(x * 0.05 + z * 0.07)) * 0.5)
      if (nearPath(x, z, 2.4)) c = c.lerp(dirt, 0.75)
      if (Math.hypot(x + 32, z + 46) < 16) c = c.lerp(dead, 0.6)
      if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA_R + 2) c = c.lerp(tile, 0.6)
      cols.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
    g.computeVertexNormals()
    return g
  }, [])
  void spec
  const [map, nor, rough] = useTexture(['/ph/tex/forrest_ground_01_Diffuse.webp', '/ph/tex/forrest_ground_01_nor_gl.webp', '/ph/tex/forrest_ground_01_Rough.webp'])
  useMemo(() => { [map, nor, rough].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.anisotropy = 8 }); map.colorSpace = THREE.SRGBColorSpace }, [map, nor, rough])
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors map={map} normalMap={nor} roughnessMap={rough} normalScale={new THREE.Vector2(1.2, 1.2)} /></mesh>
}

function Mountains({ spec }: { spec: BossSpec }) {
  const peaks = useMemo(() => {
    const r = mulberry32(7)
    return Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + r() * 0.2; const d = 150 + r() * 40; return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: 30 + r() * 50, w: 30 + r() * 30 } })
  }, [])
  return <>{peaks.map((p, i) => <mesh key={i} position={[p.x, p.h / 2 - 4, p.z]}><coneGeometry args={[p.w, p.h, 6]} /><meshStandardMaterial color={i % 2 ? '#3d4a5c' : '#46546a'} roughness={1} flatShading /></mesh>)}<mesh position={[0, -3, 0]}><cylinderGeometry args={[200, 200, 1, 32]} /><meshBasicMaterial color={spec.sky[0]} /></mesh></>
}

function Torch({ p, i }: { p: [number, number, number]; i: number }) {
  const l = useRef<THREE.PointLight>(null)
  useFrame((st) => { if (l.current) l.current.intensity = 9 + Math.sin(st.clock.elapsedTime * 11 + i) * 2 + Math.sin(st.clock.elapsedTime * 23 + i * 3) * 1.4 })
  return <pointLight ref={l} position={[p[0], 1.2, p[2]]} color="#ff9a40" intensity={9} distance={9} decay={1.6} />
}

function Shard({ p, got, color }: { p: [number, number, number]; got: boolean; color: string }) {
  const m = useRef<THREE.Mesh>(null)
  useFrame((st) => { if (m.current) { m.current.rotation.y = st.clock.elapsedTime * 1.6; m.current.position.y = p[1] + Math.sin(st.clock.elapsedTime * 2) * 0.2 } })
  if (got) return null
  return (
    <group>
      <mesh ref={m} position={p}><octahedronGeometry args={[0.55, 0]} /><meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={4} toneMapped={false} /></mesh>
      <mesh position={[p[0], p[1] + 40, p[2]]}><cylinderGeometry args={[0.35, 0.8, 80, 12, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <pointLight position={p} color={color} intensity={14} distance={10} />
      <Sparkles position={p} count={24} scale={3} size={4} speed={0.6} color={color} />
    </group>
  )
}

function Message({ m, read }: { m: { p: [number, number, number]; text: string }; read: boolean }) {
  if (read) return null
  return (
    <group position={m.p}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><circleGeometry args={[0.7, 24]} /><meshBasicMaterial color="#ffb347" transparent opacity={0.55} toneMapped={false} /></mesh>
      <Sparkles position={[0, 0.4, 0]} count={10} scale={[1.2, 0.8, 1.2]} size={3} speed={0.4} color="#ffcf7a" />
      <pointLight position={[0, 0.6, 0]} color="#ffb347" intensity={3} distance={4} />
    </group>
  )
}

/* ------------------------------------------------------------------ actors */
type Api = { set: (p: Partial<{ anim: string; n: number; claim: Claim | null; flag: '' | 'cap' | 'real' | 'warn' }>) => void }

function Actor({ name, api, bubble = true, scale = 1, keep }: { name: string; api: React.MutableRefObject<Api | null>; bubble?: boolean; scale?: number; keep?: string[] }) {
  const [v, setV] = useState<{ anim: string; n: number; claim: Claim | null; flag: '' | 'cap' | 'real' | 'warn' }>({ anim: 'Idle', n: 0, claim: null, flag: '' })
  useEffect(() => { api.current = { set: (p) => setV((x) => ({ ...x, ...p })) } }, [api])
  return (
    <group scale={scale}>
      <Character name={name} anim={v.anim} nonce={v.n} speed={v.anim === 'Run' ? 1.05 : 1} keepProps={keep} />
      {bubble && v.claim && (
        <Html position={[0, 2.25, 0]} center distanceFactor={12} zIndexRange={[8, 0]}>
          <div className={`pointer-events-none w-max max-w-[230px] rounded-lg border-2 px-2.5 py-1.5 text-center text-[14px] font-bold leading-tight shadow-[2px_2px_0_#000] ${v.flag === 'cap' ? 'border-black bg-[#2f7d4f] text-white' : v.flag === 'real' ? 'border-black bg-[#d6452b] text-white' : v.flag === 'warn' ? 'border-[#ff3b3b] bg-[#1a1210] text-[#ffd9c9]' : 'border-black/70 bg-[#f4ecd8] text-[#1a1410]'}`}>
            {v.flag === 'cap' ? '🧢 CAP, slain' : v.flag === 'real' ? '💔 that was the truth' : `"${v.claim.text}"`}
          </div>
        </Html>
      )}
    </group>
  )
}

type En = { alive: boolean; dying: number; pos: THREE.Vector3; claim: Claim; honest: boolean; hp: number; cd: number; wind: number; target: THREE.Vector3; life: number; speed: number; char: string; key: number; kb: THREE.Vector3; api: React.MutableRefObject<Api | null> }
type Orb = { alive: boolean; p: THREE.Vector3; v: THREE.Vector3 }
type Slam = { t: number; p: THREE.Vector3; r: number; kind: 'slam' | 'wave' }

function pushOut(p: THREE.Vector3, rad: number, boxes: Box[], feet: number) {
  for (const b of boxes) {
    if (feet >= b.top - 0.4) continue
    const cx = THREE.MathUtils.clamp(p.x, b.x0, b.x1), cz = THREE.MathUtils.clamp(p.z, b.z0, b.z1)
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz
    if (d2 < rad * rad && d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * rad; p.z = cz + (dz / d) * rad }
  }
  const d = Math.hypot(p.x, p.z)
  if (d > R - 3) { p.x *= (R - 3) / d; p.z *= (R - 3) / d }
}
const blocked = (x: number, z: number, boxes: Box[]) => boxes.some((b) => x > b.x0 - 0.7 && x < b.x1 + 0.7 && z > b.z0 - 0.7 && z < b.z1 + 0.7)

/* ------------------------------------------------------------------ the loop */
const POOL = 10
const CINE: { from: [number, number, number]; to: [number, number, number]; look: [number, number, number]; dur: number }[] = [
  { from: [40, 26, 80], to: [20, 18, 60], look: [0, 2, 30], dur: 8 },
  { from: [-30, 14, 26], to: [-12, 10, 4], look: [0, 4, -30], dur: 8 },
  { from: [8, 4, -16], to: [3, 4.5, -22], look: [0, 6, -36], dur: 7 },
  { from: [14, 8, 30], to: [3, 3.2, 33], look: [0, 1.5, 38], dur: 6 },
]

function Loop({ spec, realm, onHit }: { spec: BossSpec; realm: ReturnType<typeof buildRealm>; onHit: (k: string) => void }) {
  const { camera, gl } = useThree()
  const life = useBoss((s) => s.life)
  const shards = useBoss((s) => s.shards)
  const [read, setRead] = useState<number[]>([])
  const pos = useRef(BONFIRE.clone().add(new THREE.Vector3(0, 0, -4)))
  const facing = useRef(Math.PI)
  const camYaw = useRef(0), camPitch = useRef(0.32)
  const pg = useRef<THREE.Group>(null)
  const papi = useRef<Api | null>(null)
  const pAnim = useRef('Idle_Sword'), pN = useRef(0)
  const t = useRef({ roll: 0, atk: 0, atkHit: false, hurt: 0, flask: 0, staCd: 0, queued: false })
  const rollDir = useRef(new THREE.Vector3())
  const lock = useRef<{ kind: 'boss' } | { kind: 'en'; e: En } | null>(null)
  const ens = useRef<En[]>(Array.from({ length: POOL }, (_, i) => ({ alive: false, dying: 0, pos: new THREE.Vector3(0, -60, 0), claim: { text: '', cap: true }, honest: false, hp: 2, cd: 0, wind: 0, target: new THREE.Vector3(), life: 0, speed: 2, char: ENEMY_CHARS[i % ENEMY_CHARS.length], key: 0, kb: new THREE.Vector3(), api: { current: null } })))
  const egs = useRef<(THREE.Group | null)[]>([])
  const orbs = useRef<Orb[]>(Array.from({ length: 10 }, () => ({ alive: false, p: new THREE.Vector3(), v: new THREE.Vector3() })))
  const orbM = useRef<(THREE.Mesh | null)[]>([])
  const slams = useRef<Slam[]>([])
  const slamM = useRef<(THREE.Mesh | null)[]>([])
  const spawnT = useRef(2)
  const boss = useRef({ stance: 'truth' as 'lie' | 'truth', stanceT: 3, atkT: 3, line: spec.phases[0].boss.find((b) => !b.cap) ?? spec.phases[0].boss[0], anim: 'Idle', n: 0 })
  const bossApi = useRef<Api | null>(null)
  const bossG = useRef<THREE.Group>(null)
  const bossLight = useRef<THREE.PointLight>(null)
  const bossRing = useRef<THREE.Mesh>(null)
  const shieldM = useRef<THREE.Mesh>(null)
  const touchLook = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const wasDead = useRef(false)
  const cineT = useRef(0), cineIdx = useRef(-1)
  const punchSide = useRef(false)
  const armed = useQuests((s) => !!s.flags.sword)

  const playP = (a: string, force = false) => { if (pAnim.current !== a || force) { pAnim.current = a; if (force) pN.current++; papi.current?.set({ anim: a, n: pN.current }) } }

  useEffect(() => bindKeyboard(), [])
  useEffect(() => { // respawn at the tapri
    pos.current.copy(BONFIRE).add(new THREE.Vector3(0, 0, -4)); facing.current = Math.PI; camYaw.current = 0
    ens.current.forEach((e) => { e.alive = false; e.pos.set(0, -60, 0) })
    orbs.current.forEach((o) => { o.alive = false }); slams.current = []
    lock.current = null; ps.stamina = 100
    playP('Idle_Sword', true)
  }, [life]) // eslint-disable-line react-hooks/exhaustive-deps

  const doAttack = () => {
    const st = useBoss.getState(); const T = t.current
    if (st.screen !== 'play' || st.dead || ps.paused || ps.phone) return
    if (T.atk > 0.18 || T.roll > 0 || T.flask > 0) { if (T.atk > 0) T.queued = true; return }
    if (ps.stamina < 12) return
    ps.stamina -= 16; T.staCd = 0.6
    T.atk = 0.62; T.atkHit = false; T.queued = false
    const armed = !!useQuests.getState().flags.sword
    punchSide.current = !punchSide.current
    playP(armed ? 'Sword_Slash' : punchSide.current ? 'Punch_Right' : 'Punch_Left', true); sfx('tap')
  }
  const doRoll = () => {
    const st = useBoss.getState(); const T = t.current
    if (st.screen !== 'play' || st.dead || ps.paused || ps.phone || T.roll > 0 || T.flask > 0 || T.atk > 0.25 || ps.stamina < 14) return
    ps.stamina -= 22; T.staCd = 0.7; T.roll = 0.6
    const mv = readMove()
    const fwd = new THREE.Vector3(-Math.sin(camYaw.current), 0, -Math.cos(camYaw.current)), right = new THREE.Vector3(-fwd.z, 0, fwd.x)
    const d = fwd.clone().multiplyScalar(-mv.y).add(right.clone().multiplyScalar(mv.x))
    if (d.lengthSq() < 0.01) d.set(Math.sin(facing.current), 0, Math.cos(facing.current)).multiplyScalar(-1)
    rollDir.current.copy(d.normalize()); facing.current = Math.atan2(rollDir.current.x, rollDir.current.z)
    T.atk = 0; playP('Roll', true)
  }
  const doLock = () => {
    if (lock.current) { lock.current = null; return }
    const p = pos.current; let best: { kind: 'boss' } | { kind: 'en'; e: En } | null = null; let bd = 18
    if (!useBoss.getState().shards.some((x) => !x) && p.distanceTo(ARENA) < 26) { best = { kind: 'boss' }; bd = p.distanceTo(ARENA) }
    for (const e of ens.current) if (e.alive && e.dying <= 0 && !e.honest) { const d = e.pos.distanceTo(p); if (d < bd) { bd = d; best = { kind: 'en', e } } }
    lock.current = best
  }
  const interact = () => {
    const st = useBoss.getState(); const p = pos.current
    if (st.msg) return
    if (useQuests.getState().dialog) { dialogKey('e'); return }
    const npc = NPCS.find((n) => Math.hypot(p.x - n.p[0], p.z - n.p[2]) < 2.8)
    if (npc) { talkTo(npc); return }
    if (p.distanceTo(BONFIRE) < 4) { useBoss.setState({ flasks: 3, hp: 100, life: st.life + 1 }); st.flash('RESTED AT THE CHAI TAPRI', 'Flasks refilled. The lies return…', 2000); sfx('ring'); return }
    const m = realm.messages.find((x) => !read.includes(x.id) && Math.hypot(p.x - x.p[0], p.z - x.p[2]) < 2.4)
    if (m) { useBoss.setState({ msg: { text: m.text, troll: m.troll, id: m.id } }); sfx('meh') }
  }
  // message verdicts come from the HUD (keys 1/2)
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (useQuests.getState().dialog && (ev.key === '1' || ev.key === '2')) { dialogKey(ev.key); return }
      const st = useBoss.getState(); if (!st.msg) return
      if (ev.key !== '1' && ev.key !== '2') return
      const callCap = ev.key === '1'
      const m = st.msg
      setRead((r) => [...r, m.id]); useBoss.setState({ msg: null })
      if (m.troll && callCap) { useBoss.setState({ score: st.score + 200 }); st.log('🧢 Called the troll message. +200', 'good'); progress('trolls') }
      else if (!m.troll && !callCap) { useBoss.setState({ score: st.score + 150, flasks: Math.min(5, st.flasks + 1) }); st.log('🤝 Legit message. +150, +1 chai flask', 'good') }
      else if (m.troll && !callCap) { st.flash('IT WAS A TRAP', 'You believed a lie. They are coming.', 1800); for (let i = 0; i < 3; i++) spawn(true, 6 + i) }
      else { useBoss.setState({ score: Math.max(0, st.score - 50) }); st.log('❌ That message was legit. −50', 'bad') }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  const spawn = (forceLie = false, dist = 0) => {
    const st = useBoss.getState(); const p = pos.current
    const e = ens.current.find((x) => !x.alive)
    if (!e) return
    for (let tries = 0; tries < 14; tries++) {
      const a = Math.random() * Math.PI * 2, d = dist || 12 + Math.random() * 12
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
      if (Math.hypot(x, z) > R - 6 || blocked(x, z, realm.boxes) || Math.hypot(x - BONFIRE.x, z - BONFIRE.z) < 14) continue
      e.pos.set(x, 0, z)
      e.claim = forceLie ? { text: spec.phases[st.bossPhase].lies[Math.floor(Math.random() * spec.phases[st.bossPhase].lies.length)], cap: true } : st.draw()
      e.honest = !e.claim.cap
      e.hp = e.honest ? 1 : 2 + (st.bossPhase >= 2 ? 1 : 0)
      e.cd = 1 + Math.random(); e.wind = 0
      e.speed = e.honest ? 1.2 : 2.7 + st.bossPhase * 0.35 + Math.random() * 0.4
      e.target.set(x + (Math.random() - 0.5) * 10, 0, z + (Math.random() - 0.5) * 10)
      e.life = e.honest ? 30 : 80
      e.char = ENEMY_CHARS[Math.floor(Math.random() * ENEMY_CHARS.length)]
      e.alive = true; e.dying = 0; e.key++
      e.api.current?.set({ anim: e.honest ? 'Walk' : 'Run', claim: e.claim, flag: '' })
      return
    }
  }

  const hurtPlayer = (dmg: number, why: string, from?: THREE.Vector3) => {
    const T = t.current
    if (T.roll > 0.12) { ps.perfect = performance.now(); return } // i-frames
    const st = useBoss.getState(); if (st.dead) return
    st.hurt(dmg, why); ps.shake = 0.35; T.hurt = 0.35; T.atk = 0; T.flask = 0
    if (from) { const k = pos.current.clone().sub(from).setY(0).normalize().multiplyScalar(1.2); pos.current.add(k) }
    if (!useBoss.getState().dead) playP('HitRecieve', true)
  }

  // controls
  useEffect(() => {
    const el = gl.domElement
    const touch = isTouch()
    const onMove = (ev: MouseEvent) => {
      if (document.pointerLockElement !== el) return
      camYaw.current -= ev.movementX * 0.0024
      camPitch.current = THREE.MathUtils.clamp(camPitch.current + ev.movementY * 0.002, -0.05, 1.05)
    }
    const onDown = (ev: MouseEvent) => {
      if (touch) return
      if (document.pointerLockElement !== el) { el.requestPointerLock(); return }
      if (ev.button === 0) doAttack(); else if (ev.button === 2) doRoll(); else if (ev.button === 1) { ev.preventDefault(); doLock() }
    }
    const ctx = (ev: Event) => ev.preventDefault()
    const keys = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase()
      if (k === ' ') doRoll()
      else if (k === 'q' || k === 'tab') { ev.preventDefault(); doLock() }
      else if (k === 'r') { const T = t.current; if (T.flask <= 0 && T.roll <= 0 && useBoss.getState().useFlask()) { T.flask = 0.9; T.atk = 0; playP('Interact', true) } }
      else if (k === 'e') interact()
    }
    const tStart = (ev: TouchEvent) => { const tt = ev.changedTouches[0]; touchLook.current = { x: tt.clientX, y: tt.clientY, moved: false } }
    const tMove = (ev: TouchEvent) => { const tt = ev.changedTouches[0], L = touchLook.current; if (!L) return; camYaw.current -= (tt.clientX - L.x) * 0.006; camPitch.current = THREE.MathUtils.clamp(camPitch.current + (tt.clientY - L.y) * 0.004, -0.05, 1.05); L.x = tt.clientX; L.y = tt.clientY; L.moved = true }
    const tEnd = () => { touchLook.current = null }
    window.addEventListener('mousemove', onMove); el.addEventListener('mousedown', onDown); el.addEventListener('contextmenu', ctx); window.addEventListener('keydown', keys)
    el.addEventListener('touchstart', tStart, { passive: true }); el.addEventListener('touchmove', tMove, { passive: true }); el.addEventListener('touchend', tEnd)
    return () => { window.removeEventListener('mousemove', onMove); el.removeEventListener('mousedown', onDown); el.removeEventListener('contextmenu', ctx); window.removeEventListener('keydown', keys); el.removeEventListener('touchstart', tStart); el.removeEventListener('touchmove', tMove); el.removeEventListener('touchend', tEnd) }
  }, [gl]) // eslint-disable-line react-hooks/exhaustive-deps

  if (import.meta.env.DEV) (window as unknown as { sdev: unknown }).sdev = { ps, quests: useQuests, pos, ens, doAttack, doRoll, doLock, interact, camYaw, camPitch, facing, realm, boss, spawn }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useBoss.getState()
    const T = t.current
    const p = pos.current
    const live = st.screen === 'play' && !st.ended && !st.dead && !ps.paused && st.cine < 0
    const shield = st.shards.some((x) => !x)
    ;(input as { attack?: boolean }).attack && ((input as { attack?: boolean }).attack = false, doAttack())
    const ij = input as { roll?: boolean; flask?: boolean; lockon?: boolean; use?: boolean }
    if (ij.roll) { ij.roll = false; doRoll() }
    if (ij.flask) { ij.flask = false; if (T.flask <= 0 && st.useFlask()) { T.flask = 0.9; playP('Interact', true) } }
    if (ij.lockon) { ij.lockon = false; doLock() }
    if (ij.use) { ij.use = false; interact() }

    // death transition
    if (st.dead && !wasDead.current) { playP('Death', true); lock.current = null }
    wasDead.current = st.dead

    /* timers */
    T.roll = Math.max(0, T.roll - dt); T.hurt = Math.max(0, T.hurt - dt); T.flask = Math.max(0, T.flask - dt); T.staCd = Math.max(0, T.staCd - dt)
    const prevAtk = T.atk; T.atk = Math.max(0, T.atk - dt)
    if (prevAtk > 0 && T.atk === 0 && T.queued) { T.queued = false; doAttack() }

    /* lock validity */
    const lk = lock.current
    if (lk && lk.kind === 'en' && (!lk.e.alive || lk.e.dying > 0 || lk.e.pos.distanceTo(p) > 22)) lock.current = null
    if (lk && lk.kind === 'boss' && (shield || p.distanceTo(ARENA) > 30)) lock.current = null
    const lockPos = lock.current ? (lock.current.kind === 'boss' ? ARENA : lock.current.e.pos) : null
    ps.lock = !!lockPos

    /* movement */
    const mv = live && !ps.phone ? readMove() : { x: 0, y: 0 }
    const fwd = new THREE.Vector3(-Math.sin(camYaw.current), 0, -Math.cos(camYaw.current)), right = new THREE.Vector3(-fwd.z, 0, fwd.x)
    const want = fwd.clone().multiplyScalar(-mv.y).add(right.clone().multiplyScalar(mv.x))
    const moving = want.lengthSq() > 0.01
    const sprint = (input.keys.has('shift') || input.sprint) && moving && ps.stamina > 1 && !lockPos
    let speed = 0
    if (T.roll > 0) { p.addScaledVector(rollDir.current, (T.roll > 0.18 ? 9.5 : 3) * dt) }
    else if (live && T.atk <= 0.15 && T.hurt <= 0 && T.flask <= 0 && moving) {
      speed = sprint ? 7.6 : lockPos ? 3.6 : 4.6
      want.normalize(); p.addScaledVector(want, speed * dt)
      if (!lockPos) facing.current = THREE.MathUtils.lerp(facing.current, facing.current + ((Math.atan2(want.x, want.z) - facing.current + Math.PI * 3) % (Math.PI * 2) - Math.PI), Math.min(1, dt * 14))
      if (sprint) { ps.stamina = Math.max(0, ps.stamina - 16 * dt); T.staCd = 0.4 }
    } else if (T.atk > 0.3) { p.addScaledVector(new THREE.Vector3(Math.sin(facing.current), 0, Math.cos(facing.current)), 1.6 * dt) } // lunge
    if (lockPos && T.roll <= 0) facing.current = Math.atan2(lockPos.x - p.x, lockPos.z - p.z)
    pushOut(p, 0.45, realm.boxes, 0)
    if (T.staCd <= 0) ps.stamina = Math.min(100, ps.stamina + 34 * dt)
    if (live && T.roll <= 0 && T.atk <= 0 && T.hurt <= 0 && T.flask <= 0) playP(ps.phone ? 'Idle_Neutral' : moving ? 'Run' : armed ? 'Idle_Sword' : 'Idle')
    if (pg.current) { pg.current.position.copy(p); pg.current.rotation.y = facing.current }

    /* sword hit window */
    if (T.atk > 0 && T.atk < 0.4 && !T.atkHit) {
      T.atkHit = true
      const f = new THREE.Vector3(Math.sin(facing.current), 0, Math.cos(facing.current))
      let hitAny = false
      for (const e of ens.current) {
        if (!e.alive || e.dying > 0) continue
        const to = e.pos.clone().sub(p); to.y = 0
        const d = to.length()
        if (d < (armed ? 2.7 : 2.0) && to.normalize().dot(f) > 0.2) {
          hitAny = true
          e.hp -= 1; e.kb.copy(f).multiplyScalar(5); e.wind = 0
          if (e.honest || e.hp <= 0) {
            e.dying = 1.6
            e.api.current?.set({ anim: 'Death', n: e.key * 10 + 1, flag: e.claim.cap ? 'cap' : 'real' })
            st.shot(e.claim); onHit(e.claim.cap ? 'cap' : 'real'); if (e.claim.cap) { progress('cap5'); progress('sword') }
          } else { e.api.current?.set({ anim: 'HitRecieve', n: e.key * 10 + Math.floor(Math.random() * 9) + 2 }); onHit('cap'); sfx('tap') }
        }
      }
      if (!shield) {
        const to = ARENA.clone().sub(p); to.y = 0
        if (to.length() < 4.6 && to.normalize().dot(f) > 0.1 && !armed) { hitAny = true; st.log('👊 Your fists can\'t hurt it. Get a blade from the blacksmith.', 'meh') }
        else if (to.length() < 4.6 && to.normalize().dot(f) > 0.1) {
          hitAny = true
          st.bossHit(boss.current.stance === 'lie'); onHit(boss.current.stance === 'lie' ? 'boss' : 'real')
          if (boss.current.stance === 'truth') { hurtPlayer(6, 'It was telling the truth. Damage reflected') }
          boss.current.n++; bossApi.current?.set({ anim: 'HitRecieve', n: boss.current.n })
        }
      } else if (p.distanceTo(ARENA) < 6) { st.log('🛡️ Its shield holds. Find the 3 Truth Shards.', 'meh') }
      if (hitAny) ps.shake = Math.max(ps.shake, 0.12)
    }

    /* shards, messages, prompts */
    let prompt = ''
    realm.shards.forEach((s, i) => { if (!st.shards[i] && live && Math.hypot(p.x - s[0], p.z - s[2]) < 2) st.shard(i) })
    if (p.distanceTo(BONFIRE) < 4) prompt = 'E · rest at the chai tapri'
    const nearMsg = realm.messages.find((x) => !read.includes(x.id) && Math.hypot(p.x - x.p[0], p.z - x.p[2]) < 2.4)
    if (nearMsg) prompt = 'E · read message'
    const nearNpc = NPCS.find((n) => Math.hypot(p.x - n.p[0], p.z - n.p[2]) < 2.8)
    if (nearNpc) prompt = useQuests.getState().dialog ? 'E · continue' : `E · talk to ${nearNpc.name.split(',')[0]}`
    const idq = useQuests.getState().quests.find((q) => q.id === 'idcard')
    if (idq && !idq.done && Math.hypot(p.x - ID_CARD[0], p.z - ID_CARD[2]) < 1.8) progress('idcard')
    if (useQuests.getState().dialog && !nearNpc) useQuests.setState({ dialog: null })
    ps.prompt = prompt

    /* navigation */
    let ti = -1, td = 1e9
    realm.shards.forEach((s, i) => { if (!st.shards[i]) { const d = Math.hypot(p.x - s[0], p.z - s[2]); if (d < td) { td = d; ti = i } } })
    const tg = ti >= 0 ? realm.shards[ti] : [ARENA.x, 0, ARENA.z]
    ps.navLabel = ti >= 0 ? `Truth Shard · ${realm.shardNames[ti]}` : spec.name
    ps.navDist = Math.hypot(p.x - tg[0], p.z - tg[2])
    ps.navAngle = Math.atan2(-(tg[0] - p.x), -(tg[2] - p.z)) - camYaw.current
    ps.bossNear = !shield && p.distanceTo(ARENA) < 30

    /* spawning */
    const alive = ens.current.filter((e) => e.alive).length
    const cap = shield ? 4 + st.shards.filter(Boolean).length : ps.bossNear ? 3 + st.bossPhase : 6
    spawnT.current -= dt
    if (live && spawnT.current <= 0 && alive < cap && p.distanceTo(BONFIRE) > 12) { spawnT.current = shield ? 2.6 : 2.2; spawn() }

    /* enemies */
    ens.current.forEach((e, i) => {
      const g = egs.current[i]
      if (g) g.visible = e.alive
      if (!e.alive) return
      e.pos.addScaledVector(e.kb, dt); e.kb.multiplyScalar(Math.max(0, 1 - dt * 8))
      if (e.dying > 0) { e.dying -= dt; if (e.dying <= 0) { e.alive = false; e.pos.set(0, -60, 0) } }
      else if (live) {
        e.life -= dt; e.cd -= dt
        const toMe = p.clone().sub(e.pos); toMe.y = 0
        const d = toMe.length()
        if (e.life <= 0 && d > 20) { e.alive = false; e.pos.set(0, -60, 0); return }
        if (e.honest) {
          if (d < 1.3) { st.reached(e.claim); e.dying = 1.2; e.api.current?.set({ anim: 'Wave', n: e.key * 10 + 5, flag: '' }) }
          else { const to = e.target.clone().sub(e.pos); to.y = 0; if (to.length() < 1) e.target.set(e.pos.x + (Math.random() - 0.5) * 12, 0, e.pos.z + (Math.random() - 0.5) * 12); else e.pos.addScaledVector(to.normalize(), e.speed * dt) }
        } else if (e.wind > 0) {
          e.wind -= dt
          if (e.wind <= 0) { e.cd = 1.6; e.api.current?.set({ flag: '' }); if (d < 2.4 && !st.dead) hurtPlayer(12, `"${e.claim.text}" hit you`, e.pos) }
        } else if (d < 1.9 && e.cd <= 0 && !st.dead) {
          e.wind = 0.6; e.api.current?.set({ anim: Math.random() < 0.5 ? 'Punch_Right' : 'Kick_Right', n: e.key * 10 + Math.floor(Math.random() * 9), flag: 'warn' })
        } else if (d > 1.6) { e.pos.addScaledVector(toMe.normalize(), e.speed * dt); e.api.current?.set({ anim: 'Run' }) }
        else e.api.current?.set({ anim: 'Idle' })
        pushOut(e.pos, 0.45, realm.boxes, 0)
      }
      if (g) {
        g.position.copy(e.pos)
        const look = e.honest && e.dying <= 0 ? e.target : p
        g.rotation.y = Math.atan2(look.x - e.pos.x, look.z - e.pos.z)
      }
    })

    /* the boss */
    const B = boss.current
    if (live) {
      B.stanceT -= dt
      if (B.stanceT <= 0) {
        B.stance = B.stance === 'lie' ? 'truth' : 'lie'
        B.stanceT = (B.stance === 'lie' ? 3.2 : 3.6) - st.bossPhase * 0.4 + Math.random()
        const lines = spec.phases[st.bossPhase].boss.filter((b) => b.cap === (B.stance === 'lie'))
        B.line = lines[Math.floor(Math.random() * lines.length)] ?? B.line
        bossApi.current?.set({ claim: B.line })
        if (p.distanceTo(ARENA) < 34) speak(B.line.text, { name: spec.name })
      }
      if (!shield && p.distanceTo(ARENA) < ARENA_R + 4) {
        B.atkT -= dt
        if (B.atkT <= 0) {
          const roll = Math.random()
          B.n++
          if (roll < 0.45) { slams.current.push({ t: 1.05, p: p.clone().setY(0), r: 3.4, kind: 'slam' }); bossApi.current?.set({ anim: 'Punch_Right', n: B.n }) }
          else if (roll < 0.75 || st.bossPhase === 0) {
            bossApi.current?.set({ anim: 'Kick_Right', n: B.n })
            const n = 1 + st.bossPhase * 2
            for (let k = 0; k < n; k++) { const o = orbs.current.find((x) => !x.alive); if (!o) break; o.alive = true; o.p.set(ARENA.x, 3.2, ARENA.z); const dir = p.clone().setY(1.2).sub(o.p).normalize(); dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), (k - (n - 1) / 2) * 0.22); o.v.copy(dir.multiplyScalar(10 + st.bossPhase * 2)) }
          } else { slams.current.push({ t: 1.3, p: ARENA.clone(), r: 0, kind: 'wave' }); bossApi.current?.set({ anim: 'Punch_Left', n: B.n }) }
          B.atkT = Math.max(1.4, 3.2 - st.bossPhase * 0.7) + Math.random() * 0.8
        }
      }
    }
    ps.stance = B.stance
    if (bossG.current) bossG.current.rotation.y = Math.atan2(p.x - ARENA.x, p.z - ARENA.z)
    if (bossLight.current) { bossLight.current.color.set(B.stance === 'lie' ? '#ff3b2f' : '#ffc94a'); bossLight.current.intensity = 70 + Math.sin(performance.now() / 120) * 15 }
    if (bossRing.current) (bossRing.current.material as THREE.MeshBasicMaterial).color.set(B.stance === 'lie' ? '#ff3b2f' : '#ffc94a')
    if (shieldM.current) { shieldM.current.visible = shield; shieldM.current.rotation.y += dt * 0.4 }

    /* telegraphed slams + shockwaves */
    slams.current.forEach((s, i) => {
      const m = slamM.current[i]
      s.t -= dt
      if (s.kind === 'slam') {
        if (m) { m.visible = true; m.position.set(s.p.x, 0.08, s.p.z); m.scale.setScalar(s.r * (1 - Math.max(0, s.t) / 1.05) + 0.2); (m.material as THREE.MeshBasicMaterial).opacity = 0.35 + (1 - s.t) * 0.4 }
        if (s.t <= 0 && s.t > -dt * 1.5 && Math.hypot(p.x - s.p.x, p.z - s.p.z) < s.r) hurtPlayer(22, 'The slam landed', s.p)
        if (s.t <= 0) ps.shake = Math.max(ps.shake, 0.25)
      } else {
        const rad = (1.3 - s.t) * 13
        if (m) { m.visible = true; m.position.set(s.p.x, 0.1, s.p.z); m.scale.setScalar(Math.max(0.1, rad)); (m.material as THREE.MeshBasicMaterial).opacity = 0.7 }
        const pd = Math.hypot(p.x - s.p.x, p.z - s.p.z)
        if (s.r === 0 && Math.abs(pd - rad) < 0.8) { s.r = 1; hurtPlayer(16, 'The shockwave hit you', s.p) }
      }
    })
    slams.current = slams.current.filter((s) => s.t > -0.25)
    slamM.current.forEach((m, i) => { if (m && i >= slams.current.length) m.visible = false })

    /* orbs */
    orbs.current.forEach((o, i) => {
      const m = orbM.current[i]
      if (m) { m.visible = o.alive; if (o.alive) m.position.copy(o.p) }
      if (!o.alive || !live) return
      o.p.addScaledVector(o.v, dt)
      if (o.p.distanceTo(p.clone().setY(1.2)) < 0.9) { o.alive = false; hurtPlayer(9, 'A lie orb hit you') }
      if (o.p.y < 0 || o.p.distanceTo(ARENA) > 40) o.alive = false
    })

    /* cinematic camera */
    if (st.cine >= 0) {
      const cs = CINE[Math.min(st.cine, CINE.length - 1)]
      cineT.current = cineIdx.current === st.cine ? cineT.current + dt : 0
      cineIdx.current = st.cine
      const k = Math.min(1, cineT.current / cs.dur)
      const e = k * k * (3 - 2 * k)
      const cp = new THREE.Vector3(...cs.from).lerp(new THREE.Vector3(...cs.to), e)
      camera.position.lerp(cp, cineT.current < 0.05 ? 1 : Math.min(1, dt * 3))
      camera.lookAt(new THREE.Vector3(...cs.look))
      return
    }
    /* camera: over-the-shoulder, follows lock target */
    if (lockPos) { const want2 = Math.atan2(-(lockPos.x - p.x), -(lockPos.z - p.z)); camYaw.current += (((want2 - camYaw.current + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 6) }
    const head = new THREE.Vector3(p.x, 1.55, p.z)
    const dist = ps.bossNear ? 6.2 : 4.8
    const off = new THREE.Vector3(Math.sin(camYaw.current) * Math.cos(camPitch.current), Math.sin(camPitch.current), Math.cos(camYaw.current) * Math.cos(camPitch.current)).multiplyScalar(dist)
    const cpos = head.clone().add(off).add(new THREE.Vector3(Math.cos(camYaw.current), 0, -Math.sin(camYaw.current)).multiplyScalar(0.6))
    cpos.y = Math.max(0.5, cpos.y)
    ps.shake = Math.max(0, ps.shake - dt)
    if (ps.shake > 0) cpos.add(new THREE.Vector3((Math.random() - 0.5) * ps.shake, (Math.random() - 0.5) * ps.shake, 0))
    camera.position.lerp(cpos, Math.min(1, dt * 12))
    camera.lookAt(lockPos ? head.clone().lerp(new THREE.Vector3(lockPos.x, lock.current?.kind === 'boss' ? 3 : 1.4, lockPos.z), 0.35) : head.clone().add(new THREE.Vector3(Math.cos(camYaw.current), 0, -Math.sin(camYaw.current)).multiplyScalar(0.6)))
  })

  return (
    <>
      <group ref={pg}><Actor name={PLAYER} api={papi} bubble={false} keep={armed ? ['Sword'] : []} /><pointLight position={[0, 2.2, -2.5]} color="#ffe8c8" intensity={6} distance={7} /></group>
      {ens.current.map((e, i) => <group key={i} ref={(r) => { egs.current[i] = r }} visible={false}><EnemyChar e={e} /></group>)}
      {orbs.current.map((_, i) => <mesh key={i} ref={(r) => { orbM.current[i] = r }} visible={false}><sphereGeometry args={[0.4, 14, 10]} /><meshBasicMaterial color="#ff4a2f" toneMapped={false} /></mesh>)}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} ref={(r) => { slamM.current[i] = r }} rotation={[-Math.PI / 2, 0, 0]} visible={false}><ringGeometry args={[0.85, 1, 48]} /><meshBasicMaterial color="#ff4a2f" transparent opacity={0.5} toneMapped={false} side={THREE.DoubleSide} /></mesh>)}
      {realm.shards.map((s, i) => <Shard key={i} p={s} got={shards[i]} color={['#7af7ff', '#ffe26a', '#c8ff7a'][i]} />)}
      {realm.messages.map((m) => <Message key={m.id} m={m} read={read.includes(m.id)} />)}
      {NPCS.map((n) => <NpcActor key={n.id} n={n} />)}
      <IdCard />
      <group position={[ARENA.x, 0, ARENA.z]}>
        <group ref={bossG} scale={BOSS_SCALE}><BossChar spec={spec} api={bossApi} line={boss.current.line} /></group>
        <mesh ref={bossRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}><ringGeometry args={[3.6, 4.1, 64]} /><meshBasicMaterial color="#ffc94a" toneMapped={false} /></mesh>
        <mesh ref={shieldM} position={[0, 3, 0]}><icosahedronGeometry args={[5, 2]} /><meshBasicMaterial color={spec.color} wireframe transparent opacity={0.3} toneMapped={false} /></mesh>
        <pointLight ref={bossLight} position={[0, 5, 3]} intensity={70} distance={22} />
        <Sparkles count={60} scale={[26, 8, 26]} position={[0, 4, 0]} size={5} speed={0.5} color="#ffb070" />
      </group>
    </>
  )
}

function NpcActor({ n }: { n: (typeof NPCS)[number] }) {
  const api = useRef<Api | null>(null)
  const talking = useQuests((s) => s.dialog?.npc.id === n.id)
  useEffect(() => { api.current?.set({ anim: talking ? 'Interact' : 'Idle', n: talking ? Date.now() : 0 }) }, [talking])
  return (
    <group position={n.p} rotation={[0, n.r, 0]}>
      <Actor name={n.model} api={api} bubble={false} />
      <Html position={[0, 2.35, 0]} center distanceFactor={6} zIndexRange={[7, 0]}>
        <div className="souls pointer-events-none whitespace-nowrap text-[11px] tracking-[0.25em] text-[#e8d6a8] [text-shadow:0_1px_4px_#000]">{n.name.split(',')[0]}</div>
      </Html>
    </group>
  )
}

function IdCard() {
  const q = useQuests((s) => s.quests.find((x) => x.id === 'idcard'))
  const m = useRef<THREE.Mesh>(null)
  useFrame((st) => { if (m.current) m.current.rotation.y = st.clock.elapsedTime * 2 })
  if (!q || q.done) return null
  return (
    <group position={ID_CARD}>
      <mesh ref={m}><boxGeometry args={[0.5, 0.32, 0.03]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2} toneMapped={false} /></mesh>
      <pointLight color="#ffffff" intensity={8} distance={6} />
      <mesh position={[0, 30, 0]}><cylinderGeometry args={[0.2, 0.4, 60, 8, 1, true]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
  )
}

function EnemyChar({ e }: { e: En }) {
  const [k, setK] = useState({ key: e.key, char: e.char })
  useEffect(() => { const iv = setInterval(() => { if (e.key !== k.key) setK({ key: e.key, char: e.char }) }, 120); return () => clearInterval(iv) }, [e, k.key])
  return <Actor key={k.key} name={k.char} api={e.api} />
}

function BossChar({ spec, api, line }: { spec: BossSpec; api: React.MutableRefObject<Api | null>; line: Claim }) {
  const hp = useBoss((s) => s.bossHp), max = useBoss((s) => s.bossMax)
  const [v, setV] = useState({ anim: 'Idle', n: 0, claim: line })
  useEffect(() => { api.current = { set: (p) => setV((x) => ({ ...x, ...(p as object) } as typeof x)) } }, [api])
  return (
    <>
      <Character name={spec.model} anim={hp <= 0 ? 'Death' : v.anim} nonce={v.n} />
      <Html position={[0, 2.3, 0]} center distanceFactor={30} zIndexRange={[9, 0]}>
        <div className="souls pointer-events-none w-max max-w-[340px] rounded-md border border-[#c9a45c] bg-[#0d0a08]/85 px-3 py-2 text-center text-[16px] font-bold leading-tight text-[#f4ecd8] shadow-[0_0_24px_#000]">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#c9a45c]">{spec.name} · {Math.max(0, hp)}/{max}</div>"{v.claim?.text}"
        </div>
      </Html>
    </>
  )
}

/* ------------------------------------------------------------------ the scene */
export function Realm({ spec, onHit }: { spec: BossSpec; onHit: (k: string) => void }) {
  const realm = useMemo(() => buildRealm(spec), [spec])
  const sun = useRef<THREE.DirectionalLight>(null)
  const fog = useMemo(() => new THREE.Color(spec.sky[1]).lerp(new THREE.Color('#c9a27a'), 0.55).multiplyScalar(0.8), [spec])
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 58, near: 0.1, far: 600, position: [0, 4, 48] }} gl={{ antialias: false }}>
      <fog attach="fog" args={[fog, 40, 230]} />
      <Suspense fallback={null}><Environment files="/ph/sky.hdr" background backgroundIntensity={0.8} environmentIntensity={0.5} /></Suspense>
      <hemisphereLight args={['#ffd9b0', '#3a4a2a', 0.75]} />
      <ambientLight intensity={0.25} />
      <SunFollow sun={sun} />
      <directionalLight ref={sun} castShadow position={[-40, 30, -60]} intensity={2.4} color="#ffcf9a" shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-far={200} />
      <Suspense fallback={null}>
        <Ground spec={spec} />
        {Object.entries(realm.scatter).map(([m, items]) => <Scatter key={m} m={m} items={items} shadow={/Tree|Pine|rock|boulder|cliff|trunk|root/.test(m)} />)}
        {realm.single.map((s, i) => <Model key={i} {...s} />)}
        {realm.torches.map((p, i) => <Torch key={i} p={p} i={i} />)}
        <pointLight position={[BONFIRE.x, 1.2, BONFIRE.z]} color="#ff8a30" intensity={30} distance={14} />
        <Sparkles position={[BONFIRE.x, 1.5, BONFIRE.z]} count={40} scale={[2, 3, 2]} size={6} speed={1.4} color="#ffa040" />
        <Sparkles position={[-44, 3, 6]} count={80} scale={[30, 6, 30]} size={3} speed={0.3} color="#d8ff8a" />
        <Sparkles count={160} scale={[140, 20, 140]} position={[0, 8, 0]} size={2.5} speed={0.2} color="#ffe3b0" opacity={0.5} />
        <Loop spec={spec} realm={realm} onHit={onHit} />
      </Suspense>
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.8} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={0.62} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}

function SunFollow({ sun }: { sun: React.RefObject<THREE.DirectionalLight> }) {
  const { camera } = useThree()
  useFrame(() => {
    const s = sun.current
    if (!s) return
    const c = camera.position
    s.position.set(c.x - 40, 30, c.z - 60)
    s.target.position.set(c.x, 0, c.z)
    s.target.updateMatrixWorld()
  })
  return null
}

const MODELS = ['ph_grass_medium_01', 'ph_fern_02', 'ph_shrub_03', 'ph_shrub_01', 'ph_moss_01', 'ph_tree_stump_01', 'ph_rock_moss_set_01', 'ph_rock_moss_set_02', 'ph_namaqualand_boulder_02', 'ph_dead_tree_trunk', 'ph_dead_tree_trunk_02', 'ph_root_cluster_01', 'ph_coastal_cliff_01', 'ph_stone_fire_pit', 'ph_wooden_lantern_01', 'ph_gothic_statue', 'ph_rock_face_01', 'Tree', 'Tree_3', 'Pine', 'TwistedTree', 'TwistedTree_3', 'DeadTree', 'DeadTree_3', 'Bush', 'BushwithFlowers', 'Fern', 'Grass', 'GrassWispy', 'TallGrass', 'FlowerGroup', 'RockMedium', 'RockMedium_2', 'RockMedium_3', 'RockPathRoundWide', 'RockPathSquareWide', 'Clover', 'Plant', 'FantasyInn', 'BellTower', 'Mill', 'FantasyStable', 'FantasyBarracks', 'Well', 'Bonfire', 'Cart', 'MarketStand', 'Gazebo', 'Crate', 'Fence', 'Bench', 'k_pillar_decorated', 'k_column', 'k_wall_broken', 'k_wall_arched', 'k_rubble_half', 'k_banner_patternA_red', 'k_floor_tile_large_rocks', 'k_torch_lit']
export const preloadRealm = (spec?: BossSpec | null) => {
  MODELS.forEach((m) => useGLTF.preload(W(m)))
  ;[...ENEMY_CHARS, PLAYER, spec?.model ?? 'q_Business'].forEach((n) => useGLTF.preload(`/models/${n}.glb`))
}
