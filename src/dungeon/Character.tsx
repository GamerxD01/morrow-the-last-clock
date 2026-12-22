import { useEffect, useMemo, useRef } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib'
import * as THREE from 'three'

export type CharName = string

const KEEP: Partial<Record<CharName, string[]>> = {
  Knight: ['1H_Sword', 'Round_Shield'],
  Mage: ['1H_Wand', 'Spellbook'],
  Rogue: ['Knife', 'Knife_Offhand'],
  Rogue_Hooded: [],
  Barbarian: ['1H_Axe', 'Barbarian_Round_Shield'],
  Skeleton_Warrior: ['Skeleton_Blade'],
  q_Hooded: ['Sword'],
}
const PROPS = /sword|shield|axe|knife|crossbow|wand|staff|spellbook|throwable|mug|blade|arrow|quiver|gun|pistol|rifle/i

/** A KayKit character with its own animation mixer. `anim` is the clip name to play (cross-faded). */
export function Character({ name, anim = 'Idle', speed = 1, tint, nonce = 0, onReady, keepProps }: { name: CharName; anim?: string; speed?: number; tint?: string; nonce?: number; onReady?: (o: THREE.Object3D) => void; keepProps?: string[] }) {
  const { scene, animations } = useGLTF(`/models/${name}.glb`)
  const clone = useMemo(() => {
    const c = SkeletonUtils.clone(scene)
    const keep = keepProps ?? KEEP[name]
    c.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) {
        m.castShadow = true
        m.receiveShadow = true
        if (PROPS.test(m.name) && !(keep ?? []).includes(m.name)) m.visible = false
        m.frustumCulled = false
        if (tint && /Body|Cape|Cloak/i.test(m.name)) {
          m.material = (m.material as THREE.MeshStandardMaterial).clone()
          ;(m.material as THREE.MeshStandardMaterial).color.set(tint)
        }
      }
    })
    // normalise every model to ~1.8 world units tall, feet on y=0
    c.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(c, true)
    const h = box.max.y - box.min.y
    if (h > 0.01 && (h < 1.2 || h > 2.6)) { const k = 1.8 / h; c.scale.multiplyScalar(k); c.position.y -= box.min.y * k }
    return c
  }, [scene, name, tint, keepProps?.join()])
  const group = useRef<THREE.Group>(null)
  const { actions } = useAnimations(animations, group)
  const current = useRef<string | null>(null)

  useEffect(() => { if (group.current) onReady?.(group.current) }, [onReady])
  useEffect(() => {
    const next = actions[anim] ?? actions.Idle
    if (!next) return
    const prev = current.current ? actions[current.current] : null
    const once = /Attack|Hit|Death|Cheer|Interact|PickUp|Spellcast_Shoot|Use_Item|Jump_Full|Dodge|Spawn|Punch|Kick|Roll|Recieve|Slash/.test(anim)
    next.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
    next.clampWhenFinished = once
    next.timeScale = speed
    next.fadeIn(0.18).play()
    if (prev && prev !== next) prev.fadeOut(0.18)
    current.current = anim
  }, [anim, actions, speed, nonce])

  return <group ref={group}><primitive object={clone} /></group>
}

export function Prop({ name, ...p }: { name: string } & JSX.IntrinsicElements['group']) {
  const { scene } = useGLTF(`/models/${name}.glb`)
  const c = useMemo(() => {
    const x = scene.clone()
    x.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
    return x
  }, [scene])
  return <group {...p}><primitive object={c} /></group>
}
