// The one place that draws and moves things on a board. Learn and Build both describe
// their parts to drawBench(), so a Source looks the same wherever it appears.

// ---- Cases ----------------------------------------------------------------------
// A part is { id, name, tag, x, y, z, ins, outs, live, open }. Each entry in ins and
// outs is { t, live }: the signal, if known, and whether a wire is powering it.
const caseWidth = 176
function caseHeight(m, tall) {
  return !tall && Math.max(m.ins.length, m.outs.length) > 2 ? 148 : 112
}
function caseStyle(m) {
  if (laws[m.name]) return ['#2b2140', '#c79bff']
  if (m.tag) return ['#2b2824', '#f1c06a']
  if (m.name === 'Receiver') return ['#14292b', '#5fdcbb']
  if (m.name === 'Source') return ['#182a3c', '#6aa5d8']
  return ['#1c2635', '#7f94b2']
}
function drawCase(m, tall) {
  const w = caseWidth,
    h = caseHeight(m, tall),
    [fill, trim] = caseStyle(m),
    solo = !m.ins.length || !m.outs.length,
    lit = m.name === 'Receiver' && m.live
  // The title sits away from the sockets, always with its icon first and its lamp last.
  const titleY = !tall ? -h / 2 + 20 : !m.ins.length ? -36 : !m.outs.length ? 37 : 0
  let body =
    rect(-w / 2, -h / 2 + 4, w, h, 18, '#070c14') +
    (lit ? rect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 22, 'none', '#6bffcb') : '') +
    rect(-w / 2, -h / 2, w, h, 18, fill, lit ? '#6bffcb' : trim)
  body += `<g transform="translate(${-w / 2 + 12} ${titleY - 7.5}) scale(.625)">${path(iconPath(m.name), trim, 2.3)}</g>`
  body += labText(
    -w / 2 + 33,
    titleY + 4.2,
    m.name.toUpperCase() + (m.tag ? ' ' + m.tag : ''),
    12,
    '#e4ecf8',
    'start',
  )
  if (m.open)
    body += labText(w / 2 - 26, titleY + 4, m.open.slice(0, 4), 11, '#ffca78', 'end')
  body += circle(w / 2 - 15, titleY, 3.5, m.live ? '#65f8c9' : '#4d5b70')
  let ends = ''
  for (const side of [-1, 1]) {
    const row = side < 0 ? m.ins : m.outs
    row.forEach(({ t, live }, k) => {
      const shift = (k - (row.length - 1) / 2) * (tall ? 54 : 42),
        key = (side < 0 ? 'd' : 'o') + m.id + (k ? '.' + k : ''),
        px = tall ? shift : (side * w) / 2,
        py = tall ? (side * h) / 2 : shift + 11,
        sx = solo ? 0 : tall ? shift : side * 41,
        sy = solo ? (tall ? side * 4 : 11) : tall ? side * 27 : py,
        size = solo ? 30 : 15.5
      const always = m.name === 'Source' || m.name === 'Receiver'
      body += `<g data-pin="${key}" ${t && !live && !always ? 'class="waiting"' : ''}>${
        t
          ? sig(t, sx, sy, size)
          : circle(sx, sy, 11, 'none', 'stroke="#5d6e87" stroke-dasharray="3 3"') +
            labText(
              sx,
              sy + 4.2,
              /braider/i.test(m.name) ? 'LR'[k] : k + 1,
              12,
              '#a9bad0',
            )
      }</g>`
      ports[key] = { id: key.slice(1), t, side, x: m.x + px, y: m.y + py, active: live }
      const role = side < 0 ? 'input' : 'output'
      ends +=
        `<g class="port" data-key="${key}" role="button" tabindex="0" aria-label="${m.name}${m.tag ? ' ' + m.tag : ''} ${role}${row.length > 1 ? ' ' + (k + 1) : ''}${t ? ', ' + words(t) : ''}" transform="translate(${px} ${py})">` +
        circle(0, 0, 20, 'none', `class="halo" stroke="${inkOf(t)}"`) +
        circle(0, 0, 15, '#0a111b', `stroke="${trim}" stroke-width="1.5"`) +
        circle(0, 0, 11, live ? inkOf(t) : '#16202e', `stroke="${inkOf(t)}" stroke-width="2"`) +
        (live
          ? socketMark(t, '#0c1624')
          : side < 0
            ? path('M-4 0H4M0 -4V4', inkOf(t), 2)
            : '') +
        circle(0, 0, 22, 'transparent') +
        '</g>'
    })
  }
  if (!solo && !tall) body += mark('>', 0, 11, 15, '#8398b5')
  return `<g data-part="${m.id}" transform="translate(${m.x} ${m.y})">${body}${ends}</g>`
}

