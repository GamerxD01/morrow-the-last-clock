export type BossLine = { text: string; cap: boolean }
export type BossPhase = { name: string; lies: string[]; truths: string[]; boss: BossLine[] }
export type BossSpec = {
  id?: string | null
  problem: string
  name: string
  title: string
  intro: string
  defeat: string
  model: string
  color: string
  sky: [string, string]
  hp: number
  weakness: string
  phases: BossPhase[]
  plan: string[]
}
export type BoardRow = { id: string; problem: string; name: string; title: string; color: string; model: string; plays: number; wins: number; best_ms: number | null }
export const MODELS = ['q_King', 'q_Astronaut', 'q_Witch', 'q_Business', 'q_Punk', 'q_Hoodie', 'q_Adventurer', 'q_Beach', 'q_SciFi', 'q_Suit', 'q_Casual', 'q_Woman', 'q_PunkGirl', 'q_Hooded', 'q_Farmer']
export const CRISIS = /suicid|kill (my ?self|myself)|self[- ]?harm|want to die|end (my|it all)|cut(ting)? myself|no reason to live|abus(e|ed|ing)|rape|molest|overdose/i
