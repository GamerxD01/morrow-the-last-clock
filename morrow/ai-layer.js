/* MORROW · AI layer
   Adds, without touching the core game:
   1. Intake: the player's real problem -> an AI-written resignation letter, Chairman taunts, HR reports, a real exit plan
   2. In-fight: the Chairman and keepers taunt you with your own problem; HR reports get AI titles
   3. Ending: the Chairman's AI performance review, based on how you actually played */
;(() => {
  'use strict'
  const CRISIS = /suicid|kill (my ?self|myself)|self[- ]?harm|want to die|end (my|it all)|cut(ting)? myself|no reason to live|abus(e|ed|ing)|rape|molest|overdose/i
  const EXAMPLES = ['My manager messages me at 11 PM and I always reply', 'I am scared to quit a job I hate', 'I said yes to an unpaid internship again', 'I cannot stop checking work email on weekends', 'My placement offer feels like a trap']
  const FALLBACK = {
    title: 'The Overtime Covenant',
    letter: 'I have given this office every evening it asked for, and it asked for all of them. The clock stopped at six and so did I. I am leaving at six.',
    taunts: ['Leaving now? Think of the team.', 'Your performance review is next week. Stay.', 'Real professionals do not log off.', 'We are a family here. Families do overtime.', 'One more meeting. Just one.', 'Your replacement is already waiting.', 'Passion means unpaid.', 'You will never find another job like this.'],
    hr: ['Insufficient Enthusiasm Report', 'Unauthorised Sunset Viewing', 'Excessive Boundary Setting', 'Failure To Reply At Midnight'],
    plan: ['Write down your real working hours for one week and compare them to your contract.', 'Set one firm boundary this week, like no messages after 9 PM, and say it out loud.', 'Update your CV tonight and send one application before you sleep.'],
  }
  const S = { problem: '', data: null, g: null, asked: false, tauntT: 12, lastPings: 0, lastActive: -1, reviewed: false, hrI: 0, tI: 0 }
  window.__morrowAI = S

  /* ---------- capture the live game state ---------- */
  const wrap = (name) => {
    const f = window[name]
    if (typeof f !== 'function') return
    window[name] = function (...a) { const g = f.apply(this, a); if (g && typeof g === 'object') S.g = g; return g }
  }
  wrap('newShift'); wrap('restoreCamp')

  /* ---------- styles ---------- */
  const css = document.createElement('style')
  css.textContent = `
  #ai-intake,#ai-review{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#151820f2,#06070af7 70%);color:#fff4df;font-family:Georgia,'Times New Roman',serif}
  #ai-intake,#ai-review{overflow-y:auto;touch-action:pan-y;padding:16px 0}
  #ai-intake .box,#ai-review .box{width:min(720px,92vw);text-align:center;margin:auto}
  @media(max-height:560px){
   #ai-intake .ai-h,#ai-review .ai-h{font-size:24px;margin:.2em 0}
   #ai-intake .ai-p{font-size:13px;margin:.2em auto .6em}
   #ai-q{font-size:15px;padding:9px 12px}
   .ai-chips{margin:8px 0 10px;gap:5px}.ai-chips button{font-size:11px;padding:4px 8px}
   .ai-chips button:nth-child(n+4){display:none}
   .ai-go{font-size:15px;padding:8px 24px}.ai-skip{margin-top:8px;font-size:14px;padding:8px 18px}
   #ai-review .card{padding:10px 6px}#ai-review ol{margin-top:8px;font-size:13px}
   #ai-letter{padding:18px 22px;font-size:14px;max-height:88vh;overflow:hidden}
  }
  .ai-eyebrow{color:#e0c08a;letter-spacing:.35em;text-transform:uppercase;font-size:12px}
  .ai-h{font-weight:400;font-size:clamp(26px,4.2vw,44px);letter-spacing:.06em;margin:.4em 0 .2em;background:linear-gradient(#fff6e5 25%,#d2b890 76%,#a68a63);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  .ai-p{color:#e8dcc4cc;font-size:16px;line-height:1.55;margin:.4em auto 1.2em;max-width:560px}
  #ai-q{width:100%;background:#0d1016;border:none;border-block:1px solid #cdaa717a;color:#fff4df;font:20px Georgia,serif;padding:16px 18px;outline:none;text-align:center}
  #ai-q:focus{border-color:#edce94}
  .ai-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:14px 0 22px}
  .ai-chips button{font:13px Georgia,serif;color:#e8dcc4b0;border:1px solid #cdaa7155;padding:6px 12px;background:none;cursor:pointer}
  .ai-chips button:hover{color:#ffe3ac;border-color:#edce94}
  .ai-go{font:18px Georgia,serif;letter-spacing:.12em;color:#ffe3ac;background:linear-gradient(90deg,transparent,#b1884942,transparent);border:none;border-block:1px solid #edce94b0;padding:12px 34px;cursor:pointer}
  .ai-skip{display:block;margin:18px auto 0;font:700 17px Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#f3e2c8;background:#0d1016cc;border:1px solid #cdaa71aa;padding:12px 26px;cursor:pointer}.ai-skip:hover{color:#ffe3ac;border-color:#edce94}
  .ai-back{position:fixed;top:18px;left:20px;z-index:61;font:700 14px Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f3e2c8;background:#0d1016cc;border:1px solid #cdaa71aa;padding:9px 16px;cursor:pointer}.ai-back:hover{color:#ffe3ac;border-color:#edce94}
  .ai-wait{color:#e0c08a;letter-spacing:.2em;font-size:14px;animation:aiPulse 1.6s ease-in-out infinite}
  @keyframes aiPulse{50%{opacity:.4}}
  #ai-letter{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1.2deg);z-index:58;width:min(520px,86vw);padding:34px 40px;color:#2a1c10;font:17px/1.6 Georgia,serif;background:radial-gradient(ellipse at 30% 20%,#f6e9cc,#e2cc9c 70%,#c9ab74);box-shadow:0 30px 90px #000c,inset 0 0 60px #9a6e3a55;opacity:0;transition:opacity 1s,transform 1s;pointer-events:none}
  #ai-letter.on{opacity:1;transform:translate(-50%,-50%) rotate(-1.2deg) scale(1.02)}
  #ai-letter h3{font-weight:400;letter-spacing:.3em;text-transform:uppercase;font-size:12px;margin:0 0 14px;color:#6a4a24}
  #ai-letter .sig{margin-top:18px;text-align:right;font-style:italic}
  #ai-taunt{position:fixed;left:50%;top:21%;transform:translateX(-50%);z-index:55;max-width:70vw;text-align:center;color:#fff1d6;font:italic clamp(17px,2vw,24px) Georgia,serif;text-shadow:0 2px 12px #000,0 0 3px #000;opacity:0;transition:opacity .5s;pointer-events:none}
  #ai-taunt small{display:block;font-style:normal;letter-spacing:.35em;font-size:11px;color:#e0c08a;margin-bottom:6px;text-transform:uppercase}
  #ai-taunt.on{opacity:1}
  #ai-review .card{border-block:1px solid #cdaa717a;padding:22px 10px;margin-top:10px}
  #ai-review .rating{font-size:clamp(22px,3.4vw,34px);letter-spacing:.08em;color:#ffe3ac}
  #ai-review ol{text-align:left;margin:16px auto 0;max-width:560px;color:#e8dcc4;line-height:1.5}
  #ai-review .stats{display:flex;justify-content:center;gap:22px;flex-wrap:wrap;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#e0c08abb;margin-top:12px}
  .ai-badge{position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:5;font:11px Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#e0c08a88;pointer-events:none}
  `
  document.head.appendChild(css)
  const badge = document.createElement('div'); badge.className = 'ai-badge'; document.body.appendChild(badge)

  const api = async (task, payload, ms = 16000) => {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), ms)
      const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, payload }), signal: c.signal })
      clearTimeout(t)
      if (!r.ok) return null
      return await r.json()
    } catch { return null }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

  /* ---------- 1. intake before the shift ---------- */
  function intake(resume) {
    const el = document.createElement('div'); el.id = 'ai-intake'
    el.innerHTML = `<button class="ai-back" id="ai-menu" type="button">‹ Main menu · Esc</button><div class="box">
      <div class="ai-eyebrow">Before you clock in</div>
      <div class="ai-h">What keeps you here after hours?</div>
      <p class="ai-p">Type a real problem from your life. The Chairman will use it against you, and you will write your way out of it.</p>
      <form id="ai-form"><input id="ai-q" maxlength="140" autocomplete="off" placeholder="${esc(EXAMPLES[0])}"></form>
      <div class="ai-chips">${EXAMPLES.map((e) => `<button type="button">${esc(e)}</button>`).join('')}</div>
      <button class="ai-go" id="ai-go">Write my resignation</button>
      <button class="ai-skip" id="ai-skip">Skip · use the default contract</button>
    </div>`
    document.body.appendChild(el)
    const q = el.querySelector('#ai-q')
    setTimeout(() => q.focus(), 50)
    el.querySelectorAll('.ai-chips button').forEach((b) => (b.onclick = () => { q.value = b.textContent; q.focus() }))
    const onKey = (e) => { if (e.key === 'Escape' && el.isConnected) { e.preventDefault(); e.stopImmediatePropagation(); cancel() } }
    const cancel = () => { window.removeEventListener('keydown', onKey, true); el.remove(); S.asked = false }
    window.addEventListener('keydown', onKey, true)
    el.querySelector('#ai-menu').onclick = cancel
    const done = () => { window.removeEventListener('keydown', onKey, true); el.remove(); resume() }
    el.querySelector('#ai-skip').onclick = () => { S.data = FALLBACK; S.problem = ''; done() }
    const go = async (ev) => {
      ev?.preventDefault()
      const problem = q.value.trim()
      if (problem.length < 3) { q.focus(); return }
      if (CRISIS.test(problem)) {
        el.querySelector('.box').innerHTML = `<div class="ai-eyebrow">This one is too real for a game</div><div class="ai-h">You deserve a real person</div><p class="ai-p">What you wrote sounds heavy. If you are in India you can call Tele-MANAS, free and 24/7, on <b>14416</b> or <b>1-800-891-4416</b>. Elsewhere, your local crisis line can help. Talking to someone you trust counts too.</p><button class="ai-go" id="ai-back">Back</button>`
        el.querySelector('#ai-back').onclick = cancel
        return
      }
      S.problem = problem
      el.querySelector('.box').innerHTML = `<div class="ai-eyebrow">The Chairman is reading your file</div><p class="ai-p" style="font-style:italic">"${esc(problem)}"</p><div class="ai-wait">Drafting your resignation…</div>`
      const r = await api('morrow_intake', { problem })
      if (r?.unsafe) { S.data = FALLBACK } else if (r?.letter) { S.data = { ...FALLBACK, ...r, taunts: r.taunts?.length ? r.taunts : FALLBACK.taunts, hr: r.hr?.length ? r.hr : FALLBACK.hr, plan: r.plan?.length ? r.plan : FALLBACK.plan }; badge.textContent = 'AI · ' + (r._model || 'live') } else { S.data = FALLBACK; badge.textContent = 'offline contract' }
      done()
      setTimeout(showLetter, 2600)
    }
    el.querySelector('#ai-form').onsubmit = go
    el.querySelector('#ai-go').onclick = go
  }

  function showLetter() {
    if (!S.data) return
    const L = document.createElement('div'); L.id = 'ai-letter'
    L.innerHTML = `<h3>${esc(S.data.title || 'Resignation')}</h3>${esc(S.data.letter)}<div class="sig">yours, until six</div>`
    document.body.appendChild(L)
    requestAnimationFrame(() => L.classList.add('on'))
    setTimeout(() => { L.classList.remove('on'); setTimeout(() => L.remove(), 1200) }, 9000)
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#begin,#daily')
    if (!b || S.asked) return
    e.stopPropagation(); e.preventDefault()
    S.asked = true
    intake(() => b.onclick && b.onclick())
  }, true)

  /* ---------- 2. taunts + HR reports during play ---------- */
  const tauntEl = document.createElement('div'); tauntEl.id = 'ai-taunt'; document.body.appendChild(tauntEl)
  let hideT
  function taunt(who, text, ms = 4200) {
    tauntEl.innerHTML = `<small>${esc(who)}</small>“${esc(text)}”`
    tauntEl.classList.add('on')
    clearTimeout(hideT); hideT = setTimeout(() => tauntEl.classList.remove('on'), ms)
  }
  const KEEPERS = ['Keeper of the Inbox', 'Keeper of the Meeting', 'Keeper of Overtime', 'The Chairman']
  let last = performance.now()
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    const g = S.g, d = S.data
    if (g && d && g.mode !== undefined) {
      // HR reports from phone swipes
      if (g.pings > S.lastPings) { S.lastPings = g.pings; taunt('HR report filed', d.hr[S.hrI++ % d.hr.length], 3600) }
      // Taunts while engaged with a keeper or the Chairman, only when no recorded voice is playing
      if (g.state === 'play' && g.active >= 0 && g.active <= 3 && !g.voice) {
        S.tauntT -= dt
        if (g.active !== S.lastActive) { S.lastActive = g.active; S.tauntT = 3 }
        if (S.tauntT <= 0) { S.tauntT = 9 + Math.random() * 5; taunt(KEEPERS[g.active] || 'The Chairman', d.taunts[S.tI++ % d.taunts.length]) }
      }
      // Ending: the Chairman's performance review
      if ((g.state === 'won' || (g.state === 'lost' && g.active === 3)) && !S.reviewed && g.mode !== 'menu') { S.reviewed = true; setTimeout(() => review(g), g.state === 'won' ? 9000 : 3500) }
      if (g.state === 'play' && S.reviewed && g.state !== 'won') S.reviewed = false
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  /* ---------- 3. AI performance review ---------- */
  function statsOf(g) {
    const h = g.mind?.hist || [0, 0, 0, 0]
    const tot = h.reduce((a, b) => a + b, 0) || 1
    const fmt = (s) => `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`
    return {
      shift_time: fmt(g.elapsed || g.t || 0), deaths: g.deaths || 0, phone_swipes: g.swipes || 0, hr_reports: g.pings || 0,
      hits_landed: g.stats?.hits || 0, perfect_parries: g.stats?.parries || 0, counters: g.stats?.counters || 0,
      bells_defeated: (g.bells || []).filter((b) => b === 1).length, bells_deferred: (g.bells || []).filter((b) => b === -1).length,
      predictability_pct: Math.round((Math.max(...h) / tot) * 100), difficulty: ['Easy', 'Medium', 'Hard'][g.difficulty] || 'Medium',
    }
  }
  async function review(g) {
    if (document.getElementById('ai-review')) return
    const won = g.state === 'won'
    const st = statsOf(g)
    const el = document.createElement('div'); el.id = 'ai-review'
    el.innerHTML = `<div class="box"><div class="ai-eyebrow">${won ? 'Exit interview' : 'Night review'}</div><div class="ai-h">Performance Review</div><div class="ai-wait">The Chairman is writing about you…</div></div>`
    document.body.appendChild(el)
    document.exitPointerLock?.()
    const r = await api('morrow_review', { won, problem: S.problem, stats: st }, 14000)
    const d = S.data || FALLBACK
    const rating = r?.rating || (won ? 'Resignation Accepted' : 'Needs Improvement')
    const text = r?.review || (won ? `${st.perfect_parries} perfect parries and ${st.phone_swipes} phone swipes. The board did not expect you to leave. The board is not pleased.` : `${st.deaths} falls, ${st.phone_swipes} swipes. You stay another night.`)
    el.querySelector('.box').innerHTML = `
      <div class="ai-eyebrow">${won ? 'Exit interview · signed by the Chairman' : 'Night review · you stay another night'}</div>
      <div class="ai-h">Performance Review</div>
      <div class="card"><div class="rating">${esc(rating)}</div><p class="ai-p">${esc(text)}</p>${r?.habit ? `<p class="ai-p" style="color:#e0c08a">${esc(r.habit)}</p>` : ''}
      <div class="stats"><span>${st.shift_time}</span><span>${st.deaths} deaths</span><span>${st.perfect_parries} parries</span><span>${st.phone_swipes} swipes</span><span>${st.bells_deferred} deferred</span></div></div>
      ${S.problem ? `<div class="ai-eyebrow" style="margin-top:22px">Your real way out · “${esc(S.problem)}”</div><ol>${d.plan.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
      <button class="ai-go" id="ai-close" style="margin-top:22px">${won ? 'Clock out' : 'Back to the shift'} · Esc</button>`
    const rk = (e) => { if (e.key === 'Escape' && el.isConnected) { e.preventDefault(); e.stopImmediatePropagation(); close() } }
    const close = () => { window.removeEventListener('keydown', rk, true); el.remove() }
    window.addEventListener('keydown', rk, true)
    el.querySelector('#ai-close').onclick = close
  }

  // a new shift from the title asks again (fresh problem possible)
  document.addEventListener('click', (e) => { if (e.target.closest?.('#home')) { S.asked = false; S.reviewed = false } }, true)
})()
