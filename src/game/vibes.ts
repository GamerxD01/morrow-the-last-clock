export type Opt = { text: string; kind: 'based' | 'cap' | 'mid' }
export type VibeQ = { reply: string; question: string; options: Opt[] }

// offline brainrot interview bank (used when AI is unreachable)
export const VIBE_BANK: VibeQ[] = [
  { reply: 'The bones have read your resume.', question: 'Explain the 6-month gap in your resume. Go.', options: [
    { text: 'Healing arc. Also maggi. Mostly maggi.', kind: 'based' },
    { text: 'Secretly built ChatGPT 5, NDA, can\'t talk about it.', kind: 'cap' },
    { text: 'I was focusing on upskilling and personal growth.', kind: 'mid' } ] },
  { reply: 'Welcome to the chamber, mortal.', question: 'Rate your aura out of 10 and justify it in one line.', options: [
    { text: '6. I attend 8 AM classes. That\'s the whole 6.', kind: 'based' },
    { text: '11/10, Sundar Pichai follows me on LinkedIn.', kind: 'cap' },
    { text: 'I would say 7, I am a team player.', kind: 'mid' } ] },
  { reply: 'Sit. The skeleton is listening.', question: 'Why should we hire you over Sharma ji ka beta?', options: [
    { text: 'He has the package, I have the plot. Hire the plot.', kind: 'based' },
    { text: 'I AM Sharma ji ka beta. Undercover.', kind: 'cap' },
    { text: 'I bring strong communication and dedication.', kind: 'mid' } ] },
  { reply: 'Ah, a LARPer. Let us see.', question: 'Sell me this cutting chai like it\'s a Series A startup.', options: [
    { text: '₹20, 3 sips, 100% retention. Founders run on this.', kind: 'based' },
    { text: 'Already valued at 2 billion, Elon pre-ordered.', kind: 'cap' },
    { text: 'It is a high quality beverage with good value.', kind: 'mid' } ] },
  { reply: 'Your file smells like LinkedIn.', question: 'Describe your biggest weakness. No "I work too hard" pls.', options: [
    { text: 'I say "5 minutes" and mean 45. Working on it.', kind: 'based' },
    { text: 'I have no weaknesses. Literally none. Ask anyone.', kind: 'cap' },
    { text: 'Sometimes I am a perfectionist.', kind: 'mid' } ] },
  { reply: 'The bones crack. They are curious.', question: 'Explain your main skill using only a mess food analogy.', options: [
    { text: 'Debugging is finding the one stone in the dal. Painful, necessary.', kind: 'based' },
    { text: 'My code is so clean the mess chef asked for tips.', kind: 'cap' },
    { text: 'My skill is like food, it is very important.', kind: 'mid' } ] },
]

export const KIND_SCORE: Record<Opt['kind'], { aura: number; cap: number }> = {
  based: { aura: 82, cap: 12 }, cap: { aura: 40, cap: 88 }, mid: { aura: 38, cap: 25 },
}

export function offlineVibeGrade(text: string) {
  const t = text.toLowerCase()
  const cap = /(billion|elon|sundar|ceo|chatgpt|nda|no weakness|undercover|11\/10|10x|million users|expert in everything|invented)/.test(t) ? 85 : 20
  const funny = /(maggi|chai|mess|8 ?am|sharma|plot|bro|lol|healing|aura|vibe|dal|hostel|sleep)/.test(t)
  const aura = Math.min(95, 30 + (funny ? 40 : 0) + Math.min(t.split(/\s+/).length, 20))
  return { aura, cap }
}
