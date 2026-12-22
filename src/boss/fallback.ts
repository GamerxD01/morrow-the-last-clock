import type { BossSpec, BossLine } from './types'

/** Offline boss forge: used when the AI is unreachable, so the game never breaks. */
type Kit = {
  test: RegExp; name: string; title: string; model: string; color: string; sky: [string, string]
  intro: string; defeat: string; weakness: string; phases: [string, string, string]
  lies: string[]; truths: string[]; boss: BossLine[]; plan: string[]
}

const KITS: Kit[] = [
  {
    test: /procrastinat|study|exam|assignment|deadline|lazy|motivat|focus|syllabus|backlog/i,
    name: 'THE TOMORROW TYRANT', title: 'Lord of Last Night', model: 'q_Hoodie', color: '#e0952b', sky: ['#14102a', '#a8452f'],
    intro: 'Relax. The deadline is basically a suggestion. Start tomorrow.', defeat: 'Fine. Open the doc. I hate it here.', weakness: 'A 25-minute timer, started right now',
    phases: ['Just Five More Minutes', 'The All-Nighter Arc', 'Panic Mode'],
    lies: ['I work better under pressure.', 'I will start at a round hour.', 'One episode, then I study.', 'I need the perfect playlist first.', 'Topper friends never study either.', 'I will cover 9 units tonight.', 'Reading notes counts as revision.', 'I am resting, not avoiding.', 'Motivation will hit me soon.', 'Planning the plan is progress.'],
    truths: ['Starting badly beats not starting.', 'Small sessions add up fast.', 'Phone in another room helps.', 'Past papers show what matters.', 'Asking for help is allowed.', 'Sleep makes revision stick.'],
    boss: [{ text: 'You have SO much time left.', cap: true }, { text: 'Your deadline is in 2 days.', cap: false }, { text: 'Everyone else has not started either.', cap: true }, { text: 'You already lost an hour today.', cap: false }, { text: 'Real geniuses cram the night before.', cap: true }, { text: 'Opening the file is the hardest part.', cap: false }],
    plan: ['Open the assignment now and write the ugliest first paragraph possible.', 'Split the work into 25-minute blocks with the phone in another room.', 'Tell a friend your deadline and send them proof when you finish a block.'],
  },
  {
    test: /phone|scroll|reel|insta|instagram|social media|screen|sleep|night|4 ?am|insomnia|youtube/i,
    name: 'THE 4 AM DOOMSCROLL', title: 'Thief of Tomorrows', model: 'q_Punk', color: '#7a5cff', sky: ['#05040f', '#3a1f6e'],
    intro: 'Just one more reel. Then sleep. I promise. I always promise.', defeat: 'Screen time report... sent. You win.', weakness: 'Charger across the room, alarm out of reach',
    phases: ['Just One More', 'Autoplay Abyss', 'Sunrise Regret'],
    lies: ['I will sleep after this reel.', 'Scrolling helps me relax.', 'I need my phone as an alarm.', 'I am learning from these reels.', 'Five hours of sleep is enough.', 'I can stop whenever I want.', 'Night owls are just built different.', 'Coffee fixes zero sleep.', 'Everyone texts at 3 AM.'],
    truths: ['Apps are built to keep you scrolling.', 'Phone outside bed changes everything.', 'Same wake time beats more sleep.', 'Grey-scale mode makes scrolling boring.', 'Bad sleep tanks your mood.'],
    boss: [{ text: 'Your screen time is totally normal.', cap: true }, { text: 'You checked me 140 times today.', cap: false }, { text: 'You will feel rested tomorrow.', cap: true }, { text: 'Autoplay picked your last ten videos.', cap: false }, { text: 'Sleep is for people without content.', cap: true }, { text: 'You opened me right after waking.', cap: false }],
    plan: ['Charge your phone across the room tonight and use a cheap alarm clock.', 'Set an app limit of 30 minutes for your worst app, with no snooze.', 'Pick a fixed wake-up time and keep it for seven days, weekends included.'],
  },
  {
    test: /internship|job|offer|placement|recruit|resume|interview|scam|fee|hr |linkedin|career/i,
    name: 'THE ₹1,999 OFFER LETTER', title: 'Recruiter of Lies', model: 'q_Business', color: '#2b6fe0', sky: ['#0b1530', '#6a3a8a'],
    intro: 'Congratulations! You are selected. Just pay a small registration fee.', defeat: 'Report... submitted. My WhatsApp group is gone.', weakness: 'Never pay to get hired',
    phases: ['Too Good To Be True', 'Pay To Play', 'Urgency Attack'],
    lies: ['Pay ₹1,999 to confirm your seat.', 'Selected without any interview, congrats!', 'Offer expires in 30 minutes.', 'Send your Aadhaar for verification.', 'Unpaid internship equals great exposure.', 'Certificate guaranteed, no work needed.', 'Earn ₹50k weekly from your phone.', 'Recruiters always use Gmail addresses.', 'Refundable security deposit, trust us.'],
    truths: ['Real companies never charge fees.', 'Check the company domain email.', 'Real offers come after interviews.', 'Ask seniors before you sign.', 'Report scams at cybercrime.gov.in.'],
    boss: [{ text: 'This fee is fully refundable.', cap: true }, { text: 'I found your number in a group.', cap: false }, { text: 'Google itself sent me to you.', cap: true }, { text: 'I have never met you.', cap: false }, { text: 'Only 2 seats left, hurry!', cap: true }, { text: 'You did not apply to us.', cap: false }],
    plan: ['Never pay any fee, deposit or charge to get an offer or internship.', 'Verify the recruiter on the official company site and email domain before replying.', 'Report scam offers at cybercrime.gov.in or call 1930 and warn your batch group.'],
  },
  {
    test: /parent|mom|dad|family|relative|sharma|uncle|aunt|engineer|career choice|marriage/i,
    name: 'THE SHARMA JI COMPARATOR', title: 'Keeper of Other Kids', model: 'q_King', color: '#d6452b', sky: ['#1a0d12', '#b36b2a'],
    intro: 'Sharma ji ka beta already has three offers. What do you have?', defeat: 'Okay beta... maybe your path is different.', weakness: 'One calm, honest conversation',
    phases: ['Dinner Table Debate', 'The Relatives Arrive', 'Career Choice Final'],
    lies: ['Only doctors and engineers succeed.', 'Your passion will not pay bills.', 'Everyone your age is settled.', 'Asking for space is disrespect.', 'Success has one fixed timeline.', 'Your marks define your worth.', 'Hobbies are a waste of time.', 'They will never understand you.'],
    truths: ['Parents worry because they care.', 'Show progress, not just plans.', 'Your path can look different.', 'Boundaries can be said kindly.', 'Comparisons ignore the full story.'],
    boss: [{ text: 'Everyone else is ahead of you.', cap: true }, { text: 'I only want you to be safe.', cap: false }, { text: 'Your dream is just a phase.', cap: true }, { text: 'I did not have your options.', cap: false }, { text: 'There is only one right career.', cap: true }, { text: 'I am scared you will struggle.', cap: false }],
    plan: ['Pick one calm moment and explain your plan with numbers, timelines and a backup.', 'Share one small, visible win every week so they see progress, not just talk.', 'Agree on one boundary, like no career talk at dinner, and stick to it kindly.'],
  },
  {
    test: /group|project|teammate|friend|ghost|partner|roommate|relationship|crush|breakup|toxic/i,
    name: 'THE GHOSTING GROUPMATE', title: 'Destroyer of Deadlines', model: 'q_Casual', color: '#2f9d6a', sky: ['#0c1a1a', '#5a2a6a'],
    intro: 'Seen at 2:14 AM. I will do my part. Probably.', defeat: 'Sending my slides now. Sorry, legend.', weakness: 'Clear tasks, deadlines, and a paper trail',
    phases: ['Seen, No Reply', 'The Last-Minute Return', 'Credit Thief'],
    lies: ['I was going to reply, bro.', 'My net was down for three days.', 'Just put my name on it.', 'I already did my part, check.', 'Teachers never check contributions.', 'I work better alone at night.', 'We will sync tomorrow for sure.', 'I am the ideas person.'],
    truths: ['Assign tasks in writing.', 'Set mini deadlines, not one.', 'Tell the professor early, not late.', 'Silence is also an answer.', 'You can only control your part.'],
    boss: [{ text: 'I was literally about to start.', cap: true }, { text: 'I have not opened the doc.', cap: false }, { text: 'My part is ninety percent done.', cap: true }, { text: 'I muted the group chat.', cap: false }, { text: 'I did the research, trust me.', cap: true }, { text: 'I thought you would cover it.', cap: false }],
    plan: ['Post a task list in the group with one owner and one date per task.', 'Set a mini deadline two days before the real one and check progress there.', 'If someone stays silent past it, email the professor early with what you have.'],
  },
]

