import type { CharName } from './Character'

export type ClassId = 'knight' | 'mage' | 'rogue' | 'barbarian'
export interface LarpClass {
  id: ClassId; char: CharName; title: string; role: string; claims: string[]; attack: string; ranged: boolean
  dmg: number; reach: number; speed: number; hp: number; blurb: string
}

export const CLASSES: LarpClass[] = [
  { id: 'knight', char: 'Knight', title: 'Full-Stack Paladin', role: 'Full-Stack Intern', claims: ['React', 'Node.js', 'SQL'], attack: '1H_Melee_Attack_Slice_Diagonal', ranged: false, dmg: 1, reach: 2.6, speed: 1, hp: 120, blurb: 'Tanky. Claims to know the whole stack.' },
  { id: 'mage', char: 'Mage', title: 'GenAI Wizard', role: 'AI/ML Intern', claims: ['LLM Agents', 'Python', 'Machine Learning'], attack: 'Spellcast_Shoot', ranged: true, dmg: 1, reach: 14, speed: 1, hp: 90, blurb: 'Ranged prompts. Fragile. Says "agentic" a lot.' },
  { id: 'rogue', char: 'Rogue', title: 'DSA Assassin', role: 'SDE Intern', claims: ['DSA', 'Java', 'System Design'], attack: 'Dualwield_Melee_Attack_Stab', ranged: false, dmg: 1, reach: 2.3, speed: 1.18, hp: 95, blurb: 'Fast. Has done 600 LeetCode problems (allegedly).' },
  { id: 'barbarian', char: 'Barbarian', title: 'DevOps Berserker', role: 'DevOps Intern', claims: ['Docker', 'Kubernetes', 'AWS'], attack: '1H_Melee_Attack_Chop', ranged: false, dmg: 2, reach: 2.8, speed: 0.92, hp: 110, blurb: 'Hits hard. Deploys on Friday.' },
]
export const classById = (id: ClassId) => CLASSES.find((c) => c.id === id)!
