import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Character, Prop } from './Character'
import { bindKeyboard, readMove } from '../arcade/input'

const N = 6, T = 4
function Room() {
  const tiles = []
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) tiles.push(<Prop key={`${x}${z}`} name="floor_tile_large" position={[(x - N / 2 + 0.5) * T, 0, (z - N / 2 + 0.5) * T]} />)
  const walls = []
  for (let i = 0; i < N; i++) {
    const p = (i - N / 2 + 0.5) * T
    walls.push(<Prop key={`n${i}`} name={i === 2 ? 'wall_doorway' : 'wall'} position={[p, 0, -N * T / 2]} />)
    walls.push(<Prop key={`w${i}`} name="wall" position={[-N * T / 2, 0, p]} rotation={[0, Math.PI / 2, 0]} />)
    walls.push(<Prop key={`e${i}`} name="wall" position={[N * T / 2, 0, p]} rotation={[0, -Math.PI / 2, 0]} />)
  }
  return <>{tiles}{walls}</>
}

function Player() {
  const g = useRef<THREE.Group>(null)
  const [anim, setAnim] = useState('Idle')
  const { camera } = useThree()
  useEffect(() => bindKeyboard(), [])
  useFrame((_, dt) => {
    const m = readMove()
    const moving = Math.hypot(m.x, m.y) > 0.1
    const want = moving ? (m.sprint ? 'Running_A' : 'Walking_A') : 'Idle'
    if (want !== anim) setAnim(want)
    if (!g.current) return
    const sp = m.sprint ? 7 : 3.6
    g.current.position.x = THREE.MathUtils.clamp(g.current.position.x + m.x * sp * dt, -10.5, 10.5)
    g.current.position.z = THREE.MathUtils.clamp(g.current.position.z + m.y * sp * dt, -10.5, 10.5)
    if (moving) g.current.rotation.y = Math.atan2(m.x, m.y)
    const p = g.current.position
    camera.position.lerp(new THREE.Vector3(p.x, p.y + 9, p.z + 10), Math.min(1, dt * 4))
    camera.lookAt(p.x, 1.4, p.z)
  })
  return <group ref={g} position={[0, 0, 4]}><Character name="Knight" anim={anim} /></group>
}

export default function Proof() {
  return (
    <div className="fixed inset-0 bg-[#1b1720]">
      <Canvas shadows camera={{ fov: 50, position: [0, 9, 14] }}>
        <color attach="background" args={['#1b1720']} />
        <fog attach="fog" args={['#1b1720', 14, 34]} />
        <ambientLight intensity={0.35} color="#9a8cff" />
        <directionalLight castShadow position={[6, 14, 8]} intensity={1.1} color="#ffd9b0" shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <pointLight position={[-6, 3, -10]} color="#ff9a3c" intensity={30} distance={14} />
        <pointLight position={[6, 3, -10]} color="#ff9a3c" intensity={30} distance={14} />
        <Suspense fallback={null}>
          <Room />
          <Prop name="torch_mounted" position={[-6, 2.4, -11.4]} />
          <Prop name="torch_mounted" position={[6, 2.4, -11.4]} />
          <Prop name="table_long_decorated_A" position={[-5, 0, -6]} />
          <Prop name="barrel_large" position={[9, 0, -9]} />
          <Prop name="crates_stacked" position={[-9, 0, 8]} />
          <Prop name="chest_gold" position={[0, 0, -9.5]} />
          <Prop name="banner_red" position={[-2, 0, -11.4]} />
          <Prop name="pillar" position={[-6, 0, 2]} />
          <Prop name="pillar" position={[6, 0, 2]} />
          <group position={[4, 0, -5]} rotation={[0, -0.6, 0]}><Character name="Skeleton_Mage" anim="Spellcasting" /></group>
          <group position={[-7, 0, 0]} rotation={[0, 1, 0]}><Character name="Skeleton_Minion" anim="Idle_Combat" /></group>
          <group position={[-5, 0, -4.2]}><Character name="Rogue_Hooded" anim="Sit_Floor_Idle" /></group>
          <Player />
        </Suspense>
      </Canvas>
    </div>
  )
}
