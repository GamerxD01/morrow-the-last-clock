import { create } from 'zustand'
import { useBoss } from '../boss/store'
import { speak } from '../boss/voice'
import { sfx } from '../game/sfx'

export type Quest = { id: string; title: string; goal: number; n: number; done: boolean; reward: string }
type Line = { t: string; choices?: { label: string; then: () => Line[] | null }[] }
export type Npc = { id: string; name: string; model: string; p: [number, number, number]; r: number; voice: 'npc' | 'npc2'; talk: () => Line[] }

export const useQuests = create<{ quests: Quest[]; dialog: null | { npc: Npc; lines: Line[]; i: number }; flags: Record<string, boolean> }>(() => ({ quests: [], dialog: null, flags: {} }))

export function addQuest(q: Omit<Quest, 'n' | 'done'>) {
  const s = useQuests.getState()
  if (s.quests.some((x) => x.id === q.id)) return
  useQuests.setState({ quests: [...s.quests, { ...q, n: 0, done: false }] })
  useBoss.getState().flash('SIDE QUEST', q.title, 2200)
  sfx('ring')
}
export function progress(id: string, by = 1) {
  const s = useQuests.getState()
  const q = s.quests.find((x) => x.id === id)
  if (!q || q.done) return
  const n = Math.min(q.goal, q.n + by)
  const done = n >= q.goal
  useQuests.setState({ quests: s.quests.map((x) => (x.id === id ? { ...x, n, done } : x)) })
  if (done) {
    const b = useBoss.getState()
    b.flash('QUEST COMPLETE', `${q.title} · ${q.reward}`, 2600)
    sfx('good')
    if (id === 'cap5') useBoss.setState({ flasks: b.flasks + 2, score: b.score + 400 })
    if (id === 'trolls') useBoss.setState({ score: b.score + 500, buff: 5 })
    if (id === 'sword') b.flash('RETURN TO THE BLACKSMITH', 'Lohar Dada can forge your blade now', 2600)
    if (id === 'idcard') useBoss.setState({ score: b.score + 400, hp: 100, buff: 5 })
  }
}
export const flag = (k: string) => useQuests.getState().flags[k]
const setFlag = (k: string) => useQuests.setState((s) => ({ flags: { ...s.flags, [k]: true } }))