const GENERIC: Omit<Kit, 'test'> = {
  name: 'THE OVERTHINKER', title: 'Architect of What Ifs', model: 'q_Witch', color: '#c0398a', sky: ['#120a24', '#6a2a5a'],
  intro: 'What if it all goes wrong? Better not even try.', defeat: 'You... actually did something. Unthinkable.', weakness: 'One small action taken today',
  phases: ['What If', 'Worst Case Spiral', 'Paralysis'],
  lies: ['It will definitely go wrong.', 'Everyone is judging you.', 'You have to be perfect first.', 'You are the only one struggling.', 'Waiting will make it easier.', 'One mistake ruins everything.', 'Asking for help is weak.', 'It is too late to start.'],
  truths: ['Most fears never happen.', 'Small steps beat big plans.', 'Others are busy with their own stuff.', 'Talking it out shrinks it.', 'Done is better than perfect.'],
  boss: [{ text: 'You cannot fix this at all.', cap: true }, { text: 'You have been avoiding this.', cap: false }, { text: 'Everyone else has it figured out.', cap: true }, { text: 'This matters to you a lot.', cap: false }, { text: 'Thinking more will solve it.', cap: true }, { text: 'You are stronger than last year.', cap: false }],
  plan: ['Write the problem down in one sentence and the smallest next step under it.', 'Do that one step today, even if it takes only ten minutes.', 'Tell one person you trust what you are dealing with this week.'],
}

const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1])

export function localForge(problem: string): BossSpec {
  const k = KITS.find((x) => x.test.test(problem)) ?? GENERIC
  const lies = shuffle(k.lies), truths = shuffle(k.truths), boss = shuffle(k.boss)
  return {
    id: null, problem, name: k.name, title: k.title, intro: k.intro, defeat: k.defeat, model: k.model, color: k.color, sky: k.sky, hp: 36, weakness: k.weakness,
    phases: k.phases.map((name, i) => ({ name, lies: [...lies.slice(i * 2), ...lies.slice(0, i * 2)], truths: [...truths.slice(i), ...truths.slice(0, i)], boss: [...boss.slice(i), ...boss.slice(0, i)] })),
    plan: k.plan,
  }
}

export const EXAMPLES = [
  'I doomscroll reels till 4 AM',
  'I got a ₹1,999 internship offer on WhatsApp',
  'My group project partner ghosted me',
  'I start every assignment the night before',
  'My parents compare me to Sharma ji ka beta',
  'I overthink every text I send',
]