// ---- Wires ----------------------------------------------------------------------
// One curve. A bend moves its middle by that amount, wherever its ends are.
function wireCurve(a, b, bend = [0, 0]) {
  const gap = portrait ? b.y - a.y : b.x - a.x,
    reach = Math.max(Math.abs(gap) * 0.5, Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) / 2)),
    x = portrait ? 0 : reach,
    y = portrait ? reach : 0
  const [u, v] = [bend[0] / 0.75, bend[1] / 0.75]
  return [a.x, a.y, a.x + x + u, a.y + y + v, b.x - x + u, b.y - y + v, b.x, b.y]
}
const curvePath = ([a, b, c, d, e, f, g, h]) => `M${a} ${b}C${c} ${d} ${e} ${f} ${g} ${h}`
const cablePath = (a, b, bend) => curvePath(wireCurve(a, b, bend))
function curvePoints([a, b, c, d, e, f, g, h]) {
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      s = 1 - t,
      at = (p, q, r, u) => s * s * s * p + 3 * s * s * t * q + 3 * s * t * t * r + t * t * t * u
    return [at(a, c, e, g), at(b, d, f, h)]
  })
}
function cable(a, b, t, d = cablePath(a, b)) {
  return (
    path(d, '#070b11', 13) +
    path(d, inkOf(t), 8) +
    (colors[t] ? '' : path(d, '#1b2636', 3, 'stroke-dasharray="1 7"')) +
    path(d, 'white', 3, 'class="pulse" opacity=".6" stroke-dasharray="5 195"')
  )
}
// Swing a wire around any case it would hide behind, unless the player has bent it.
function clearBend(a, b, cases) {
  const others = cases.filter(
    (c) => c.id !== parseInt(a.id) && c.id !== parseInt(b.id),
  )
  if (!others.length) return undefined
  const blocked = (bend) =>
    curvePoints(wireCurve(a, b, bend)).some(([x, y]) =>
      others.some((c) => Math.abs(x - c.x) < c.w / 2 + 5 && Math.abs(y - c.y) < c.h / 2 + 5),
    )
  if (!blocked()) return undefined
  for (let far = 60; far <= 420; far += 40)
    for (const s of [-far, far]) {
      const bend = portrait ? [s, 0] : [0, s]
      if (!blocked(bend)) return bend
    }
}

// ---- The board ------------------------------------------------------------------
let bounds = { x: 0, y: 0, w: 800, h: 400 },
  wirePaths = {}
function drawBench(list, links, bends) {
  ports = {}
  wirePaths = {}
  const order = [...list].sort((a, b) => (a.z || 0) - (b.z || 0))
  const cases = order.map((m) => drawCase(m, portrait)).join('')
  const boxes = list.map((m) => ({
    id: m.id,
    x: m.x,
    y: m.y,
    w: caseWidth,
    h: caseHeight(m, portrait),
  }))
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  const cover = (x, y, dx, dy) => {
    left = Math.min(left, x - dx)
    right = Math.max(right, x + dx)
    top = Math.min(top, y - dy)
    bottom = Math.max(bottom, y + dy)
  }
  for (const b of boxes) cover(b.x, b.y, b.w / 2 + 22, b.h / 2 + 22)
  const wires = Object.entries(links)
    .map(([d, o]) => {
      const a = ports['o' + o],
        b = ports['d' + d]
      if (!a || !b) return ''
      const curve = wireCurve(a, b, bends[d] || clearBend(a, b, boxes))
      for (const [x, y] of curvePoints(curve)) cover(x, y, 12, 12)
      const line = (wirePaths[d] = curvePath(curve))
      return `<g data-wire="${d}">${cable(a, b, a.t, line)}${path(line, 'transparent', 26, 'pointer-events="stroke"')}</g>`
    })
    .join('')
  bounds = { x: left - 12, y: top - 12, w: right - left + 24, h: bottom - top + 24 }
  panel.innerHTML = wires + cases + '<g id="loose"></g>'
}

