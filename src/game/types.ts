export type Mode = 'classic' | 'daily' | 'hell'

export interface Listing {
  id: string
  day: number
  company: string
  role: string
  stipend: string
  location: string
  workMode: 'Remote' | 'Onsite' | 'Hybrid'
  skills: string[]
  blurb: string
  contact: string
  applyVia: string
  isScam: boolean
  redFlags: string[]
  /** what this company secretly values in a take-home */
  priorities: TaskTag[]
  /** player verdict on the board */
  verdict?: 'applied' | 'reported' | 'skipped'
}

export type AppStatus =
  | 'applied'
  | 'ghosted'
  | 'oa'
  | 'takehome_done'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'scam_hook'
  | 'scammed'
  | 'dodged'

export interface Application {
  id: string
  listing: Listing
  status: AppStatus
  dayApplied: number
  resolveOn: number
  referred: boolean
  followedUp: boolean
  boost: number
  takeHomeScore?: number
}

export type MailKind = 'scam' | 'oa' | 'reject' | 'interview' | 'offer' | 'info' | 'ghost'

export interface Mail {
  id: string
  day: number
  from: string
  subject: string
  body: string
  kind: MailKind
  appId?: string
  read: boolean
  resolved?: boolean
}

export type TaskTag = 'core' | 'tests' | 'docs' | 'deploy' | 'edge' | 'polish' | 'overkill'

export interface TaskCard {
  id: string
  title: string
  hours: number
  tag: TaskTag
  note: string
}

export interface ChatTurn {
  who: 'them' | 'you'
  text: string
}

export type Place = 'hostel' | 'cell' | 'chai' | 'library'

export interface LogEvent {
  day: number
  text: string
  tone: 'good' | 'bad' | 'meh'
}
