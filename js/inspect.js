// Read-only second modal. Never replace the live lesson, editor or scope.
;(() => {
  const ui = document.createElement('dialog')
  ui.id = 'optic'
  ui.setAttribute('aria-labelledby', 'opticTitle')
  document.body.append(ui)
  const q = (s) => ui.querySelector(s)
  const labels = {
    '&': ['Left core', 'Right core'],
    '|': ['Left option', 'Right option'],
    '>': ['Accepts', 'Produces'],
    '=': ['First end', 'Second end'],
  }
  const notes = {
    '&': 'Both cores travel together, in order.',
    '|': 'One of the two channels is live.',
    '>': 'The cartridge accepts the first signal and produces the second.',
    '=': 'The route works in both directions.',
    V: 'Void · the hollow pink ring.',
    R: 'Coral · horizontal line.',
    B: 'Blue · vertical line.',
    G: 'Mint · cross.',
    Y: 'Gold · slash.',
    '?': 'An open slot. Choose a signal or connect a feed to fill it.',
    _: 'An external wire fills this input when you connect it.',
  }
  function kind(t) {
    if (!t || t === '?') return 'Open slot'
    if (t === '_') return 'External feed'
    if (t === 'V') return 'Void'
    if (t[0] === '>' && parts(t)[1] === 'V') return 'Nullifier'
    return names[t] || tech[t[0]]
  }
  function signal(t, title) {
    const pair = labels[t[0]]
    return {
      t,
      title: title || kind(t),
      help: notes[t[0]],
      items: pair ? parts(t).map((s, i) => ({ label: pair[i], t: s })) : [],
    }
  }
  function device(id) {
    const m = nodes[id],
      title = machineName(m)
    const items = scopeTypes(id).map(([label, t]) => ({ label, t: t || '?' }))
    if (inBuild && !labState.out[id]) {
      const draft = pendingShape(
        m,
        labState.values[id].map((a) => a?.t),
      )
      if (draft) items.push({ label: 'Output preview', t: draft })
    }
    return {
      id,
      title: title + (m.tag ? ' ' + m.tag : ''),
      picture: illustration(id),
      items,
      help: captions[title] || 'Tap a signal below to inspect it.',
    }
  }
  function example(name) {
    const shapes = {
      Braider: [['R', 'B'], ['&RB']],
      Unbraider: [['&RB'], ['R', 'B']],
      Driver: [['>RB', 'R'], ['B']],
      Forge: [['B'], ['>RB']],
      'Flux L': [['R'], ['|RB']],
      'Flux R': [['B'], ['|RB']],
      Switchboard: [['|RB', '>RG', '>BG'], ['G']],
      Reactor: [['V'], ['G']],
      Coupler: [['>RB', '>BR'], ['=RB']],
      Release: [['=RB'], ['>RB', '>BR']],
    }
    const [ins, outs] = shapes[name] || [[], [laws[name].signature('R', 'B')]]
    return {
      title: name + ' · Example',
      help: captions[name],
      items: [
        ...ins.map((t, i) => ({ label: 'Input ' + (i + 1), t })),
        ...outs.map((t, i) => ({ label: 'Output ' + (i + 1), t })),
      ],
    }
  }
  function catalogPage() {
    const items = []
    nodes.forEach((m, id) => {
      const row = scopeTypes(id).find((r) => r[1])
      items.push({ id, label: machineName(m) + (m.tag ? ' ' + m.tag : ''), thumb: row?.[1] })
    })
    if (inBuild)
      document
        .querySelectorAll('#tray [data-tool]')
        .forEach((b) => items.push({ example: b.dataset.tool, label: b.dataset.tool }))
    return {
      title: 'Hardware',
      items,
      help: 'Inspect a case or a tray example without changing any wires.',
    }
  }
  let page, stack, paused, origin, scroll, stageBox
  const thumb = (t) =>
    `<svg aria-hidden="true" viewBox="-68 -41 136 82">${sig(t, 0, 0, 43)}</svg>`
  function open(data) {
    if (ui.open) return
    paused = typeof watching !== 'undefined' && watching
    if (paused) clearTimeout(timer)
    origin = document.querySelector('dialog[open]') || document.scrollingElement
    scroll = origin.scrollTop
    stageBox = panel ? [$('#stage').scrollLeft, $('#stage').scrollTop] : null
    stack = []
    page = data
    ui.showModal()
    render()
  }
  ui.onclose = () => {
    // The browser can deliver close after the player has already opened another part.
    if (ui.open) return
    if (paused && watching) scheduleDemo()
    if (origin) origin.scrollTop = scroll
    if (stageBox) $('#stage').scrollTo(...stageBox)
    ui.replaceChildren()
  }
  function enter(p) {
    stack.push({ page, top: ui.scrollTop })
    page = p
    render()
  }
  function back(index = stack.length - 1) {
    if (index < 0) {
      ui.close()
      return
    }
    const prev = stack[index]
    stack.length = index
    page = prev.page
    render()
    ui.scrollTop = prev.top
  }
  function select(item) {
    enter(
      item.id != null
        ? device(item.id)
        : item.example
          ? example(item.example)
          : signal(item.t, item.label),
    )
  }
  const pointers = new Map()
  let moved = false,
    hit,
    zoom = 1,
    x = 0,
    y = 0
  function render() {
    pointers.clear()
    let photo = page.picture
    if (page.t)
      photo = `<svg viewBox="-160 -94 320 188" aria-hidden="true">${sig(page.t, 0, 0, page.t.length === 1 ? 112 : 98, '')}</svg>`
    const caption = page.t ? kind(page.t) : page.title
    const crumb = stack
      .map(({ page: p }, i) => `<button data-back="${i}">${p.title}</button> › `)
      .join('')
    ui.innerHTML = `<div class="opticHead"><button data-action="back" aria-label="Previous layer" ${stack.length ? '' : 'disabled'}>←</button><div><small>INSPECT · ${stack.length + 1}</small><h2 id="opticTitle" aria-live="polite">${page.t && page.title !== caption ? page.title + ' · ' : ''}${caption}</h2></div><button data-action="close">Done</button></div>
   ${crumb ? '<div class="crumbs">' + crumb + page.title + '</div>' : ''}
   ${
     photo
       ? `<div class="opticView" tabindex="0" aria-label="Zoomable diagram. Use plus and minus to zoom, arrow keys to pan.">${photo}</div>
   <div class="opticBar"><button data-action="minus" aria-label="Zoom out">${minusMark}</button><output></output><button data-action="plus" aria-label="Zoom in">${plusMark}</button><button data-action="fit">Fit</button></div>`
       : ''
   }
   <p>${page.help}</p>
   <div class="opticRows">${page.items.map((item, i) => `<button data-index="${i}">${item.t || item.thumb ? thumb(item.t || item.thumb) : `<span class="sample">${item.example ? 'TRAY' : 'CASE'}</span>`}<span>${item.label}${item.t ? '<b>' + kind(item.t) + '</b>' : ''}</span><i>›</i></button>`).join('')}</div>`
    if (photo) {
      const svg = q('.opticView svg')
      svg.removeAttribute('class')
      svg.querySelectorAll('[tabindex]').forEach((el) => el.removeAttribute('tabindex'))
      zoom = page.zoom || 1
      x = page.x || 0
      y = page.y || 0
      paint()
    }
    q('[data-action="close"]').focus({ preventScroll: true })
    ui.scrollTop = 0
    if (crumb) q('.crumbs').scrollLeft = q('.crumbs').scrollWidth
  }
  function paint() {
    const view = q('.opticView')
    if (!view) return
    const dx = (view.clientWidth * (zoom - 1)) / 2,
      dy = (view.clientHeight * (zoom - 1)) / 2
    x = Math.max(-dx, Math.min(dx, x))
    y = Math.max(-dy, Math.min(dy, y))
    Object.assign(page, { x, y, zoom })
    view.firstElementChild.style.transform = `translate(${x}px,${y}px) scale(${zoom})`
    q('output').textContent = Math.round(zoom * 100) + '%'
    q('[data-action=minus]').disabled = zoom <= 1
    q('[data-action=plus]').disabled = zoom >= 16
  }
  function scale(f, cx = 0, cy = 0) {
    const next = Math.max(1, Math.min(16, zoom * f))
    x = cx + ((x - cx) * next) / zoom
    y = cy + ((y - cy) * next) / zoom
    zoom = next
    paint()
  }
  function action(k) {
    if (k === 'close') return ui.close()
    if (k === 'back') return back()
    if (!q('.opticView')) return
    if (k === 'fit') scale(0)
    if (k === 'plus') scale(1.5)
    if (k === 'minus') scale(1 / 1.5)
  }
  ui.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.back != null) back(+b.dataset.back)
    else if (b.dataset.index != null) select(page.items[+b.dataset.index])
    else action(b.dataset.action)
  }
  ui.onkeydown = (e) => {
    e.stopPropagation()
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const key = { '+': 'plus', '=': 'plus', '-': 'minus', 0: 'fit', Backspace: 'back' }[e.key]
    if (key) {
      e.preventDefault()
      action(key)
    }
    if (e.target === q('.opticView') && e.key.startsWith('Arrow')) {
      e.preventDefault()
      x += e.key === 'ArrowLeft' ? 45 : e.key === 'ArrowRight' ? -45 : 0
      y += e.key === 'ArrowUp' ? 45 : e.key === 'ArrowDown' ? -45 : 0
      paint()
    }
  }
  function point(e) {
    const r = q('.opticView').getBoundingClientRect()
    return { x: e.clientX - r.x - r.width / 2, y: e.clientY - r.y - r.height / 2 }
  }
  ui.addEventListener(
    'wheel',
    (e) => {
      if (!e.target.closest('.opticView') || e.metaKey) return
      e.preventDefault()
      const p = point(e)
      scale(Math.exp(-e.deltaY * 0.002), p.x, p.y)
    },
    { passive: false },
  )
  function geometry() {
    const [a, b] = pointers.values()
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          d: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        }
      : { ...a, d: 1 }
  }
  ui.onpointerdown = (e) => {
    const view = e.target.closest('.opticView')
    if (!view || e.button !== 0 || pointers.size >= 2) return
    const p = point(e)
    if (!pointers.size) {
      hit = { el: e.target, ...p }
      moved = false
    } else moved = true
    pointers.set(e.pointerId, p)
    view.setPointerCapture(e.pointerId)
  }
  ui.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    const a = geometry(),
      p = point(e)
    pointers.set(e.pointerId, p)
    const b = geometry()
    if (Math.hypot(p.x - hit.x, p.y - hit.y) > 5) moved = true
    x += b.x - a.x
    y += b.y - a.y
    scale(b.d / a.d, b.x, b.y)
  }
  ui.onpointercancel = ui.onlostpointercapture = (e) => {
    if (pointers.delete(e.pointerId)) moved = true
  }
  ui.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || moved || pointers.size) return
    const branch = hit.el.closest('[data-route]')?.dataset.route
    if (branch && page.t) {
      for (const bit of branch) {
        stack.push({ page, top: 0 })
        const item = page.items[Number(bit)]
        page = signal(item.t, item.label)
      }
      render()
      return
    }
    const pin = hit.el.closest('[data-pin]')?.dataset.pin
    if (pin && page.id != null) {
      const m = nodes[page.id]
      const idx =
        (pin.startsWith('o')
          ? currentLab
            ? m.ins.length
            : m.kind === 's'
              ? 0
              : m.kind === '+'
                ? 2
                : 1
          : 0) + Number(pin.split('.')[1] || 0)
      if (page.items[idx]) {
        select(page.items[idx])
        return
      }
    }
    scale(zoom >= 16 ? 0 : 2, hit.x, hit.y)
  }
  new ResizeObserver(() => {
    if (ui.open) paint()
  }).observe(ui)
  function inspect(el) {
    if (el.hasAttribute('data-catalog')) return open(catalogPage())
    if (el.dataset.device != null) return open(device(+el.dataset.device))
    open(signal(decodeURIComponent(el.dataset.look), el.dataset.label))
  }
  const buttons = '[data-catalog],[data-device],[data-look]'
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target.closest(buttons)
      if (!el || ui.open) return
      e.preventDefault()
      e.stopPropagation()
      inspect(el)
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (ui.open || !['Enter', ' '].includes(e.key)) return
      const el = e.target.closest(buttons)
      if (el && el.tagName !== 'BUTTON') {
        e.preventDefault()
        e.stopPropagation()
        inspect(el)
      }
    },
    true,
  )
  if (panel) {
    $('#count').insertAdjacentHTML(
      'afterend',
      '<button id="inspectAll" data-catalog aria-label="Inspect hardware" title="Inspect hardware"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l7 7M6 10h8M10 6v8"/></svg></button>',
    )
  }
})()
