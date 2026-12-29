'use strict'
let n,
  spec,
  state,
  nodes,
  ports,
  selected,
  portrait,
  won,
  gesture,
  undoStates = [],
  redoStates = []
const toolsList = Object.keys(machines).filter(
  (k) => !['Source', 'Receiver', 'Test'].includes(k),
)
const closeBox = () => $('dialog').close()
function show(html) {
  $('article').innerHTML = html
  if (!$('dialog').open) $('dialog').showModal()
  $('dialog').scrollTop = 0
}
function fresh() {
  let items = [],
    supply = spec.supply,
    goals = spec.goals
  let vertical = stage.clientWidth < 680
  let W = vertical ? Math.max(460, supply.length * 198) : 1120,
    H = vertical ? 740 : Math.max(520, supply.length * 134)
  function line(arr, isGoal) {
    arr.forEach((type, i) => {
      let x = vertical ? W / 2 + 196 * (i - (arr.length - 1) / 2) : isGoal ? W - 114 : 114
      let y = vertical ? (isGoal ? H - 80 : 80) : H / 2 + 134 * (i - (arr.length - 1) / 2)
      items.push({
        id: items.length,
        name: isGoal ? 'Receiver' : 'Source',
        x,
        y,
        type,
        fixed: true,
      })
    })
  }
  line(supply, false)
  line(goals, true)
  return { items, links: {}, next: items.length, vertical, W, H }
}
function snapshot() {
  return JSON.stringify(state)
}
function loadBoard(i) {
  i = (i + levels.length) % levels.length
  if (!isDaily && !training && isLocked(i)) {
    // Opened from a link with nothing behind it: fall back to the last open board.
    if (n == null) loadBoard(vaultRule.from - 1)
    return vaultDoor()
  }
  n = isDaily ? -1 : i
  enterBoard()
  spec = isDaily ? dailyPuzzle(today) : drill || challenge(n)
  closeBox()
  state = fresh()
  selected = gesture = null
  undoStates = []
  redoStates = []
  try {
    let stored =
      !training &&
      (isDaily ? readDaily().draft : JSON.parse(saves['braidboard.build.' + n]))
    if (stored && checkBuildSave(n, stored, spec)) {
      derive(spec, stored)
      state = stored
    }
  } catch {}
  portrait = state.vertical
  if (!training) {
    $('#build').href = 'index.html#' + (isDaily ? 'home' : n)
    $('#build').hidden = !isDaily && !learnBoards.includes(n)
    $('#nudge').hidden = isDaily
  }
  $('#count').textContent = isDaily
    ? spec.level.toUpperCase() + ' · PAR ' + spec.par
    : 'BUILD  ' + num(n) + ' / ' + levels.length + (training ? '' : ' · PAR ' + pars[n])
  if (!training && !isDaily) $('#count').insertAdjacentHTML('beforeend', gemMark(n))
  $('h1').textContent = spec.title
  $('#tray').innerHTML = (drill ? spec.tools : [...(spec.laws || []), ...toolsList])
    .map(
      (name) =>
        `<button data-tool="${name}" class="${laws[name] ? 'violet' : ''}">${partIcon(name)}<span>${name}</span></button>`,
    )
    .join('')
  ratio = 0
  render()
}
function save() {
  if (training) return
  if (isDaily) return writeDaily({ draft: state })
  try {
    saves['braidboard.build.' + n] = snapshot()
    if (won) saves['braidboard.live.' + n] = '1'
  } catch {}
}
function update(before) {
  if (JSON.stringify(JSON.parse(before).links) !== JSON.stringify(state.links) && !won)
    effect('click')
  if (before !== snapshot()) {
    undoStates.push(before)
    if (undoStates.length > 120) undoStates.shift()
    redoStates = []
  }
  selected = null
  render()
  save()
}
function restore(from, toStack) {
  if (!from.length) return
  toStack.push(snapshot())
  state = JSON.parse(from.pop())
  selected = null
  render()
  save()
}
function back() {
  restore(undoStates, redoStates)
}
function forward() {
  restore(redoStates, undoStates)
}
function clearBoard() {
  let old = snapshot()
  state = fresh()
  portrait = state.vertical
  ratio = 0
  update(old)
}
function helpBuild() {
  show(`<small>BUILD / WORKBENCH</small><h2>Start with the goal</h2>
 <p>Tap the Receiver and open its signal. Build a cable that matches it. Tap or drag parts from the tray. Scroll the tray for more. Move a case by dragging it, or tap it to inspect or remove it. The tray is reusable. Inputs are numbered in wiring order.</p>
 <p>Connect a filled output to a + socket. Tap both ends or drag. Tap a connected input to unplug it. You can draw again from any output. Tidy sorts your existing parts by connection order. Parts and wires can go anywhere, even on top of each other. Drag a wire to bend it.</p>
 <p>Read inputs from ${portrait ? 'left to right' : 'top to bottom'}. Driver takes a cartridge first, then its feed. It also runs Nullifiers. Switchboard takes Flux, left route, right route. Coupler takes opposite routes.</p>
 <p>Forge adds a matching Test. Pick the borrowed signal and feed your result into the Forge. Flux loaders ask for the unused option. Reactor asks for its output. Choose a compound shape to fill in its two parts.</p>
 ${(spec.laws || []).map((k) => `<p><b>${k}</b> is violet. ${captions[k]} Choose the signal types when you add it.</p>`).join('')}
 <p>Point at a part in the tray, or touch and hold it, to see what it takes and makes.</p>
 <p>In the signal editor, tap any row or outlined part to change it. Swap reverses the selected pair. A question mark is an unfinished choice. IN is supplied by a wire. Tap a placed device and choose Edit to revise its settings. In Scope, follow a connected input back to the part that supplied it.</p>
 <p>Some boards have a guided Learn version too. The two layouts save separately when local storage is available.</p><button class="go" onclick="closeBox()">Back to the board</button>`)
}
// Help in two steps: a thought to start from, then the parts of one build at par.
function nudge() {
  const open = !!kitDays()[n]
  show(
    `<small>BOARD ${num(n)} · HINT</small><h2>${spec.title}</h2><p>${spec.tip}</p>${gemNote()}` +
      (open
        ? kitList()
        : `<h3>Still stuck?</h3><p>See which parts one build at par uses. You still do the wiring.${boardStars(n) === 3 ? '' : ' Your stars stop at two until you solve this board again on another day.'}</p><button onclick="openKit()">Show me the parts</button>`) +
      `<button class="go" onclick="closeBox()">Back to the board</button><button onclick="helpBuild()">How Build works</button>`,
  )
}
function kitList() {
  const items = kits[n].split(', ').map((s) => /^(?:(\d+) )?(.+)$/.exec(s))
  return (
    '<h3>Parts for this build</h3><div class="kit">' +
    items
      .map(
        ([, k = 1, name]) =>
          `<span class="${laws[name] ? 'violet' : ''}">${partIcon(name)}${name}<b>× ${k}</b></span>`,
      )
      .join('') +
    '</div><p>Each Forge brings its own Test.</p>'
  )
}
function openKit() {
  if (boardStars(n) < 3)
    saves['braidboard.kits'] = JSON.stringify({ ...kitDays(), [n]: today })
  nudge()
  if (!kitDays()[n]) $('article h3').previousElementSibling.insertAdjacentHTML('afterend', kitList())
}
// A small card with a tray part's inputs and outputs: on hover, on keyboard focus,
// or when a finger rests on the part.
let peekTimer
function peek(tile) {
  clearTimeout(peekTimer)
  $('#peek')?.remove()
  if (!tile?.isConnected) return
  const name = tile.dataset.tool,
    shape = partShape(name),
    [whole] = shape[1],
    // Violet cartridges do their work inside a Driver, so show what goes in and out there.
    run = laws[name] && whole[0] === '>',
    [ins, outs] = run ? parts(whole).map((t) => [t]) : shape,
    picture = (t) => `<svg viewBox="-68 -41 136 82">${sig(t, 0, 0, 43)}</svg>`,
    side = (list, word) => `<div><small>${word}</small>${list.map(picture).join('')}</div>`
  const el = document.createElement('div')
  el.id = 'peek'
  el.setAttribute('role', 'tooltip')
  el.innerHTML = `<b>${name}</b><div class="flow">${ins.length ? side(ins, 'TAKES') + '<span>→</span>' : ''}${side(outs, 'MAKES')}</div>${run ? '<p>A cartridge. Run it in a Driver.</p>' : ''}<p>${captions[name]}</p>`
  document.body.append(el)
  const r = tile.getBoundingClientRect()
  el.style.left =
    Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.x + r.width / 2 - el.offsetWidth / 2)) + 'px'
  el.style.top = Math.max(8, r.y - el.offsetHeight - 10) + 'px'
}
// A tap finds an open spot near the middle. A drag puts the part exactly where it lands.
function freePlace({ x, y, exact }) {
  x = Math.round(x)
  y = Math.round(y)
  if (exact) return { x, y }
  const left = viewLeft(),
    top = viewTop(),
    right = left + stage.clientWidth / ratio,
    bottom = top + stage.clientHeight / ratio
  // Leave room for a wire between neighbours.
  const [stepX, stepY] = portrait ? [204, 180] : [240, 154]
  let best = null
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const px = x + i * stepX,
        py = y + j * stepY
      if (state.items.some((m) => Math.abs(m.x - px) < stepX - 12 && Math.abs(m.y - py) < stepY - 20)) continue
      const hidden = px - 90 < left || px + 90 > right || py - 58 < top || py + 58 > bottom
      const score = i * i + j * j + (hidden ? 60 : 0)
      if (!best || score < best.score) best = { x: px, y: py, score }
    }
  return best ? { x: best.x, y: best.y } : { x, y }
}
const topLayer = () => Math.max(0, ...state.items.map((m) => m.z || 0)) + 1
function add(name, params, point) {
  let before = snapshot()
  function create(name, x, y, extra) {
    let m = { name, id: state.next++, ...freePlace({ x, y, exact: point.exact }), z: topLayer(), ...extra }
    state.items.push(m)
    return m
  }
  let { x, y } = point
  if (name === 'Forge') {
    let i = 0,
      tag
    do {
      tag = String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '')
      i++
    } while (state.items.some((m) => m.tag === tag))
    let t = create('Test', x - (portrait ? 0 : 119), y - (portrait ? 78 : 0), {
      type: params[0],
      tag,
    })
    create('Forge', x + (portrait ? 0 : 119), y + (portrait ? 78 : 0), { tag, bind: t.id })
  } else create(name, x, y, laws[name] ? { params } : { type: params[0] })
  closeBox()
  update(before)
  const m = state.items.at(-1)
  if (!autoFit) revealPart(m)
}
function revealPart(m) {
  const x = (m.x - view.x) * ratio - stage.scrollLeft,
    y = (m.y - view.y) * ratio - stage.scrollTop
  if (x < 60 || y < 40 || x > stage.clientWidth - 60 || y > stage.clientHeight - 40)
    stage.scrollBy(x - stage.clientWidth / 2, y - stage.clientHeight / 2)
}
function prune() {
  for (;;) {
    let errors = derive(spec, state).errors
    if (!Object.keys(errors).length) break
    for (let d in errors) delete state.links[d]
  }
}
function discard(id) {
  let old = snapshot(),
    m = nodes[id]
  let ids = new Set(
    state.items.filter((a) => a.id === id || (a.tag && a.tag === m.tag)).map((a) => a.id),
  )
  state.items = state.items.filter((a) => !ids.has(a.id))
  for (let d in state.links)
    if (ids.has(parseInt(d)) || ids.has(parseInt(state.links[d]))) delete state.links[d]
  prune()
  closeBox()
  update(old)
}
function trial(o, d) {
  let links = { ...state.links, [d]: o }
  try {
    let r = derive(spec, { ...state, links })
    return r.errors[d] || Object.values(r.errors)[0] || ''
  } catch (err) {
    return err.message
  }
}
function link(o, d) {
  let error = trial(o, d)
  if (error) {
    effect('error')
    msg.textContent = error
    return
  }
  let old = snapshot()
  state.links[d] = o
  update(old)
}
function tap(key) {
  let p = ports[key]
  if (p.side === 1) {
    if (!p.active) {
      msg.textContent = captions[nodes[parseInt(p.id)].name] || 'Fill the inputs first.'
      return
    }
    selected = selected === key ? null : key
    render()
  } else if (selected) link(selected.slice(1), p.id)
  else if (p.active) {
    let old = snapshot()
    delete state.links[p.id]
    prune()
    update(old)
  } else msg.textContent = 'Tap a filled output first.'
}
function render() {
  let r = derive(spec, state)
  portrait = state.vertical
  currentLab = r.board
  for (const d in state.bends) if (!(d in state.links)) delete state.bends[d]
  labState = { ...r, deps: {} }
  won = r.complete
  nodes = []
  const list = state.items.map((m) => {
    const id = m.id,
      [ni, no] = machines[m.name] || [0, 1],
      values = r.values[id].map((a) => a?.t)
    const ins = values.slice(0, ni),
      outputs = Array.from({ length: no }, (_, j) => r.out[pin(m, j)]?.t)
    if (m.name === 'Receiver') ins[0] = m.type
    if (m.name === 'Reactor') {
      ins[0] = V
      outputs[0] = m.type
    }
    if (m.name === 'Driver' && ins[0]) ins[1] = parts(ins[0])[0]
    nodes[id] = { ...m, ins, outputs }
    labState.deps[id] = r.out[id]?.free
    const pending = !r.out[id] && pendingShape(m, values)
    const known = values.some(Boolean) || m.type || m.tag || m.name === 'Reactor'
    return {
      id,
      name: m.name === 'Driver' && outputs[0] === V ? 'Nullifier' : m.name,
      tag: m.tag,
      x: m.x,
      y: m.y,
      z: m.z,
      ins: Array.from({ length: ni }, (_, k) => ({
        t: ins[k],
        live: state.links[pin(m, k)] != null,
      })),
      outs: outputs.map((t, k) => ({
        t: t || (known && pending) || null,
        live: !!r.out[pin(m, k)],
      })),
      live: m.name === 'Receiver' ? !!values[0] : !!r.out[id],
      open:
        m.name === 'Test'
          ? ''
          : [...(r.out[id]?.free || [])]
              .map((k) => state.items.find((a) => a.id === k).tag)
              .join(''),
    }
  })
  drawBench(list, state.links, state.bends || {})
  ringMatches((o, d) => !trial(o, d))
  $('#back').disabled = !undoStates.length
  $('#forward').disabled = !redoStates.length
  if (won)
    msg.innerHTML = '<b>Circuit live!</b>'
  else
    msg.textContent = selected
      ? 'Tap a ringed input to connect. Tap the output again to cancel.'
      : 'Add parts from the tray. Drag anything to move it. Tap a part to look inside.'
  fitPanel()
  if (training) trainingUpdate()
  else boardStatus()
}
const mover = {
  snapshot,
  links: () => state.links,
  part(id) {
    const m = state.items.find((a) => a.id === id)
    return [m.x, m.y]
  },
  setPart(id, [x, y]) {
    const m = state.items.find((a) => a.id === id),
      top = topLayer() - 1
    if (!m.z || m.z < top) m.z = top + 1
    m.x = x
    m.y = y
  },
  bend: (d) => state.bends?.[d]?.slice(),
  setBend: (d, spot) => ((state.bends ??= {})[d] = spot),
  paint: render,
  keep: update,
  revert(before) {
    state = JSON.parse(before)
    selected = null
    render()
  },
  tap: (id) => inspectCase(id),
}
function dropWire() {
  if (!gesture) return
  gesture = selected = null
  render()
}
function inspectCase(i, following = false) {
  if (!following) trace = [i]
  scope(i)
  let m = nodes[i]
  previewInputs(m)
  if (m.tag || asks[m.name] || laws[m.name]) {
    $('article h2').insertAdjacentHTML(
      'afterend',
      `<button class="go" onclick="editDevice(${i})">Edit ${m.tag ? 'Test feed' : 'signal'} →</button>`,
    )
  }
  if (m.type && !m.fixed && m.name !== 'Test')
    $('article').insertAdjacentHTML('beforeend', '<p>Configured with ' + words(m.type) + '</p>')
  traceInputs(m)
  if (!m.fixed)
    $('article').insertAdjacentHTML(
      'beforeend',
      `<button style="color:#ff95a5" onclick="discard(${i})">Remove ${m.tag ? 'Test and Forge' : m.name}</button>`,
    )
}
function begin(e) {
  if (gesture || moving || e.button !== 0 || !e.isPrimary) return
  let target = e.target.closest('[data-key],[data-tool]')
  if (!target) return
  const { key, tool } = target.dataset
  // Rendering replaces SVG children. Keep touch events on the stable panel.
  if (key && e.isTrusted) panel.setPointerCapture(e.pointerId)

  e.stopPropagation()
  e.preventDefault()
  gesture = {
    key,
    tool,
    id: e.pointerId,
    start: loc(e),
    x: e.clientX,
    y: e.clientY,
    before: snapshot(),
  }
  if (key && ports[key].side === 1 && ports[key].active) {
    gesture.last = selected
    gesture.from = selected = key
    ringMatches((o, d) => !trial(o, d))
  } else if (key && !selected && state.links[ports[key].id] != null) gesture.end = ports[key].id
}
panel.addEventListener('pointerdown', begin)
const trayTile = (e) => e.target.closest?.('[data-tool]')
const soon = (tile, ms) => {
  clearTimeout(peekTimer)
  peekTimer = setTimeout(() => peek(tile), ms)
}
$('#tray').addEventListener('pointerover', (e) => {
  if (e.pointerType === 'mouse' && !gesture) trayTile(e) ? soon(trayTile(e), 180) : peek()
})
$('#tray').addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && peek())
// Tabbing to a part can scroll the tray. Its card follows.
$('#tray').addEventListener('scroll', () => peek($('#tray [data-tool]:focus-visible')))
$('#tray').addEventListener('contextmenu', (e) => e.preventDefault())
$('#tray').addEventListener('focusin', (e) => trayTile(e)?.matches(':focus-visible') && peek(trayTile(e)))
$('#tray').addEventListener('focusout', () => peek())
$('#tray').addEventListener('pointerdown', (e) => {
  peek()
  if (e.pointerType !== 'mouse' && trayTile(e)) soon(trayTile(e), 380)
})
$('#tray').addEventListener('pointerdown', begin)
$('#tray').addEventListener('click', (e) => {
  let b = e.target.closest('button')
  if (b && (!e.detail || Date.now() - lastTool > 500)) choose(b.dataset.tool, midpoint())
})
let lastTool = 0
window.addEventListener('pointermove', (e) => {
  let g = gesture
  if (!g || g.id !== e.pointerId) return
  if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 5) g.moved = true
  if (!g.moved) return
  if (g.tool) peek()
  let q = loc(e)
  // Dragging a connected input picks up that end of the wire.
  if (g.end && !g.from) {
    g.from = selected = 'o' + state.links[g.end]
    panel.querySelector(`[data-wire="${g.end}"]`).style.opacity = 0.25
    ringMatches((o, d) => !trial(o, d))
  }
  if (g.from && g.from === selected) {
    let a = ports[g.from]
    $('#loose').innerHTML = cable(a, q, a.t)
  } else if (g.tool)
    $('#loose').innerHTML =
      rect(q.x - 88, q.y - 32, 176, 64, 18, '#193939', '#6ee4c4') +
      labText(q.x, q.y + 4, g.tool.toUpperCase())
})
window.addEventListener('pointerup', (e) => {
  let g = gesture
  if (!g || g.id !== e.pointerId) return
  gesture = null
  let q = loc(e)
  if (g.tool) {
    lastTool = Date.now()
    // A finger that rested on the part was reading its card, not placing it.
    const read = !g.moved && e.pointerType !== 'mouse' && !!$('#peek')
    peek()
    if (read) return
    render()
    const r = stage.getBoundingClientRect(),
      inside =
        e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom
    choose(g.tool, g.moved && inside ? { x: q.x, y: q.y, exact: true } : midpoint())
    return
  }
  if (!g.moved) {
    if ('last' in g) selected = g.last
    tap(g.key)
    return
  }
  if (g.from && g.from === selected) {
    let dest = Object.values(ports)
      .filter((p) => p.side < 0)
      .sort((a, b) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]
    if (dest && Math.hypot(q.x - dest.x, q.y - dest.y) >= 32) dest = null
    if (g.end) {
      selected = null
      if (dest?.id === g.end) return render()
      const old = snapshot(),
        from = g.from.slice(1)
      delete state.links[g.end]
      prune()
      const error = dest && trial(from, dest.id)
      if (error) {
        state = JSON.parse(old)
        render()
        effect('error')
        msg.textContent = error
        return
      }
      if (dest) state.links[dest.id] = from
      return update(old)
    }
    render()
    if (dest) link(g.from.slice(1), dest.id)
  }
})
window.onpointercancel = () => {
  peek()
  if (gesture) {
    state = JSON.parse(gesture.before)
    gesture = null
    selected = null
    render()
  }
}
window.onkeydown = (e) => {
  if (watching) return
  if (!lobby.hidden) return
  if ($('dialog').open) return
  if (e.key === 'Escape') {
    selected = null
    render()
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    e.shiftKey ? forward() : back()
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.key) {
    e.preventDefault()
    tap(e.target.dataset.key)
  }
}
new ResizeObserver(() => {
  if (!gesture && !moving && state) fitPanel()
}).observe(stage)
if (drill) setupDrill()
if (isDaily) document.querySelectorAll('section>button').forEach((b) => (b.hidden = true))
if (location.hash === '#home' && !training) home()
else
  loadBoard(
    training
      ? chapter.board - 1
      : location.hash && boardID(Number(location.hash.slice(1)))
        ? Number(location.hash.slice(1))
        : 0,
  )
