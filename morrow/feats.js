/* MORROW · Commendations (achievements)
   Tracked from the live shift, saved per browser, shown as gold toasts and on the title menu. */
;(() => {
  'use strict'
  const KEY = 'morrow.feats.1'
  const FEATS = [
    { id: 'parry1', name: 'Not In My Job Description', desc: 'Land your first perfect parry', test: (g) => g.stats?.parries >= 1 },
    { id: 'parry10', name: 'Boundary Setter', desc: 'Land 10 perfect parries in one shift', test: (g) => g.stats?.parries >= 10 },
    { id: 'counter5', name: 'Reply All', desc: 'Land 5 counters in one shift', test: (g) => g.stats?.counters >= 5 },
    { id: 'hits50', name: 'Quarterly Targets', desc: 'Land 50 hits in one shift', test: (g) => g.stats?.hits >= 50 },
    { id: 'bell1', name: 'Out Of Office', desc: 'Defeat your first bell keeper', test: (g) => (g.bells || []).some((b) => b === 1) },
    { id: 'bell3', name: 'Inbox Zero', desc: 'Defeat all three keepers without deferring', test: (g) => (g.bells || []).every((b) => b === 1) },
    { id: 'defer', name: 'Circle Back Later', desc: 'Defer a bell to the Chairman', test: (g) => (g.bells || []).some((b) => b === -1) },
    { id: 'swipe30', name: 'Doomscroll Union Rep', desc: 'Swipe the feed 30 times in one shift', test: (g) => g.swipes >= 30 },
    { id: 'hr5', name: 'Frequent Flyer With HR', desc: 'Get 5 HR reports filed against you', test: (g) => g.pings >= 5 },
    { id: 'die', name: 'Mandatory Fun', desc: 'Fall once in the cathedral', test: (g) => g.deaths >= 1 },
    { id: 'won', name: 'Two Weeks Notice', desc: 'Hand in your resignation', test: (g) => g.state === 'won' },
    { id: 'clean', name: 'Clean Exit', desc: 'Resign without ever touching the phone', test: (g) => g.state === 'won' && !g.swipes },
    { id: 'deathless', name: 'Never Called In Sick', desc: 'Resign without falling once', test: (g) => g.state === 'won' && !g.deaths },
    { id: 'hard', name: 'Senior Leadership', desc: 'Resign on Hard', test: (g) => g.state === 'won' && g.difficulty === 2 },
    { id: 'fast', name: 'Leaves At Six Sharp', desc: 'Resign in under 20 minutes of shift time', test: (g) => g.state === 'won' && (g.elapsed || 0) < 1200 },
  ]
  const got = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } })()
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(got)) } catch { /* */ } }

  const css = document.createElement('style')
  css.textContent = `
  #feat-toast{position:fixed;left:50%;top:13%;transform:translate(-50%,-12px);z-index:57;min-width:340px;text-align:center;padding:14px 28px;background:linear-gradient(90deg,transparent,#0b0d12ee 18%,#0b0d12ee 82%,transparent);border-block:1px solid #edce94b0;color:#fff4df;font-family:Georgia,serif;opacity:0;transition:opacity .5s,transform .5s;pointer-events:none}
  #feat-toast.on{opacity:1;transform:translate(-50%,0)}
  #feat-toast small{display:block;color:#e0c08a;letter-spacing:.35em;font-size:11px;text-transform:uppercase}
  #feat-toast b{display:block;font-weight:400;font-size:22px;letter-spacing:.05em;margin:4px 0 2px;color:#ffe3ac}
  #feat-toast span{font-size:13px;color:#e8dcc4bb}
  #feats{position:fixed;inset:0;z-index:62;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#151820f2,#06070af9 70%);color:#fff4df;font-family:Georgia,serif}
  #feats .wrap{width:min(780px,92vw);max-height:86vh;overflow:auto;text-align:center}
  #feats .eb{color:#e0c08a;letter-spacing:.35em;text-transform:uppercase;font-size:12px}
  #feats h2{font-weight:400;font-size:clamp(26px,4vw,40px);margin:.3em 0 .6em;background:linear-gradient(#fff6e5 25%,#d2b890 76%,#a68a63);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #feats .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;text-align:left}
  #feats .f{border-block:1px solid #cdaa7144;padding:10px 12px;opacity:.38}
  #feats .f.on{opacity:1;border-color:#edce94b0}
  #feats .f b{font-weight:400;color:#ffe3ac;display:block}
  #feats .f span{font-size:13px;color:#e8dcc4bb}
  #feats button{margin-top:20px;font:12px Georgia,serif;letter-spacing:.25em;text-transform:uppercase;color:#e8dcc480;background:none;border:none;cursor:pointer}
  `
  document.head.appendChild(css)
  const toast = document.createElement('div'); toast.id = 'feat-toast'; document.body.appendChild(toast)
  const queue = []
  let showing = false
  function next() {
    if (showing || !queue.length) return
    const f = queue.shift(); showing = true
    toast.innerHTML = `<small>Commendation earned</small><b>${f.name}</b><span>${f.desc}</span>`
    toast.classList.add('on')
    setTimeout(() => { toast.classList.remove('on'); setTimeout(() => { showing = false; next() }, 600) }, 3600)
  }
  setInterval(() => {
    const g = window.__morrowAI?.g
    if (!g || g.state === 'menu' || g.mode === 'menu') return
    for (const f of FEATS) {
      if (got[f.id]) continue
      try { if (f.test(g)) { got[f.id] = Date.now(); save(); queue.push(f); next() } } catch { /* */ }
    }
  }, 700)

  function open() {
    if (document.getElementById('feats')) return
    const n = FEATS.filter((f) => got[f.id]).length
    const el = document.createElement('div'); el.id = 'feats'
    el.innerHTML = `<div class="wrap"><div class="eb">Employee record · ${n} / ${FEATS.length}</div><h2>Commendations</h2>
      <div class="grid">${FEATS.map((f) => `<div class="f ${got[f.id] ? 'on' : ''}"><b>${got[f.id] ? '✦ ' : ''}${f.name}</b><span>${f.desc}</span></div>`).join('')}</div>
      <button>Close · Esc</button></div>`
    el.querySelector('button').onclick = () => el.remove()
    document.body.appendChild(el)
  }
  const menuEl = document.querySelector('#title .menu')
  if (menuEl) {
    const b = document.createElement('button'); b.textContent = 'Commendations'; b.onclick = open
    menuEl.insertBefore(b, document.getElementById('help'))
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('feats')) { e.stopPropagation(); document.getElementById('feats').remove() } }, true)
})()