// Ring the chosen output and every input it can reach. This changes the board in
// place: replacing a socket while a finger is on it makes phones drop the drag.
function ringMatches(fits) {
  for (const el of panel.querySelectorAll('.port')) {
    const { key } = el.dataset
    el.classList.toggle(
      'match',
      !!selected &&
        (key === selected || (ports[key].side < 0 && !!fits(selected.slice(1), ports[key].id))),
    )
  }
}

// ---- The view -------------------------------------------------------------------
// The drawing is always at least as large as the window onto it, so nothing is cut
// off and every spot you can see is a spot you can use.
let view = { x: 0, y: 0, w: 800, h: 400 },
  ratio = 0,
  autoFit = true
function showRegion(x, y) {
  const w = stage.clientWidth / ratio,
    h = stage.clientHeight / ratio
  const right = Math.max(x + w, bounds.x + bounds.w),
    bottom = Math.max(y + h, bounds.y + bounds.h)
  view = { x: Math.min(x, bounds.x), y: Math.min(y, bounds.y) }
  view.w = right - view.x
  view.h = bottom - view.y
  // A sliver of overflow would only add a pointless scroll.
  if (view.w * ratio - stage.clientWidth < 1) view.w = w
  if (view.h * ratio - stage.clientHeight < 1) view.h = h
  panel.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`)
  panel.style.width = view.w * ratio + 'px'
  panel.style.height = view.h * ratio + 'px'
  stage.scrollTo((x - view.x) * ratio, (y - view.y) * ratio)
  $('#scale').textContent = Math.round(ratio * 100) + '%'
}
const viewLeft = () => view.x + stage.scrollLeft / ratio,
  viewTop = () => view.y + stage.scrollTop / ratio
function fitPanel() {
  const sw = stage.clientWidth,
    sh = stage.clientHeight
  if (!sw || !sh || moving) return
  if (!ratio) autoFit = true
  const fit = Math.min(1.4, sw / bounds.w, sh / bounds.h)
  if (autoFit) {
    ratio = fit
    showRegion(bounds.x + (bounds.w - sw / ratio) / 2, bounds.y + (bounds.h - sh / ratio) / 2)
  } else showRegion(viewLeft(), viewTop())
}
// Boards open whole. Long ones that would be too small to read show the first parts.
function openView() {
  const sw = stage.clientWidth,
    sh = stage.clientHeight
  if (!sw || !sh) return
  const across = portrait ? sw / bounds.w : sh / bounds.h
  const fit = Math.min(1.4, sw / bounds.w, sh / bounds.h),
    best = fit > 0.62 ? fit : Math.min(0.9, Math.max(0.62, across))
  autoFit = best === fit
  ratio = best
  const middle = (at, size, room) => at + (size - room / ratio) / 2
  if (autoFit) return fitPanel()
  showRegion(
    portrait ? middle(bounds.x, bounds.w, sw) : bounds.x,
    portrait ? bounds.y : middle(bounds.y, bounds.h, sh),
  )
}
function zoom(factor, x, y) {
  const s = stage.getBoundingClientRect()
  x = (x ?? s.left + s.width / 2) - s.left
  y = (y ?? s.top + s.height / 2) - s.top
  if (!factor) {
    ratio = 0
    fitPanel()
  } else {
    const u = viewLeft() + x / ratio,
      v = viewTop() + y / ratio
    autoFit = false
    ratio = Math.min(8, Math.max(0.15, ratio * factor))
    showRegion(u - x / ratio, v - y / ratio)
  }
  if (coached && focusKey) centerPort(focusKey)
}
function loc(e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(panel.getScreenCTM().inverse())
}
function midpoint() {
  const r = stage.getBoundingClientRect()
  return loc({ clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })
}
function centerPort(key) {
  const p = ports[key]
  if (!p || moving) return
  const x = (p.x - view.x) * ratio - stage.scrollLeft,
    y = (p.y - view.y) * ratio - stage.scrollTop
  if (x < 26 || y < 26 || x > stage.clientWidth - 26 || y > stage.clientHeight - 26)
    stage.scrollBy(x - stage.clientWidth / 2, y - stage.clientHeight / 2)
}

// ---- Moving parts and wires -----------------------------------------------------
// Anything can go anywhere, including on top of something else. The page supplies
// `mover`: how to read a position, change it, keep the result and handle a tap.
let moving = null
const farthest = 100000
function moveTo(e) {
  const g = moving,
    q = loc(e),
    clamp = (v) => Math.round(Math.max(-farthest, Math.min(farthest, v)))
  const spot = [clamp(g.start[0] + q.x - g.from.x), clamp(g.start[1] + q.y - g.from.y)]
  if (g.part != null) mover.setPart(+g.part, spot)
  else mover.setBend(g.wire, spot)
  mover.paint()
}
// Near an edge the board slides along, so a drag is never stopped by the screen.
function slide() {
  const g = moving
  if (!g) return
  g.frame = 0
  if (!g.moved) return
  const r = stage.getBoundingClientRect(),
    e = g.last
  const push = (v, min, max) =>
    v > max - 28 ? Math.min(9, (v - max + 28) / 3) : v < min + 28 ? -Math.min(9, (min + 28 - v) / 3) : 0
  const dx = push(e.clientX, r.left, r.right),
    dy = push(e.clientY, r.top, r.bottom)
  if (!dx && !dy) return
  showRegion(viewLeft() + dx / ratio, viewTop() + dy / ratio)
  moveTo(e)
  g.frame = requestAnimationFrame(slide)
}
panel?.addEventListener('pointerdown', (e) => {
  if (moving || e.button !== 0 || !e.isPrimary) return
  const el = e.target.closest('[data-key],[data-part],[data-wire]')
  if (!el || el.dataset.key) return
  e.preventDefault()
  if (e.isTrusted) panel.setPointerCapture(e.pointerId)
  const { part, wire } = el.dataset
  moving = {
    id: e.pointerId,
    part,
    wire,
    x: e.clientX,
    y: e.clientY,
    from: loc(e),
    before: mover.snapshot(),
    start: part != null ? mover.part(+part) : mover.bend(wire),
    last: e,
  }
  // Pick up an automatic curve where it is, so the wire does not jump.
  if (wire && !moving.start) {
    const a = ports['o' + mover.links()[wire]],
      b = ports['d' + wire],
      at = curvePoints(
        wirePaths[wire]
          .match(/-?[\d.]+(?:e-?\d+)?/g)
          .map(Number),
      )[8],
      plain = curvePoints(wireCurve(a, b))[8]
    moving.start = [at[0] - plain[0], at[1] - plain[1]]
  }
})
window.addEventListener('pointermove', (e) => {
  const g = moving
  if (!g || g.id !== e.pointerId) return
  g.last = e
  if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return
  if (!g.moved) {
    g.moved = true
    autoFit = false
    panel.classList.add('moving')
  }
  moveTo(e)
  g.frame ||= requestAnimationFrame(slide)
})
window.addEventListener('pointerup', (e) => {
  const g = moving
  if (!g || g.id !== e.pointerId) return
  moving = null
  cancelAnimationFrame(g.frame)
  panel.classList.remove('moving')
  if (g.moved) mover.keep(g.before)
  else if (g.part != null) mover.tap(+g.part)
  else msg.textContent = 'Drag a wire to bend it. Tap its input to unplug it.'
})
function stopMoving() {
  const g = moving
  if (!g) return
  moving = null
  cancelAnimationFrame(g.frame)
  panel.classList.remove('moving')
  mover.revert(g.before)
}
window.addEventListener('pointercancel', stopMoving)

// ---- Panning and pinching -------------------------------------------------------
const onThing = (e) => e.target.closest('[data-key],[data-part],[data-wire]')
stage?.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length > 1) {
      // A second finger means a pinch, not a drag. Stopping the drag redraws the board,
      // so listen on the touched elements themselves: they may no longer be part of it.
      span = 0
      for (const { target } of e.touches)
        target.addEventListener('touchmove', pinch, { passive: false })
      stopMoving()
      dropWire()
    } else if (onThing(e) && e.cancelable) e.preventDefault()
  },
  { passive: false },
)
stage?.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.009), e.clientX, e.clientY)
  },
  { passive: false },
)
let span = 0
function pinch(e) {
  if (e.touches.length !== 2) return (span = 0)
  if (e.cancelable) e.preventDefault()
  const [a, b] = e.touches,
    d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  if (span) zoom(d / span, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
  span = d
}
let pan = null
stage?.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || onThing(e)) return
  pan = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop }
})
window.addEventListener('pointermove', (e) => {
  if (!pan || !e.buttons) return
  stage.scrollTo(pan.left + pan.x - e.clientX, pan.top + pan.y - e.clientY)
})
window.addEventListener('pointerup', () => (pan = null))