if (training && !drill) buildIntro()

// Rank only the player's graph. No access to the lesson's layout or solution.
function tidy() {
  const before = snapshot(),
    memo = new Map()
  function rank(m) {
    if (memo.has(m.id)) return memo.get(m.id)
    let r = m.fixed || m.name === 'Test' || laws[m.name] ? 0 : 1
    for (let k = 0; k < (machines[m.name]?.[0] || 0); k++) {
      let o = state.links[pin(m, k)]
      if (o != null) r = Math.max(r, 1 + rank(nodes[parseInt(o)]))
    }
    memo.set(m.id, r)
    return r
  }
  let heightRank =
    Math.max(1, ...state.items.filter((m) => m.name !== 'Receiver').map(rank)) + 1
  let groups = Array.from({ length: heightRank + 1 }, () => [])
  state.items.forEach((m) => groups[m.name === 'Receiver' ? heightRank : rank(m)].push(m))
  // Within each rank, order supplies by the sockets they feed.
  for (let k = groups.length - 2; k >= 0; k--) {
    const cost = (m) => {
      const clients = Object.entries(state.links).filter(([, id]) => parseInt(id) === m.id)
      return clients.length
        ? clients.reduce((sum, [key]) => {
            const target = nodes[parseInt(key)]
            const row = groups[target.name === 'Receiver' ? heightRank : rank(target)]
            return (
              sum +
              (row.findIndex((a) => a.id === target.id) + Number(key.split('.')[1] || 0) / 4) /
                row.length
            )
          }, 0) / clients.length
        : 2
    }
    groups[k].sort((a, b) => cost(a) - cost(b))
  }
  let lanes = Math.max(...groups.map((a) => a.length))
  portrait = state.vertical = stage.clientWidth < 680
  delete state.bends
  state.items.forEach((m) => delete m.z)
  state.W = portrait ? Math.max(440, lanes * 208) : Math.max(800, (heightRank + 1) * 258)
  state.H = portrait ? Math.max(560, (heightRank + 1) * 186) : Math.max(330, lanes * 164)
  groups.forEach((row, k) =>
    row.forEach((m, i) => {
      m.x = portrait
        ? state.W / 2 + (i - (row.length - 1) / 2) * 208
        : ((k + 0.5) * state.W) / groups.length
      m.y = portrait
        ? ((k + 0.5) * state.H) / groups.length
        : state.H / 2 + (i - (row.length - 1) / 2) * 164
    }),
  )
  ratio = 0
  update(before)
}
