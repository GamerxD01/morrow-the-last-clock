/* MORROW · title-screen music: the same cathedral bed the game plays in-shift (vespers + cave),
   looped on the main menu only. Fades out as soon as the title is hidden. Touches no game code. */
;(() => {
  let E
  try { E = EMBED } catch { return }
  const mk = (id, vol) => {
    const src = E && E[id + '.mp3']
    if (!src) return null
    const a = new Audio(src); a.loop = true; a.volume = 0; a.preload = 'auto'; a.dataset.target = vol
    return a
  }
  const tracks = [mk('vespers', 0.42), mk('cave', 0.5)].filter(Boolean)
  if (!tracks.length) return
  let unlocked = false, want = false
  const titleOn = () => {
    const t = document.getElementById('title'), l = document.getElementById('loading')
    return !!t && !t.hidden && (!l || l.hidden || getComputedStyle(l).display === 'none')
  }
  const play = () => tracks.forEach((a) => { if (a.paused) a.play().then(() => { unlocked = true }).catch(() => {}) })
  // browsers block sound until the player touches the page; start on the first gesture
  const kick = () => { if (titleOn()) play() }
  ;['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, kick, { capture: true, passive: true }))
  let last = performance.now(), offSince = 0
  const tick = () => {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now
    want = titleOn()
    if (want) { offSince = 0; play() } else if (!offSince) offSince = now
    tracks.forEach((a) => {
      const target = want ? +a.dataset.target : 0
      const step = dt / (want ? 1.5 : 0.5) // 1.5 s fade in, 0.5 s fade out
      a.volume = target > a.volume ? Math.min(target, a.volume + step * target) : Math.max(target, a.volume - step * 0.5)
      if (!want && (a.volume === 0 || now - offSince > 700) && !a.paused) { a.volume = 0; a.pause() }
    })
  }
  setInterval(tick, 80)
})()
