/* MORROW · item hints. When 1 (stew) or 2 (water) is pressed but the game would silently ignore it,
   say why. Reads game state only; never changes it. */
;(() => {
  const why = (g, code) => {
    const b = g.guild, p = g.p
    if (!b || !p || g.phone) return null
    if (code === 'Digit1') {
      if (!b.rations) return b.fed ? 'Out of stew · Ask Lata for a refill' : 'No stew yet · Find Lata, the night cook'
      if (p.hp >= p.full) return 'Already at full health · Save the stew'
    } else {
      if (!b.sips) return b.fresh ? 'Out of water · Ask Wren for a refill' : 'No water yet · Find Wren, the wellkeeper'
      if (p.st >= 100) return 'Stamina already full · Save the water'
    }
    if (b.cold > 0) return null // still finishing the last bite or sip
    return null
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat || (e.code !== 'Digit1' && e.code !== 'Digit2')) return
    const g = window.__morrowAI && window.__morrowAI.g
    if (!g || g.state !== 'play' || typeof notice !== 'function') return
    const msg = why(g, e.code)
    if (msg) notice(g, msg, 2.2)
  })
})()
