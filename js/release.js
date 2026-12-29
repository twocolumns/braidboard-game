const defaults = {
  sound: true,
  haptics: true,
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  contrast: false,
}
const options = { ...defaults, ...readSave('braidboard.settings', {}) }
const lobby = $('#home'),
  modeName = inBuild ? 'build' : 'learn'
function applyOptions() {
  for (let k of ['still', 'contrast']) document.body.classList.toggle(k, options[k])
}
applyOptions()
const sounds = {}
function sound(name) {
  const a = (sounds[name] ??= new Audio('assets/audio/' + name + '.wav'))
  // Browsers hold the pitch steady when the rate changes unless told otherwise.
  a.preservesPitch = false
  return a
}
function effect(name) {
  if (drill && watching) return
  if (options.haptics && navigator.vibrate && navigator.userActivation?.hasBeenActive) {
    try {
      navigator.vibrate(name === 'win' ? [25, 45, 50] : name === 'error' ? [10, 25, 10] : 9)
    } catch {}
  }
  if (!options.sound) return
  const a = sound(name)
  a.volume = name === 'error' ? 0.18 : 0.32
  a.playbackRate =
    name === 'click'
      ? 1 + 0.055 * Math.min(6, Object.keys((inBuild ? state?.links : edges) || {}).length)
      : 1
  a.currentTime = 0
  a.play().catch(() => {})
}
function toggleOption(k) {
  options[k] = !options[k]
  applyOptions()
  saves['braidboard.settings'] = JSON.stringify(options)
  if (k === 'sound') effect('click')
}
function settings() {
  show(`<small>BRAIDBOARD / PREFERENCES</small><h2>Settings</h2>
 ${Object.entries({
   sound: 'Sound effects',
   haptics: 'Haptics (supported devices)',
   still: 'Reduce motion',
   contrast: 'High contrast',
 })
   .map(
     ([k, title]) =>
       `<label class="choice">${title}<input type="checkbox" ${options[k] ? 'checked' : ''} onchange="toggleOption('${k}')"></label>`,
   )
   .join('')}
 <h3>Help</h3><button onclick="tourMenu()">Quick start tour →</button>
 <h3>Progress</h3><p>${temporary ? 'Local saving is unavailable. Download a copy before changing pages.' : 'Progress stays on this device. Download a backup before moving to another one.'}</p>
 <button onclick="backup()">Download backup ↓</button><button onclick="$('#restoreFile').click()">Restore from file…</button><input hidden id="restoreFile" type="file" accept=".json" onchange="readBackup(this.files[0])">
 <button class="danger" onclick="confirmData()">Erase progress…</button>
 <button onclick="location.href='privacy.html'">Privacy policy</button>`)
}
function resumePoint() {
  const s = readSave('braidboard.resume')
  return s && boardID(s.board) && ['learn', 'build'].includes(s.mode) ? s : null
}
function finished(mode, i) {
  return mode === 'learn'
    ? readSave('braidboard.boards', [])?.includes?.(i)
    : !!saves['braidboard.live.' + i]
}
const boardsIn = (mode) => (mode === 'learn' ? learnBoards : [...levels.keys()])
function totalLive(mode) {
  return boardsIn(mode).filter((i) => finished(mode, i)).length
}
const liveOf = (mode) => totalLive(mode) + ' of ' + boardsIn(mode).length
// Gems reward a violet-free build on a board that offers violet hardware.
function gemsFound() {
  const v = readSave('braidboard.gems', [])
  return validateData({ 'braidboard.gems': v }) ? [...new Set(v)] : []
}
const gemMark = (i, found = gemsFound()) =>
  gemPars[i]
    ? found.includes(i)
      ? '<span class="gem" role="img" aria-label="Gem found">◆</span>'
      : '<span class="gem" role="img" aria-label="Gem not found yet">◇</span>'
    : ''
