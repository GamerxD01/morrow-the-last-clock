/* MORROW · save slots
   Three named save slots on top of the game's camp autosave.
   Title: "Save slots". In a shift: F5 (or the pause menu button) opens the same panel. */
;(() => {
  'use strict'
  const N = 3
  const key = (i) => `morrow.slot.${i}`
  const ROMAN = ['I', 'II', 'III']
  const read = (i) => { try { return JSON.parse(localStorage.getItem(key(i)) || 'null') } catch { return null } }
  const fmt = (s) => `${Math.floor(s / 60)}m ${String(Math.floor(s % 60)).padStart(2, '0')}s`
  const live = () => window.__morrowAI?.g
  const inShift = () => { const g = live(); return g && g.mode === 'story' && !['menu', 'won', 'movie'].includes(g.state) }

  const css = document.createElement('style')
  css.textContent = `
  #slots{position:fixed;inset:0;z-index:62;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#151820f2,#06070af9 70%);color:#fff4df;font-family:Georgia,'Times New Roman',serif}
  #slots .wrap{width:min(760px,92vw);text-align:center}
  #slots .eb{color:#e0c08a;letter-spacing:.35em;text-transform:uppercase;font-size:12px}
  #slots h2{font-weight:400;font-size:clamp(26px,4vw,40px);letter-spacing:.06em;margin:.3em 0 .8em;background:linear-gradient(#fff6e5 25%,#d2b890 76%,#a68a63);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #slots .row{display:grid;grid-template-columns:70px 1fr auto;align-items:center;gap:16px;text-align:left;border-block:1px solid #cdaa7144;padding:14px 10px;margin-top:-1px}
  #slots .num{font-size:30px;color:#e0c08a;text-align:center}
  #slots .meta{color:#e8dcc4;line-height:1.45}
  #slots .meta small{display:block;color:#e8dcc488;letter-spacing:.12em;font-size:12px;text-transform:uppercase}
  #slots .acts{display:flex;gap:6px}
  #slots button{font:14px Georgia,serif;letter-spacing:.08em;color:#ffe3ac;background:none;border:none;border-block:1px solid #edce9466;padding:8px 14px;cursor:pointer}
  #slots button:hover{background:linear-gradient(90deg,transparent,#b1884942,transparent)}
  #slots button:disabled{opacity:.3;cursor:default}
  #slots .close{margin-top:22px;border:none;color:#e8dcc480;letter-spacing:.25em;text-transform:uppercase;font-size:12px}
  #slots .msg{min-height:20px;margin-top:12px;color:#c8ff9a;font-size:14px;letter-spacing:.08em}
  `
  document.head.appendChild(css)

  function snapshot() {
    const g = live()
    if (inShift() && typeof campSnapshot === 'function') return campSnapshot(g) // eslint-disable-line no-undef
    try { return localStorage.getItem(recordId) } catch { return null } // eslint-disable-line no-undef
  }

  function open() {
    if (document.getElementById('slots')) return
    document.exitPointerLock?.()
    const el = document.createElement('div'); el.id = 'slots'
    const canSave = !!snapshot()
    const render = (msg = '') => {
      el.innerHTML = `<div class="wrap"><div class="eb">Personnel files</div><h2>Save slots</h2>
        ${Array.from({ length: N }, (_, i) => {
          const s = read(i)
          const meta = s ? `<b>${s.label}</b><small>${s.bells}/3 bells · ${fmt(s.elapsed || 0)} · ${s.difficulty} · ${s.deaths} deaths · saved ${new Date(s.at).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</small>` : `<span style="opacity:.5">Empty file</span>`
          return `<div class="row"><div class="num">${ROMAN[i]}</div><div class="meta">${meta}</div><div class="acts">
            <button data-save="${i}" ${canSave ? '' : 'disabled'}>Save here</button>
            <button data-load="${i}" ${s ? '' : 'disabled'}>Load</button>
            <button data-clear="${i}" ${s ? '' : 'disabled'}>Clear</button></div></div>`
        }).join('')}
        <div class="msg">${msg}</div>
        <button class="close" data-close>Close · Esc</button></div>`
      el.querySelectorAll('[data-save]').forEach((b) => (b.onclick = () => save(+b.dataset.save, render)))
      el.querySelectorAll('[data-load]').forEach((b) => (b.onclick = () => load(+b.dataset.load, el)))
      el.querySelectorAll('[data-clear]').forEach((b) => (b.onclick = () => { localStorage.removeItem(key(+b.dataset.clear)); render('File shredded.') }))
      el.querySelector('[data-close]').onclick = () => el.remove()
    }
    render(canSave ? '' : 'Start a shift to have something to save.')
    document.body.appendChild(el)
  }

  function save(i, render) {
    const raw = snapshot()
    if (!raw) return render('Nothing to save yet.')
    let s; try { s = JSON.parse(raw) } catch { return render('Save failed.') }
    const prev = read(i)
    const pr = window.__morrowAI?.problem
    const label = pr ? `“${pr.slice(0, 40)}”` : prev?.label || `Shift ${ROMAN[i]}`
    const entry = { raw, label: label.slice(0, 48), at: Date.now(), bells: (s.bells || []).filter((b) => b).length, elapsed: s.elapsed || 0, difficulty: ['Easy', 'Medium', 'Hard'][s.difficulty] || 'Medium', deaths: s.deaths || 0 }
    try { localStorage.setItem(key(i), JSON.stringify(entry)); render(`Saved to file ${ROMAN[i]}.`) } catch { render('Storage is full.') }
  }

  function load(i, el) {
    const s = read(i)
    if (!s) return
    try { localStorage.setItem(recordId, s.raw) } catch { return } // eslint-disable-line no-undef
    el.remove()
    // back to the title (if in a shift), then continue from the restored camp
    const home = document.getElementById('home')
    const go = () => { const b = document.getElementById('loadShift'); if (b) { b.hidden = false; b.onclick && b.onclick() } }
    if (document.getElementById('title')?.hidden && home) { home.onclick && home.onclick(); setTimeout(go, 300) } else go()
  }

  // title button
  const menuEl = document.querySelector('#title .menu')
  if (menuEl) {
    const b = document.createElement('button'); b.id = 'slotsBtn'; b.textContent = 'Save slots'
    b.onclick = open
    const help = document.getElementById('help')
    menuEl.insertBefore(b, help)
  }
  // pause menu button (next to Continue)
  const cont = document.getElementById('continue')
  if (cont?.parentElement) {
    const b = document.createElement('button'); b.textContent = 'Save slots'; b.onclick = open
    cont.parentElement.insertBefore(b, cont.nextSibling)
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F5') { e.preventDefault(); open() }
    if (e.key === 'Escape' && document.getElementById('slots')) { e.stopPropagation(); document.getElementById('slots').remove() }
  }, true)
})()