export const NPCS: Npc[] = [
  {
    id: 'smith', name: 'LOHAR DADA, THE BLACKSMITH', model: 'q_King', p: [-16.5, 0, 37.5], r: 1.2, voice: 'npc',
    talk: () => {
      if (flag('sword')) return [{ t: 'That blade is forged from every lie you cut. It only bites when the enemy is lying. Go.' }]
      const q = useQuests.getState().quests.find((x) => x.id === 'sword')
      if (q?.done) {
        setFlag('sword')
        useBoss.getState().flash('SWORD OF NO CAP ACQUIRED', 'Your strikes now cut deep. The boss can finally bleed.', 3000)
        sfx('ring')
        return [{ t: 'Three lies, broken with bare hands. Respect. Take this. The Sword of No Cap.' }, { t: 'Swing it when the boss lies. When it speaks the truth, your blade will turn on you.' }]
      }
      if (q) return [{ t: `Fists only, for now. Break ${q.goal - q.n} more lies and bring me their iron.` }]
      return [
        { t: 'You want to fight THAT with your bare hands? The boss will laugh you back to the tapri.' },
        { t: 'Every lie out there is made of cheap iron. Break three of them with your fists and I will forge you a real blade.', choices: [
          { label: 'Forge me a sword', then: () => { addQuest({ id: 'sword', title: 'Break 3 lies with your fists', goal: 3, reward: 'the Sword of No Cap' }); return [{ t: 'Good. Hit when they open up. Roll when they swing.' }] } },
          { label: 'I like my fists', then: () => [{ t: 'Fists cannot cut through a shield of lies. You will be back.' }] },
        ] },
      ]
    },
  },
  {
    id: 'chai', name: 'RAMU KAKA, THE CHAI-WALA', model: 'q_Farmer', p: [2.6, 0, 40.5], r: -2.4, voice: 'npc',
    talk: () => {
      const q = useQuests.getState().quests.find((x) => x.id === 'cap5')
      if (q?.done) return [{ t: 'You came back alive, beta. Chai is on the house. Now go finish it.' }]
      if (q) return [{ t: `Five lies, beta. You have cut ${q.n}. The lies don't stop talking. Neither should your sword.` }]
      return [
        { t: 'Arre, another one who named their problem out loud? Brave. Or foolish. Sit, have chai.' },
        { t: 'Out there, every voice will tell you something. Most of them are cap. The ones that walk slow and calm, those tell the truth. Do not cut them.' },
        { t: 'Cut five lies for me and I will fill two more flasks of my special chai.', choices: [
          { label: 'Deal, Kaka', then: () => { addQuest({ id: 'cap5', title: 'Cut down 5 lies', goal: 5, reward: '+2 chai flasks' }); return [{ t: 'Shabaash. Roll when they swing. Strike when they talk.' }] } },
          { label: 'Not now', then: () => [{ t: 'Problems do not wait, beta. But chai does.' }] },
        ] },
      ]
    },
  },
  {
    id: 'senior', name: 'THE SENIOR WHO "KNOWS PEOPLE"', model: 'q_Suit', p: [-7.5, 0, 34.5], r: 1.2, voice: 'npc',
    talk: () => {
      if (flag('senior_done')) {
        const q = useQuests.getState().quests.find((x) => x.id === 'trolls')
        return [{ t: q?.done ? 'Okay okay, you can spot cap. Respect. Maybe I am the problem.' : `Still believing the glowing messages? Call out the fake ones. You have caught ${q?.n ?? 0} of 2.` }]
      }
      return [
        { t: 'Bro. Bro. I can get you a guaranteed internship at a top company. Just one small registration fee.' },
        { t: 'Only one thousand nine hundred ninety nine rupees. Offer letter in 24 hours. Trust.', choices: [
          { label: 'Pay the fee', then: () => { setFlag('senior_done'); const b = useBoss.getState(); b.hurt(25, 'You paid for a fake offer letter'); return [{ t: 'Haha. Thanks bro. There is no internship. Welcome to the real world. Learn to spot cap: call out two fake messages.' }, { t: '' }].filter((l) => l.t) } },
          { label: "That's CAP", then: () => { setFlag('senior_done'); useBoss.setState({ score: useBoss.getState().score + 300 }); addQuest({ id: 'trolls', title: 'Expose 2 fake ground messages', goal: 2, reward: '+500, truth buff' }); return [{ t: 'Damn. You are sharp. The glowing messages on the ground? Half of them are me. Catch two of my fakes.' }] } },
        ] },
      ]
    },
  },
  {
    id: 'fresher', name: 'A LOST FRESHER', model: 'q_Hoodie', p: [-9, 0, 15], r: 2.2, voice: 'npc2',
    talk: () => {
      const q = useQuests.getState().quests.find((x) => x.id === 'idcard')
      if (q?.done) return [{ t: 'My ID card! You are a legend. I owe you my whole attendance.' }]
      if (q) return [{ t: 'Did you find it? The Dead Woods, north-west. It glows white. Please hurry, the guard is checking IDs.' }]
      return [
        { t: 'Bhaiya, didi, please help. I ran into the Dead Woods to escape a group project and dropped my ID card.' },
        { t: 'Without it they will mark me absent forever. Can you find it?', choices: [
          { label: "I'll find it", then: () => { addQuest({ id: 'idcard', title: 'Find the fresher\'s ID card in the Dead Woods', goal: 1, reward: 'full HP, truth buff' }); return [{ t: 'Thank you! It should be near the dead trees. Watch out for the lies there.' }] } },
          { label: 'Not my problem', then: () => [{ t: 'Okay... everyone says that. That is how problems grow.' }] },
        ] },
      ]
    },
  },
]
export const ID_CARD: [number, number, number] = [-24, 0.9, -38]

export function talkTo(npc: Npc) {
  const lines = npc.talk()
  useQuests.setState({ dialog: { npc, lines, i: 0 } })
  speak(lines[0].t, { who: npc.voice, name: npc.name })
}
/** Advance dialog; returns true if it consumed the key. */
export function dialogKey(key: string) {
  const s = useQuests.getState()
  const d = s.dialog
  if (!d) return false
  const line = d.lines[d.i]
  if (line.choices) {
    const k = Number(key) - 1
    const c = line.choices[k]
    if (!c) return key === 'e'
    const more = c.then()
    if (more?.length) { useQuests.setState({ dialog: { ...d, lines: more, i: 0 } }); speak(more[0].t, { who: d.npc.voice, name: d.npc.name }) }
    else useQuests.setState({ dialog: null })
    return true
  }
  if (key !== 'e' && key !== 'enter') return false
  if (d.i + 1 < d.lines.length) { useQuests.setState({ dialog: { ...d, i: d.i + 1 } }); speak(d.lines[d.i + 1].t, { who: d.npc.voice, name: d.npc.name }) }
  else useQuests.setState({ dialog: null })
  return true
}