const isLocked = (i) => i >= vaultRule.from && gemsFound().length < vaultRule.gems
function vaultDoor() {
  const found = gemsFound()
  show(
    `<small>THE VAULT · ${found.length} / ${vaultRule.gems} GEMS</small><h2>Not open yet</h2><p>Boards ${num(vaultRule.from)} to ${levels.length} are the hardest in the game. Find ${vaultRule.gems} gems to open them.</p><p>Some boards offer violet hardware you don’t need. Light one without any violet part and you earn its gem.</p>` +
      Object.keys(gemPars)
        .map(Number)
        .filter((i) => i < vaultRule.from)
        .map(
          (i) =>
            `<button class="lessonRow" onclick="play('build',${i})"><small>${num(i)}</small>${levels[i].title}<em>${gemMark(i, found)}</em></button>`,
        )
        .join('') +
      '<button onclick="boards(\'build\')">All boards</button>',
  )
}
// Where Next leads. A board that introduces something opens in Learn the first time.
function goNext() {
  const i = n + 1
  if (i >= levels.length) return boards('build')
  if (isLocked(i)) return vaultDoor()
  play(learnBoards.includes(i) && !finished('learn', i) ? 'learn' : 'build', i)
}
function home() {
  if (training) return
  $('dialog').close()
  stopCheer()
  lobby.hidden = false
  try {
    history.replaceState(null, '', '#home')
  } catch {}
  const last = resumePoint(),
    next = nextSkill(),
    earned = skillCount()
  const review = recipes.map((_, i) => pathStart + 2 * i + 1).filter((i) => completed.has(i))
  const day = dayNumber(),
    puzzle = dailyPuzzle(day),
    record = readDaily(day)
  const replay = review[day % review.length]
  const toured = tourChapter ? 0 : toursDone().length
  const scores = readScores()
  const gems = gemsFound().length
  const stars = levels.reduce((sum, _, i) => sum + boardStars(i, scores), 0)
  const campaign =
    last && (!saves['braidboard.tutorial.2'] || readSave('braidboard.resume')?.active !== true)
  const start = campaign
    ? `play('${last.mode}',${last.board})`
    : next < 0
      ? "play('learn',0)"
      : 'practice(' + next + ')'
  const label = campaign
    ? `Continue · ${last.mode === 'learn' ? 'Learn' : 'Build'} ${num(last.board)}`
    : next < 0
      ? 'Start Learn'
      : next === pathStart
        ? 'Light your first circuit'
        : 'Continue · ' + chapters[next].title
  lobby.innerHTML = `<div class="hub">
 <div class="logo"><img src="assets/images/icon.svg" alt="">BRAIDBOARD</div>
 <p>${!campaign && next === pathStart ? 'One wire. Two taps. Follow the glow.' : 'Route the signal. Light the circuit.'}</p>
 <button class="power" onclick="${start}">${label} <span>→</span></button>
 ${toured < tourList.length ? `<button class="quickstart" onclick="tourMenu()">Quick start<small>${toured ? toured + ' of ' + tourList.length + ' chapters' : 'Tour every button'}</small></button>` : ''}
 <button class="progressLink" onclick="courseMenu()"><span>Learning path</span><span class="meter"><i style="width:${(100 * earned) / recipes.length}%"></i></span>${earned} / ${recipes.length} skills</button>
  <div class="slots">${['learn', 'build']
    .map((m, i) => {
      const count = totalLive(m),
        all = boardsIn(m).length
      return `<button onclick="boards('${m}')"><b>${i ? 'Build' : 'Learn'} <i><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16 16 4M5 4H16V15"/></svg></i></b><span>${i ? 'Place your own parts.' : 'Meet each new part.'}</span><div class="meter"><i style="width:${(100 * count) / all}%"></i></div><small>${count} / ${all} LIVE${i && stars ? ' · ' + stars + ' ★' : ''}${i && gems ? ' · ' + gems + ' ◆' : ''}</small></button>`
    })
    .join('')}</div>
 <button class="today" onclick="openDaily()"><b>${puzzle.title}</b><span>${record.best ? starMarkup(starCount(record.best.parts, puzzle.par)) + ' Solved. New one tomorrow' : puzzle.level + (record.draft ? ' · In progress' : ' · New today')}</span></button>
 <div class="links"><button onclick="advancedMenu()">Walkthroughs</button><button onclick="handbook()">Field guide</button><button onclick="settings()">Settings</button></div>
 ${toured < tourList.length ? '' : '<button class="daily" onclick="tourMenu()">Quick start tour</button>'}
 ${replay == null ? '' : `<button class="daily" onclick="practice(${replay})">Skill review · ${chapters[replay].title} →</button>`}
 </div>`
}
function play(mode, i) {
  if (mode === 'learn' && !learnBoards.includes(i)) mode = 'build'
  if (mode === 'build' && isLocked(i)) return vaultDoor()
  if (mode === modeName && !isDaily) {
    if (inBuild) loadBoard(i)
    else start(i)
  } else location.href = (mode === 'build' ? 'build' : 'index') + '.html#' + i
}
function boards(mode = modeName) {
  const groups = {
    0: 'Foundations',
    9: 'Cartridges',
    14: 'Flux',
    18: 'Void & Couplers',
    23: 'Interlocks',
    26: 'Violet hardware',
    32: 'One for another',
    40: 'Pick your device',
    47: 'Who needs violet?',
    55: 'The crowded shelf',
    63: 'The vault',
  }
  const scores = readScores(),
    gems = gemsFound(),
    list = boardsIn(mode)
  let group
  show(
    `<small>${totalLive(mode)} / ${list.length} LIVE${mode === 'build' && gems.length ? ' · ' + gems.length + ' ◆' : ''}</small><h2>Boards</h2><div class="tabs">${['learn', 'build'].map((m) => `<button aria-pressed="${m === mode}" onclick="boards('${m}')">${m === 'learn' ? 'Learn' : 'Build'}</button>`).join('')}</div><p>${mode === 'build' ? '● In progress　★★★ At par　◇ Gem to find' : 'One board for each new idea. ● In progress　✓ Live'}</p>` +
      list
        .map((i) => {
          const { title, laws } = levels[i],
            section = groups[Object.keys(groups).findLast((k) => k <= i)],
            heading = section === group ? '' : '<h3>' + (group = section) + '</h3>'
          const live = finished(mode, i),
            draft = saves['braidboard.' + mode + '.' + i]
          return (
            heading +
            `<button class="lessonRow ${mode === modeName && i === n ? 'current' : ''}" onclick="play('${mode}',${i})"><small>${num(i)}</small><span>${title}${mode === 'build' && laws.length ? `<i class="offer">${laws.length} violet</i>` : ''}</span><em>${isLocked(i) && mode === 'build' ? 'Locked' : gemMark(i, gems) + (live ? (mode === 'build' ? starMarkup(boardStars(i, scores)) : '✓') : draft ? '●' : '')}</em></button>`
          )
        })
        .join(''),
  )
  if (lobby.hidden) $('article .current')?.scrollIntoView({ block: 'center' })
}
let previousLive,
  hintsUsed,
  raceTimers = []
function enterBoard() {
  if (training) return
  lobby.hidden = true
  if (isDaily) {
    try {
      history.replaceState(null, '', '?daily')
    } catch {}
  } else {
    try {
      history.replaceState(null, '', '#' + n)
    } catch {}
    saves['braidboard.resume'] = JSON.stringify({ mode: modeName, board: n })
  }
  previousLive = null
  cheeredFor = -1
  hintsUsed = 0
  panel.classList.remove('powered')
  stopCheer()
}
function recordHint() {
  hintsUsed++
}
function counts() {
  return {
    wires: Object.keys(inBuild ? state.links : edges).length,
    parts: inBuild ? state.items.filter((m) => !m.fixed && m.name !== 'Test').length : 0,
  }
}
function readScores() {
  const saved = readSave('braidboard.scores', {})
  if (!plain(saved)) return {}
  return Object.fromEntries(
    Object.entries(saved).filter(([key, val]) =>
      validateData({ 'braidboard.scores': { [key]: val } }),
    ),
  )
}
const better = (a, b) => a.parts < b.parts || (a.parts === b.parts && a.wires < b.wires)
function boardStars(i, scores = readScores()) {
  if (!finished('build', i)) return 0
  const best = scores['build.' + i]
  return best ? Math.min(kitDays()[i] ? 2 : 3, starCount(best.parts, pars[i])) : 1
}
// Asking for the parts list caps a board at two stars. Each entry is the day it was
// opened. Solving the board again on a later day lifts the cap.
function kitDays() {
  const v = readSave('braidboard.kits', {})
  return validateData({ 'braidboard.kits': v }) ? v : {}
}
const helped = () => inBuild && !isDaily && !!kitDays()[n]
const starsNow = (parts) => Math.min(helped() ? 2 : 3, starCount(parts, currentPar()))
const currentPar = () => (isDaily ? spec.par : pars[n])
const plural = (k, word) => k + ' ' + word + (k === 1 ? '' : 's')
// Follow the wires back from the Receivers. Anything else is spare.
function liveParts() {
  const links = inBuild ? state.links : edges,
    ranks = new Map()
  const sockets = {}
  for (const d in links) (sockets[parseInt(d)] ??= []).push(links[d])
  const rank = (id) => {
    if (!ranks.has(id))
      ranks.set(id, Math.max(-1, ...(sockets[id] || []).map((o) => rank(parseInt(o)))) + 1)
    return ranks.get(id)
  }
  nodes.forEach((m, id) => {
    if (m.name === 'Receiver' || m.kind === 't' || m.target) rank(id)
  })
  return ranks
}
function looseParts() {
  const used = liveParts()
  return state.items.filter((m) => !m.fixed && m.name !== 'Test' && !used.has(m.id)).length
}
// Only parts that reach a Receiver count.
function usesViolet() {
  const used = liveParts()
  return state.items.some((m) => laws[m.name] && used.has(m.id))
}
// Names the gap between this build and par, and the quickest way to close it.
function verdict({ parts }) {
  const par = currentPar(),
    loose = looseParts()
  if (helped() && parts <= par)
    return `${plural(parts, 'part')}. Solve it again tomorrow without the list for three stars.`
  if (parts < par) return `${plural(parts, 'part')}. That beats par!`
  if (parts === par) return `${plural(parts, 'part')}. Right on par.`
  if (loose)
    return `${plural(parts, 'part')}, ${loose} of them unwired. Remove spares to score higher.`
  return `${plural(parts, 'part')}. It can be done in ${par}.`
}
// The most this board has been cheered for since it was opened. Solving it again
// for no more than that gets the short version.
let cheeredFor = -1
function boardCheer(now, best, gem) {
  const stars = inBuild ? starsNow(now.parts) : null,
    level = inBuild ? stars + (!helped() && now.parts < currentPar()) : 0
  const again = level <= cheeredFor && !gem
  cheeredFor = Math.max(cheeredFor, level)
  if (again) return { title: 'Circuit live', short: true }
  const words = cheerWords[stars || 0],
    live = isDaily ? 0 : totalLive(modeName)
  const every = live === boardsIn(modeName).length && !best
  if (gem) {
    const found = gemsFound().length
    return {
      stars,
      title: 'Gem found!',
      tag: '◆ No violet used',
      note:
        found === vaultRule.gems
          ? 'The vault is open. The hardest boards are waiting.'
          : `${plural(found, 'gem')} so far. ${found < vaultRule.gems ? vaultRule.gems - found + ' more to open the vault.' : ''}`,
      confetti: 84,
    }
  }
  return {
    stars,
    title: every
      ? `All ${boardsIn(modeName).length} boards live!`
      : level === 4
        ? 'You beat par!'
        : words[(isDaily ? today : n) % words.length],
    tag: best && better(now, best) ? 'New best' : isDaily ? spec.title : 'Board ' + num(n) + ' live',
    note: inBuild ? verdict(now) : live + ' of ' + boardsIn(modeName).length + ' boards live',
    confetti: every || level === 4 ? 84 : [30, 16, 30, 56][stars || 0],
  }
}
function boardStatus() {
  if (won) {
    const kitDay = previousLive === false && inBuild && !isDaily && kitDays()[n]
    if (kitDay && kitDay < today) {
      const { [n]: _, ...rest } = kitDays()
      saves['braidboard.kits'] = JSON.stringify(rest)
    }
    const id = modeName + '.' + n,
      stats = readScores(),
      now = counts(),
      best = isDaily ? readDaily().best : stats[id]
    const gem =
      inBuild && !isDaily && gemPars[n] && !usesViolet() && !gemsFound().includes(n)
    if (gem) saves['braidboard.gems'] = JSON.stringify([...gemsFound(), n])
    if (!best || better(now, best)) {
      if (isDaily) writeDaily({ best: now, total: readDaily().total + (best ? 0 : 1) })
      else {
        stats[id] = now
        saves['braidboard.scores'] = JSON.stringify(stats)
      }
    }
    if (previousLive === false) {
      celebrate(boardCheer(now, best, gem))
    }
    if (inBuild)
      msg.innerHTML = `<span class="verdict">${starMarkup(starsNow(now.parts))} ${verdict(now)}</span><button onclick="results()">Stats</button>${isDaily ? `<button onclick="shareDaily(this)">${shareLabel}</button>` : `<button onclick="goNext()">${n === levels.length - 1 ? 'Boards' : 'Next'} →</button>`}`
    else
      msg.innerHTML = `<button onclick="results()">✓ Live · Stats</button><button onclick="play('build',n)">Build it</button><button onclick="goNext()">Next →</button>`
  } else {
    panel.classList.remove('powered')
    stopCheer()
  }
  previousLive = won
}
function gemNote() {
  if (!inBuild || isDaily || !gemPars[n]) return ''
  return gemsFound().includes(n)
    ? `<p>${gemMark(n)} Gem found. The fewest parts without violet is ${gemPars[n]}.</p>`
    : `<p>${gemMark(n)} This board can be lit without any violet part. Do that to earn its gem.</p>`
}
function results() {
  const now = counts(),
    daily = isDaily && readDaily()
  const best = (daily ? daily.best : readScores()[modeName + '.' + n]) || now
  const summary = (s) => (inBuild ? plural(s.parts, 'part') + ' · ' : '') + plural(s.wires, 'wire')
  show(
    `<small>${daily ? 'DAILY / ' + spec.level.toUpperCase() : modeName.toUpperCase() + ' / ' + num(n)}</small><h2>Circuit live!</h2>${inBuild ? '<div class="bigStars">' + starMarkup(daily ? starCount(best.parts, spec.par) : boardStars(n)) + '</div>' : ''}<h3>${daily ? spec.title : levels[n].title}</h3><p>${inBuild ? verdict(now) + '<br>' : ''}${summary(now)}<br>Best circuit · ${summary(best)}${inBuild ? '<br>Par · ' + plural(currentPar(), 'part') : '<br>Hints and guides this visit · ' + hintsUsed}</p>${gemNote()}` +
      (daily
        ? `<p>${plural(daily.total, 'daily circuit')} solved so far. That’s today’s puzzle done. A new one arrives at midnight.</p><button class="go" onclick="shareDaily(this)">${shareLabel}</button><button onclick="home()">Main menu</button>`
        : `<p>${liveOf(modeName)} boards live</p><button onclick="boards()">All boards</button>`) +
      `<button onclick="$('dialog').close()">${inBuild && best.parts > currentPar() ? 'Try for three stars' : 'Review circuit'}</button>`,
  )
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
if (!training && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
// Keep the loose wire under the pointer while the view moves.
let edgeFrame, wirePointer
function edgeScroll() {
  edgeFrame = 0
  const e = wirePointer,
    g = inBuild ? gesture : drag
  if (!g?.moved || !e || !selected || $('dialog').open || !lobby.hidden) return
  if (
    (inBuild && (g.id !== e.pointerId || g.from !== selected)) ||
    (!inBuild && g.pointer !== e.pointerId)
  )
    return
  const r = stage.getBoundingClientRect()
  const speed = (v, min, max) =>
    Math.min(10, Math.max(0, (v - max + 34) / 3)) -
    Math.min(10, Math.max(0, (min + 34 - v) / 3))
  const x = stage.scrollLeft,
    y = stage.scrollTop
  stage.scrollBy(speed(e.clientX, r.left, r.right), speed(e.clientY, r.top, r.bottom))
  if (x === stage.scrollLeft && y === stage.scrollTop) return
  if (inBuild) $('#loose').innerHTML = cable(ports[selected], loc(e), ports[selected].t)
  else panel.onpointermove(e)
  edgeFrame = requestAnimationFrame(edgeScroll)
}
window.addEventListener('pointermove', (e) => {
  wirePointer = e
  if (!edgeFrame && (inBuild ? gesture : drag)) edgeFrame = requestAnimationFrame(edgeScroll)
})
for (const name of ['pointerup', 'pointercancel', 'blur'])
  window.addEventListener(name, () => (wirePointer = null))

// The signal runs from the Sources to the Receiver before the win lands.
function race() {
  const ranks = liveParts(),
    links = Object.entries(inBuild ? state.links : edges).filter(([d]) => ranks.has(parseInt(d)))
  const steps = Math.max(...ranks.values())
  const beat = Math.min(200, 1300 / steps)
  // A wire leaves as soon as the part feeding it has every input.
  panel.insertAdjacentHTML(
    'beforeend',
    '<g id="race" aria-hidden="true">' +
      links
        .map(([d, o]) =>
          path(
            wirePaths[d],
            '#fff',
            7,
            `pathLength="1" style="animation-delay:${ranks.get(parseInt(o)) * beat}ms;animation-duration:${beat + 160}ms"`,
          ),
        )
        .join('') +
      '</g>',
  )
  const overlay = $('#race')
  for (const [id, k] of ranks) {
    const el = panel.querySelector(`[data-part="${id}"]`)
    if (!el) continue
    el.classList.add('lit')
    el.style.animationDelay = k * beat + 'ms'
  }
  const scale = [0, 2, 4, 7, 9]
  for (let k = 0; k < steps; k++)
    raceTimers.push(
      setTimeout(() => {
        if (!options.sound || !overlay.isConnected) return
        const a = sound('click')
        a.volume = 0.32
        a.playbackRate = Math.min(4, 2 ** ((scale[k % 5] + 12 * Math.floor(k / 5)) / 12))
        a.currentTime = 0
        a.play().catch(() => {})
      }, k * beat),
    )
  return steps * beat + 120
}
function stopCheer() {
  raceTimers.forEach(clearTimeout)
  raceTimers = []
  endCheer()
}
// what is { title, note, tag, stars, confetti }, or { title, short } for a small one.
function celebrate(what) {
  stopCheer()
  panel.classList.remove('powered')
  if (what.stars) document.body.classList.add('cheering')
  const board = n
  raceTimers.push(
    setTimeout(
      () => {
        if (!won || n !== board || !lobby.hidden) return endCheer()
        panel.classList.add('powered')
        if (what.short) return toast(what.title)
        // Let the lit circuit shine for a beat before the stars arrive.
        raceTimers.push(setTimeout(() => showCheer(what), options.still ? 0 : 380))
      },
      options.still ? 0 : race(),
    ),
  )
}
function toast(title) {
  effect('win')
  document.querySelector('.spark')?.remove()
  const el = document.createElement('div')
  el.className = 'spark'
  el.setAttribute('aria-hidden', 'true')
  el.textContent = title
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1250)
}
