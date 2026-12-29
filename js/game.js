let n = 0,
  nodes,
  edges,
  historyStack,
  solution,
  seed,
  ports,
  selected,
  drag,
  portrait,
  won,
  done = []
try {
  done = Array.isArray(readSave('braidboard.boards')) ? readSave('braidboard.boards') : []
} catch {}
let future = [],
  arrangement
// Undo covers the wires and the arrangement together.
function snap() {
  return JSON.stringify({ edges, arrangement })
}
// The arrows walk through the Learn boards and wrap around at the ends.
const stepBoard = (k) =>
  start(learnBoards.at((learnBoards.indexOf(n) + k) % learnBoards.length))
function start(i) {
  future = []
  if ($('dialog').open) $('dialog').close()
  coached = false
  focusKey = ''
  // Boards without a Learn version lead to the closest one that has it.
  n = learnBoards.findLast((b) => b <= i) ?? learnBoards[0]
  enterBoard()
  const { title, layout, answer, given } = levels[n]
  currentLab = levels[n].list ? levels[n] : null
  if (currentLab) {
    nodes = currentLab.list
    solution = currentLab.links
    seed = {}
  } else {
    nodes = foundationNodes(layout)
    solution = answer.split(' ').map((x) => x.split('>'))
    seed = Object.fromEntries(solution.slice(0, given).map(([a, b]) => [b, a]))
  }
  edges = { ...seed }
  let resumed = false
  try {
    const saved = !training && JSON.parse(saves.getItem('braidboard.learn.' + n))
    if (saved && checkLearn(n, saved)) {
      let check = {}
      for (let [d, o] of Object.entries(saved).sort(
        (a, b) => nodes[parseInt(a[0])].l - nodes[parseInt(b[0])].l,
      )) {
        if (!/^\d+(\.[12])?$/.test(d) || typeof o !== 'string' || !/^\d+(\.1)?$/.test(o))
          throw Error()
        edges = check
        check = candidate(o, d)
        if (!check) throw Error()
      }
      edges = check
      resumed = true
    }
  } catch {
    edges = { ...seed }
  }
  arrangement = freshLayout()
  if (!training) {
    const saved = readSave('braidboard.layout.' + n)
    if (checkLayout(n, saved)) arrangement = saved
  }
  historyStack = []
  drag = selected = null
  $('#count').style.color = levels[n].laws.length ? '#cdabff' : ''
  $('#count').textContent = 'LEARN · BOARD ' + num(n)
  $('h1').textContent = title
  if (!training) $('#build').href = 'build.html#' + n
  ratio = 0
  draw()
  openView()
  if (training) {
    lesson()
    return
  }
  if (!resumed && lessons[n + 1] && !done.includes(n)) lesson()
}
const input = (id, k) => (k ? id + '.1' : String(id))
// Connections run forward between columns. This gives evaluation a topological order.
function evaluate(e) {
  if (currentLab) return inspect(currentLab, e)
  return evaluateFoundation(nodes, e)
}
function candidate(o, d) {
  if (nodes[parseInt(o)].l >= nodes[parseInt(d)].l) return null
  let e = { ...edges, [d]: o }
  for (;;) {
    let { bad } = evaluate(e)
    if (bad.includes(d)) return null
    if (!bad.length) return e
    bad.forEach((k) => delete e[k])
  }
}
function commit(e) {
  if (JSON.stringify(edges) !== JSON.stringify(e)) {
    effect('click')
    future = []
    historyStack.push(snap())
    edges = e
    trimBends()
  }
  selected = drag = null
  draw()
}
// A wire that is gone takes its bend with it.
function trimBends() {
  for (const { bend } of Object.values(arrangement))
    for (const d in bend) if (!(d in edges)) delete bend[d]
}
function reset() {
  const before = snap()
  edges = { ...seed }
  arrangement = freshLayout()
  if (snap() !== before) {
    effect('click')
    future = []
    historyStack.push(before)
  }
  ratio = 0
  selected = drag = null
  draw()
}
function travel(from, to) {
  if (from.length) {
    to.push(snap())
    ;({ edges, arrangement } = JSON.parse(from.pop()))
  }
  selected = drag = null
  draw()
}
function undo() {
  travel(historyStack, future)
}
function redo() {
  travel(future, historyStack)
}
function remove(d) {
  let e = { ...edges }
  delete e[d]
  for (;;) {
    let { bad } = evaluate(e)
    if (!bad.length) break
    bad.forEach((k) => delete e[k])
  }
  commit(e)
}
// Early boards store braids as (YG). Everything on screen uses the shared notation.
function signalOf(t) {
  if (!t || (typeof t === 'string' && t.length === 1)) return t || null
  return and(...parse(t).map((x) => signalOf(encode(x))))
}
function benchParts(out) {
  const { at } = arrangement[portrait ? 'tall' : 'wide'],
    rows = Math.max(...nodes.map((m) => m.total)),
    depth = nodes[0].depth
  const W = portrait ? Math.max(400, rows * 202 + 26) : Math.max(800, depth * 246),
    H = portrait ? depth * 200 : Math.max(346, rows * 174)
  return nodes.map((m, i) => {
    const { l, j, total } = m,
      [dx, dy, z] = at[i] || [0, 0, 0]
    const x = portrait ? W / 2 + (j - (total - 1) / 2) * 202 : (W * (l + 0.5)) / depth,
      y = portrait ? (H * (l + 0.5)) / depth : H / 2 + (j - (total - 1) / 2) * 174
    const supply = (k) => out[edges[input(i, k)]]
    let ins, outs
    if (currentLab) [ins, outs] = [m.ins, m.outputs]
    else {
      const a = signalOf(supply(0)),
        b = signalOf(supply(1))
      ins = { s: [], r: [m.code[0]], '+': [a, b], '-': [a], t: [signalOf(m.type)] }[m.kind]
      outs = {
        s: [signalOf(m.type)],
        r: [m.code[1]],
        '+': [a || b ? and(a || '?', b || '?') : null],
        '-': a ? parts(a) : [null, null],
        t: [],
      }[m.kind]
    }
    return {
      id: i,
      name: machineName(m),
      tag: m.tag,
      x: x + dx,
      y: y + dy,
      z,
      ins: ins.map((t, k) => ({ t, live: edges[input(i, k)] != null })),
      outs: outs.map((t, k) => ({ t, live: !!out[input(i, k)] })),
      live: outs.length ? !!out[i] : edges[i] != null,
      open:
        currentLab && !m.test ? [...(labState.deps[i] || [])].map((k) => nodes[k].tag).join('') : '',
    }
  })
}
function draw() {
  if (!training && !drag)
    try {
      if (JSON.stringify(edges) === JSON.stringify(seed)) saves.removeItem('braidboard.learn.' + n)
      else saves.setItem('braidboard.learn.' + n, JSON.stringify(edges))
      if (JSON.stringify(arrangement) === JSON.stringify(freshLayout()))
        saves.removeItem('braidboard.layout.' + n)
      else saves.setItem('braidboard.layout.' + n, JSON.stringify(arrangement))
    } catch {}
  $('#redo').disabled = !future.length
  renderBoard()
  fitPanel()
  coachStep()
  if (training) trainingUpdate()
  else boardStatus()
}
function renderBoard() {
  const tall = stage.clientWidth < 680,
    turned = portrait !== undefined && portrait !== tall
  portrait = tall
  const result = evaluate(edges)
  if (currentLab) labState = result
  won = result.complete
  drawBench(benchParts(result.out), edges, arrangement[portrait ? 'tall' : 'wide'].bend)
  if (turned) ratio = 0
  ringMatches((o, d) => candidate(o, d))
  $('#undo').disabled = !historyStack.length
  if (won) {
    if (!training && !done.includes(n)) {
      done.push(n)
      try {
        saves['braidboard.boards'] = JSON.stringify(done)
      } catch {}
    }
    msg.innerHTML = '<b>Circuit live!</b>'
  } else
    msg.textContent = selected
      ? 'Tap a ringed input to connect. Tap the output again to cancel.'
      : levels[n].tip
}
function activate(key) {
  let p = ports[key]
  if (!p) return
  if (p.side > 0) {
    if (!p.active) {
      msg.textContent = 'Power this device first.'
      return
    }
    selected = selected === key ? null : key
    draw()
  } else if (selected) {
    let e = candidate(selected.slice(1), p.id)
    if (e) commit(e)
    else
      msg.textContent =
        currentLab && nodes[parseInt(p.id)].target && labState.deps[selected.slice(1)]?.size
          ? 'Open Test Feed. Seal its letter in a matching Forge.'
          : 'No match. Try a highlighted socket farther along the board.'
  } else if (p.active) remove(p.id)
  else msg.textContent = 'Start at a filled output port.'
}
function target(e) {
  return e.target.closest('[data-key]')?.dataset.key
}
// How parts and wires move in Learn. Each orientation keeps its own arrangement.
const freshLayout = () => ({ wide: { at: {}, bend: {} }, tall: { at: {}, bend: {} } })
const place = () => arrangement[portrait ? 'tall' : 'wide']
const mover = {
  snapshot: snap,
  links: () => edges,
  part: (i) => (place().at[i] || [0, 0]).slice(0, 2),
  setPart(i, spot) {
    const top = Math.max(0, ...Object.values(place().at).map((a) => a[2]))
    const own = place().at[i]?.[2] || 0
    place().at[i] = [...spot, own && own === top ? own : top + 1]
  },
  bend: (d) => place().bend[d]?.slice(),
  setBend: (d, spot) => (place().bend[d] = spot),
  paint: renderBoard,
  keep(before) {
    future = []
    historyStack.push(before)
    draw()
  },
  revert(before) {
    ;({ edges, arrangement } = JSON.parse(before))
    draw()
  },
  tap(i) {
    if (!selected) scope(i)
  },
}
function dropWire() {
  if (!drag) return
  selected = drag = null
  draw()
}
function tidy() {
  if (JSON.stringify(arrangement) !== JSON.stringify(freshLayout())) {
    future = []
    historyStack.push(snap())
    arrangement = freshLayout()
  }
  ratio = 0
  draw()
}
panel.onpointerdown = (e) => {
  if (drag || moving || e.button !== 0 || !e.isPrimary) return
  let key = target(e),
    p = ports[key]
  if (!p) {
    return
  }
  e.preventDefault()
  if ((p.side < 0 && selected) || !p.active) {
    activate(key)
    return
  }
  if (e.isTrusted) panel.setPointerCapture(e.pointerId)
  let old = selected
  selected = p.side > 0 ? key : 'o' + edges[p.id]
  drag = { key, old, origin: loc(e), pointer: e.pointerId }
  ringMatches((o, d) => candidate(o, d))
}
panel.onpointermove = (e) => {
  if (!drag || drag.pointer !== e.pointerId) return
  let q = loc(e)
  if (Math.hypot(q.x - drag.origin.x, q.y - drag.origin.y) > 6) drag.moved = true
  if (!drag.moved) return
  let nearest = 36
  drag.dest = null
  for (let p of Object.values(ports))
    if (p.side < 0) {
      let dist = Math.hypot(q.x - p.x, q.y - p.y)
      if (dist < nearest) {
        nearest = dist
        drag.dest = p
      }
    }
  let a = ports[selected]
  $('#loose').innerHTML = cable(a, drag.dest || q, a.t)
}
panel.onpointerup = (e) => {
  if (!drag || drag.pointer !== e.pointerId) return
  focusKey = ''
  let { key, old, moved, dest } = drag
  drag = null
  if (!moved) {
    selected = old
    activate(key)
    return
  }
  if (dest) {
    let result = candidate(selected.slice(1), dest.id)
    if (result) {
      if (key[0] === 'd' && key.slice(1) !== dest.id) {
        let before = snap()
        edges = result
        let len = historyStack.length
        remove(key.slice(1))
        historyStack.length = len
        historyStack.push(before)
        draw()
      } else commit(result)
    } else {
      selected = null
      draw()
      effect('error')
      msg.textContent = 'That socket won’t take this signal.'
    }
  } else if (key[0] === 'd') remove(key.slice(1))
  else {
    selected = null
    draw()
  }
}
panel.onpointercancel = () => {
  selected = drag = null
  draw()
}
panel.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    let key = target(e)
    activate(key)
    panel.querySelector('[data-key="' + key + '"]')?.focus()
  }
}
window.onkeydown = (e) => {
  if (!lobby.hidden) return
  if ($('dialog').open) return
  if (e.key === 'Escape') {
    selected = drag = null
    draw()
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    e.shiftKey ? redo() : undo()
  }
}
function hint() {
  if (!training && !won) recordHint()
  selected = drag = null
  draw()
  if (won) return
  const next = solution.find(([o, d]) => edges[d] !== o)
  if (!next) return
  const [o, d] = next
  for (let key of ['o' + o, 'd' + d])
    panel.querySelector('[data-key="' + key + '"]').classList.add('match')
  const unit = (m) => machineName(m) + (m.tag ? ' ' + m.tag : ''),
    a = nodes[parseInt(o)],
    b = nodes[parseInt(d)]
  msg.textContent =
    'Connect the two ringed sockets. ' +
    unit(a) +
    ' goes to ' +
    unit(b) +
    (ports['d' + d.split('.')[0] + '.1'] ? ', input ' + (1 + Number(d.split('.')[1] || 0)) : '') +
    '.'
  centerPort('o' + o)
}
function show(html) {
  $('article').innerHTML = html
  let d = $('dialog')
  if (!d.open) d.showModal()
  d.scrollTop = 0
}
new ResizeObserver(() => {
  if (drag || moving || !nodes || !lobby.hidden) return
  if (portrait !== stage.clientWidth < 680) draw()
  else fitPanel()
}).observe(stage)
if (training) start(chapter.board - 1)
else if (location.hash && location.hash !== '#home')
  start(boardID(Number(location.hash.slice(1))) ? Number(location.hash.slice(1)) : 0)
else home()
