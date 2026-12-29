// The quick start: an interactive tour of every screen and button. It runs in the real
// pages (?tour=chapter) on a practice copy of the saves that is never written to disk.
const tourKey = 'braidboard.tour'
const tourQuery = new URLSearchParams(location.search)
const tourChapter = tourChapters.find((c) => c.id === tourQuery.get('tour'))
const tourList = tourChapters.filter((c) => !c.app || inApp)
function toursDone() {
  try {
    const list = JSON.parse(localStorage.getItem(tourKey))
    return Array.isArray(list) ? list.filter((id) => tourList.some((c) => c.id === id)) : []
  } catch {
    return []
  }
}
function openTour(id, step = 0) {
  const c = tourChapters.find((x) => x.id === id)
  const url = `${c.page}?${c.query || ''}tour=${id}${step ? '&step=' + step : ''}${c.hash || ''}`
  location.assign(url)
}
function nextTour(after) {
  const done = toursDone(),
    start = tourList.findIndex((c) => c.id === after) + 1
  return [...tourList.slice(start), ...tourList.slice(0, start)].find((c) => !done.includes(c.id))
}
function tourMenu() {
  const done = toursDone(),
    next = nextTour()
  show(`<div class="course"><small>QUICK START · ${done.length} / ${tourList.length} CHAPTERS</small><h2>Learn your way around</h2>
 <p>A hands-on tour of every screen and button. Each chapter takes a minute or two and never touches your progress.</p>
 <button class="go" onclick="openTour('${(next || tourList[0]).id}')">${next ? (done.length ? 'Continue' : 'Start') + ' · ' + next.title : 'Take it again'} →</button>
 ${tourList
   .map(
     (c, i) =>
       `<button class="lessonRow" onclick="openTour('${c.id}')"><small>${String(i + 1).padStart(2, '0')}</small>${c.title}<em>${done.includes(c.id) ? '✓' : '›'}</em></button>`,
   )
   .join('')}</div>`)
}
if (tourChapter) {
  // From here on, saves live in memory. Only the display settings carry over.
  const real = vault.getItem('braidboard.settings')
  memory = new Map(
    Object.entries(tourChapter.saves || {}).map(([k, v]) => [k, JSON.stringify(v)]),
  )
  if (real) memory.set('braidboard.settings', real)
  vault.getItem = (key) => memory.get(key) ?? null
  vault.setItem = (key, v) => (v === null ? memory.delete(key) : memory.set(key, String(v)))
  backup = applyData = readBackup = () => {}
  window.addEventListener('load', runTour)
}
function runTour() {
  signalCourse = () => {}
  const steps = tourChapter.steps.filter((s) => !s.web || !inApp)
  const asked = Number(tourQuery.get('step'))
  let at = Number.isInteger(asked) && asked > 0 && asked < steps.length ? asked : 0
  let step,
    data,
    acting = false,
    keyboard = false,
    tapped = false,
    leaving = false,
    missing = 0,
    placed = ''

  const layer = document.createElement('div')
  layer.id = 'tour'
  layer.innerHTML = `<div class="tourRing" hidden></div><div class="tourFinger" hidden></div>
 <div class="tourCard" tabindex="-1" role="group" aria-label="Quick start">
 <div class="tourTop"><small></small><button class="tourExit" aria-label="Leave the tour">${closeMark()}</button></div>
 <div class="tourBar"><i></i></div>
 <div aria-live="polite"><b></b><p></p></div>
 <div class="tourButtons"><button class="tourBack">Back</button><button class="tourShow">Do it for me</button><button class="tourNext">Next</button></div></div>`
  if (layer.showPopover) layer.popover = 'manual'
  const get = (s) => layer.querySelector(s),
    card = get('.tourCard'),
    ring = get('.tourRing'),
    finger = get('.tourFinger')

  const targets = () => {
    try {
      const main = step.on?.(data)
      const more = typeof step.also === 'function' ? step.also(data) : (step.also || []).map(pick).map((f) => f())
      return main ? [main, ...more.filter(Boolean)] : []
    } catch {
      return []
    }
  }
  const finished = () => {
    if (!step.act) return false
    if (step.safe || !step.done) return tapped
    try {
      return !!step.done(data)
    } catch {
      return false
    }
  }
  // Do a step without the player. Also used to rebuild a chapter when going back.
  function perform() {
    acting = true
    try {
      if (step.safe) tapped = true
      else if (step.show) step.show(data)
      else if (step.act) {
        targets()[0]?.click()
        tapped = true
      }
    } finally {
      acting = false
    }
  }
  function prepare() {
    step.before?.()
    data = step.was?.()
    tapped = false
    missing = 0
    finger.hidden = true
  }
  function enter() {
    step = steps[at]
    leaving = false
    prepare()
    get('small').textContent = `${tourChapter.title.toUpperCase()} · ${at + 1} / ${steps.length}`
    get('.tourBar i').style.width = (100 * at) / steps.length + '%'
    get('b').textContent = step.title
    get('p').textContent = step.text
    get('.tourBack').disabled = !at
    get('.tourShow').hidden = !step.act
    get('.tourNext').hidden = !!step.act
    card.classList.remove('good')
    const el = targets()[0]
    if (el && stage.contains(el) && el !== stage) reveal(el)
    else if (el && el !== stage) el.scrollIntoView({ block: 'center', inline: 'nearest' })
    placed = ''
    host()
    arrange()
    // Keyboard players land on the control. Nobody else needs a second outline.
    if (!keyboard) card.focus({ preventScroll: true })
    else if (step.act && step.act !== 'drag' && el?.matches?.('button, a, input, summary, .port'))
      el.focus({ preventScroll: true })
    else (step.act ? get('.tourShow') : get('.tourNext')).focus({ preventScroll: true })
  }
  // Bring a part or socket that is out of view to the middle of the board.
  function reveal(el) {
    const [x, y] = middle(el),
      r = stage.getBoundingClientRect()
    if (x < r.left + 30 || x > r.right - 30 || y < r.top + 30 || y > r.bottom - 30)
      stage.scrollBy(x - r.x - r.width / 2, y - r.y - r.height / 2)
  }
  function advance() {
    if (leaving) return
    leaving = true
    card.classList.add('good')
    setTimeout(
      () => {
        at++
        if (at < steps.length) enter()
        else finish()
      },
      step.act ? 650 : 0,
    )
  }
  function finish() {
    try {
      localStorage.setItem(tourKey, JSON.stringify([...new Set([...toursDone(), tourChapter.id])]))
    } catch {}
    const next = nextTour(tourChapter.id)
    stopped = true
    ring.hidden = finger.hidden = true
    card.classList.remove('good')
    card.classList.add('end')
    card.style.cssText = ''
    get('small').textContent = 'CHAPTER COMPLETE'
    get('.tourBar i').style.width = '100%'
    get('b').textContent = tourChapter.title
    get('p').textContent = next
      ? 'Up next: ' + next.title + '.'
      : 'That is every screen and button. You can replay any chapter from the main menu.'
    get('.tourButtons').innerHTML =
      '<button class="tourAll">All chapters</button><button class="tourNext"></button>'
    get('.tourNext').textContent = next ? 'Next chapter' : 'Finish'
    get('.tourNext').onclick = () => (next ? openTour(next.id) : exit())
    get('.tourAll').onclick = () => exit('?menu=tour')
    get('.tourNext').focus({ preventScroll: true })
  }
  const exit = (more = '') => location.assign('index.html' + more + '#home')
  let stopped = false

  get('.tourExit').onclick = () => exit()
  get('.tourBack').onclick = () => openTour(tourChapter.id, at - 1)
  get('.tourNext').onclick = advance
  get('.tourShow').onclick = () => {
    if (leaving || finished()) return
    const from = targets()[0]
    let ends
    try {
      ends = step.path?.(data)
    } catch {}
    if (!ends && from) ends = [middle(from), middle(from)]
    const calm = options.still || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!ends || calm) return perform()
    leaving = true
    finger.hidden = false
    const spot = ([x, y], size) => ({ transform: `translate(${x}px, ${y}px) scale(${size})` })
    const move = finger.animate(
      [spot(ends[0], 1.5), { ...spot(ends[0], 1), offset: 0.3 }, spot(ends[1], 1)],
      { duration: step.path ? 1100 : 550, easing: 'ease-in-out' },
    )
    move.onfinish = move.oncancel = () => {
      finger.hidden = true
      leaving = false
      perform()
    }
  }
  // The card's own clicks must not reach the window it is shown in.
  for (const type of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'keydown'])
    layer.addEventListener(type, (e) => e.stopPropagation())

  // Only the highlighted control answers. Everything else stays still.
  const allowed = (e) => {
    if (acting || layer.contains(e.target)) return true
    if (stopped || leaving || !step?.act) return false
    if (step.allow) return step.allow().contains(e.target)
    const [el, ...more] = targets()
    if (!el || !(e.target instanceof Node)) return false
    return el.contains(e.target) || (step.act === 'tap' && !!more.length && el === stage)
  }
  function guard(e) {
    if (e.isTrusted) keyboard = e.type === 'keydown' || (keyboard && e.type === 'click')
    if (!allowed(e)) {
      if (e.type === 'keydown' && e.key === 'Tab') return
      e.stopImmediatePropagation()
      if (['click', 'keydown', 'mousedown'].includes(e.type) && e.cancelable) e.preventDefault()
      if (e.type === 'pointerdown' && !stopped) {
        ring.classList.remove('nudge')
        void ring.offsetWidth
        ring.classList.add('nudge')
      }
      return
    }
    if (layer.contains(e.target) || acting || !e.isTrusted) return
    if (e.type === 'click') {
      if (step.safe) {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
      tapped = true
      // Close the step at once, so a quick second tap cannot undo it.
      setTimeout(() => {
        if (!stopped && !leaving && finished()) advance()
      })
    }
    if (e.type === 'keydown' && e.key === 'Escape') {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  }
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick', 'keydown'])
    window.addEventListener(type, guard, { capture: true, passive: false })
  window.addEventListener(
    'cancel',
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    true,
  )

  // Keep the card in whichever window is on top, beside the control it is about.
  function host() {
    const top = document.querySelector('#optic[open]') || document.querySelector('dialog[open]')
    const parent = top || document.body
    if (layer.parentNode === parent) return
    parent.append(layer)
    if (layer.showPopover) layer.showPopover()
    placed = ''
  }
  function arrange() {
    const list = targets()
      .map((el) => (el.matches?.('[data-part], .port') ? el.querySelector(el.matches('.port') ? 'circle:last-child' : 'rect') : el))
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width || r.height)
    if (step.on && !list.length) {
      ring.hidden = true
      // The control has gone, for example because a window closed. Rebuild the step.
      if (!leaving && step.act && ++missing === 90 && tourQuery.get('retry') !== String(at)) {
        const c = tourChapter
        location.replace(
          `${c.page}?${c.query || ''}tour=${c.id}&step=${at}&retry=${at}${c.hash || ''}`,
        )
      }
    } else missing = 0
    const pad = 7,
      box = list.length && {
        l: Math.max(3, Math.min(...list.map((r) => r.left)) - pad),
        t: Math.max(3, Math.min(...list.map((r) => r.top)) - pad),
        r: Math.min(innerWidth - 3, Math.max(...list.map((r) => r.right)) + pad),
        b: Math.min(innerHeight - 3, Math.max(...list.map((r) => r.bottom)) + pad),
      }
    const key = JSON.stringify([box, innerWidth, innerHeight, at, card.offsetHeight])
    if (key === placed) return
    placed = key
    ring.hidden = !box
    layer.classList.toggle('plain', !box)
    const w = card.offsetWidth,
      h = card.offsetHeight,
      edge = 10
    let spots = [[(innerWidth - w) / 2, (innerHeight - h) / 2]]
    if (box) {
      Object.assign(ring.style, {
        left: box.l + 'px',
        top: box.t + 'px',
        width: box.r - box.l + 'px',
        height: box.b - box.t + 'px',
      })
      const x = (box.l + box.r - w) / 2,
        y = (box.t + box.b - h) / 2
      spots = [
        [x, box.b + 14],
        [x, box.t - h - 14],
        [box.r + 14, y],
        [box.l - w - 14, y],
        [x, innerHeight - h - edge],
        [x, edge],
      ]
    }
    const safe = getComputedStyle(layer)
    const top = edge + (parseFloat(safe.paddingTop) || 0),
      bottom = edge + (parseFloat(safe.paddingBottom) || 0)
    let best
    for (const [i, [x, y]] of spots.entries()) {
      const px = Math.max(edge, Math.min(innerWidth - w - edge, x)),
        py = Math.max(top, Math.min(innerHeight - h - bottom, y))
      const cover = box
        ? Math.max(0, Math.min(px + w, box.r) - Math.max(px, box.l)) *
          Math.max(0, Math.min(py + h, box.b) - Math.max(py, box.t))
        : 0
      if (!best || cover + i < best.score) best = { px, py, score: cover + i }
    }
    card.style.left = best.px + 'px'
    card.style.top = best.py + 'px'
  }
  // A window can change size under the control, so keep the control in sight.
  let lastLook = 0
  function keepInView() {
    const el = targets()[0],
      box = el?.closest?.('dialog')?.getBoundingClientRect(),
      now = performance.now()
    if (!box || now - lastLook < 250) return
    lastLook = now
    const r = el.getBoundingClientRect()
    if (r.top < Math.max(0, box.top) || r.bottom > Math.min(innerHeight, box.bottom))
      el.scrollIntoView({ block: 'center', inline: 'nearest' })
  }
  function watch() {
    host()
    if (!stopped) {
      if (!leaving && finished()) advance()
      if (!stopped) {
        keepInView()
        arrange()
      }
    }
    requestAnimationFrame(watch)
  }

  // Rebuild everything before the current step, quietly.
  const { sound, haptics } = options
  options.sound = options.haptics = false
  tourChapter.setup?.()
  for (let i = 0; i < at; i++) {
    step = steps[i]
    prepare()
    if (step.act) perform()
  }
  Object.assign(options, { sound, haptics })
  document.body.classList.add('touring')
  enter()
  requestAnimationFrame(watch)
}
function closeMark() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
}
if (tourQuery.get('menu') === 'tour')
  window.addEventListener('load', () => {
    try {
      history.replaceState(null, '', 'index.html#home')
    } catch {}
    tourMenu()
  })
