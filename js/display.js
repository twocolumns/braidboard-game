const palette = { '&': '#c3d3e9', '|': '#f4b967', '>': '#6cd2ff', '=': '#71e6b9', V: '#fb91b0' }
const tech = { '&': 'Braid', '|': 'Flux', '>': 'Relay', '=': 'Coupler' }
const captions = {
  Source: 'A permanent supply. Reuse it freely.',
  Test: 'Temporary feed. Seal its dependency in the Forge carrying the same letter.',
  Forge:
    'Feed the result of a test into this device. Its cartridge seals only the matching test letter. Other test letters stay open.',
  Driver: 'Plug in the Relay first and its matching signal second.',
  Nullifier: 'A Relay that converts a matching signal into Void.',
  Braider: 'Combine the two specified signals in order.',
  Unbraider: 'Separate the braid into left and right.',
  'Flux L': 'Place the supplied signal in the left channel.',
  'Flux R': 'Place the supplied signal in the right channel.',
  Switchboard:
    'Connect Flux, the left route, then the right route. Both cartridges must deliver the same result.',
  Reactor: 'Feed Void to produce the requested signal.',
  Coupler: 'Load the forward and reverse cartridges.',
  Release: 'Release the forward and reverse cartridges from a Coupler.',
  Receiver: 'Deliver the exact signature shown, with no open Test Feeds.',
  Oracle: 'Supplies a choice between a signal and its Nullifier.',
  Rebound: 'Recover a signal from a cartridge that produces it when given an outgoing Relay.',
  Thaw: 'Remove two nested Nullifiers.',
  Breaker: 'Turn a blocked pair of Nullifiers into a choice.',
  Forklift: 'Turn a Relay into a choice of its input Nullifier or its output.',
  Encore: 'Recover a signal from a cartridge that turns its own Nullifier into that signal.',
}
// One icon per part, used on the board, in the tray and in every list.
const iconPaths = {
  Source: 'M13 2L5 14h6l-1 8 8-12h-6z',
  Receiver: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  Relay: 'M3 12h17M14 6l6 6-6 6',
  Braider: 'M8 6h8a6 6 0 0 1 0 12H8a6 6 0 0 1 0-12zM8.5 12h.1M15.5 12h.1',
  Unbraider: 'M9 6H7.5a6 6 0 0 0 0 12H9M15 6h1.5a6 6 0 0 1 0 12H15M7 12h.1M17 12h.1',
  Driver: 'M4 4h16v16H4zM10 8.5l5 3.5-5 3.5z',
  Nullifier: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M6 18L18 6',
  Test: 'M9 3h6M10 3v6l-5 9q-1 3 2 3h10q3 0 2-3l-5-9V3M8 15h8',
  Forge: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3',
  'Flux L': 'M8.5 4H21v16H8.5zM17.5 4l-4.5 16M1.5 12h9.5M8 9l3 3-3 3',
  'Flux R': 'M3 4h12.5v16H3zM11 4L6.5 20M22.5 12H13M16 9l-3 3 3 3',
  Switchboard: 'M3 6h5l8 6h5M3 18h5l8-6',
  Reactor: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3',
  Coupler: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
  Release: 'M3 8h17l-4-4M21 16H4l4 4',
  Oracle: 'M2 12q10-14 20 0q-10 14-20 0zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
  Rebound: 'M3 4l7 15 9-13M12.5 5.5L19 6l1 6.5',
  Thaw: 'M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9 3.5l3 3 3-3M9 20.5l3-3 3 3',
  Breaker: 'M2 17h4M18 17h4M7.5 16L17 6M6 17a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M15 17a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
  Forklift: 'M6 2v19h15M10 8h9v9h-9zM2.5 12H6',
  Encore: 'M19.5 14.5a8 8 0 1 1-.6-6.5M20 3v5.5h-5.5',
}
const plainMark = (d) =>
  `<svg class="partIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="${d}"/></svg>`
const plusMark = plainMark('M5 12h14M12 5v14'),
  minusMark = plainMark('M5 12h14')
const iconPath = (name) => iconPaths[name]
// What each part takes and makes. The colors stand for any signals.
const partShapes = {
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
const partShape = (name) => partShapes[name] || [[], [laws[name].signature('R', 'B')]]
function partIcon(name) {
  return `<svg class="partIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath(name)}"/></svg>`
}

// Symbols between the two halves of a compound signal. Drawn as shapes, because text
// symbols change from one device to the next and can turn into emoji.
function mark(kind, x, y, s, c) {
  if (kind === '&') return circle(x, y, s * 0.24, c)
  const d = {
    '|': `M${-0.3 * s} ${0.55 * s}L${0.3 * s} ${-0.55 * s}`,
    '>': `M${-0.24 * s} ${-0.5 * s}L${0.28 * s} 0L${-0.24 * s} ${0.5 * s}`,
    '=': `M${-0.46 * s} 0H${0.46 * s}M${-0.18 * s} ${-0.3 * s}L${-0.48 * s} 0L${-0.18 * s} ${0.3 * s}M${0.18 * s} ${-0.3 * s}L${0.48 * s} 0L${0.18 * s} ${0.3 * s}`,
  }[kind]
  return path(d, c, s * (kind === '=' ? 0.18 : 0.24), `transform="translate(${x} ${y})"`)
}
function socketMark(t, c) {
  if (!t) return ''
  if (coreMarks[t]) return path(coreMarks[t], c, 2.6)
  if (t[0] === '&') return circle(-3.4, 0, 2.1, c) + circle(3.4, 0, 2.1, c)
  if (t[0] === '|')
    return path('M-2 5L2 -5', c, 2.2) + circle(-5, -1.5, 1.5, c) + circle(5, 1.5, 1.5, c)
  if (t[0] === V) return circle(0, 0, 3.4, 'none', `stroke="${c}" stroke-width="2.4"`)
  return mark(t[0], 0, 0, 10, c)
}
const inkOf = (t) => (t ? colors[t] || palette[t[0]] : '#8fa1ba')

function labText(x, y, value, size = 12, color = '#dde7f4', anchor = 'middle') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="system-ui,-apple-system,Segoe UI,Arial,sans-serif" font-weight="700" font-size="${size}" letter-spacing=".4" fill="${color}">${value}</text>`
}
function sig(t, x, y, r, route = null) {
  const picture = signalDrawing(t, x, y, r, route)
  return route === null ? picture : '<g data-route="' + route + '">' + picture + '</g>'
}
function signalDrawing(t, x, y, r, route) {
  if (t === '?' || t === '_')
    return (
      circle(x, y, r * 0.6, '#192b3e', 'stroke="#96b5ca" stroke-dasharray="4 3"') +
      labText(x, y + r * 0.2, t === '_' ? 'IN' : '?', r * 0.55)
    )

  if (colors[t]) return core(t, x, y, r * 0.68)
  if (t === V)
    return (
      circle(x, y, r * 0.6, '#090a13', `stroke="#fb91b0" stroke-width="${r * 0.11}"`) +
      circle(x, y, r * 0.19, '#fb91b0')
    )
  let [a, b] = parts(t),
    c = palette[t[0]],
    unit = t[0]
  let shape = rect(
    x - 1.48 * r,
    y - 0.83 * r,
    2.96 * r,
    1.66 * r,
    unit === '&' ? r * 0.8 : r * 0.32,
    '#0e1520',
    c,
  )
  if (unit === '|') shape = shape.replace('/>', ` stroke-dasharray="${r * 0.22} ${r * 0.11}"/>`)
  let sub = (s, xx) =>
    sig(
      s,
      xx,
      y,
      r * (s.length === 1 ? 0.74 : 0.36),
      route === null ? null : route + (xx < x ? '0' : '1'),
    )
  return (
    shape +
    sub(a, x - r * 0.84) +
    mark(unit, x, y, r * 0.44, c) +
    sub(b, x + r * 0.84)
  )
}
function words(t) {
  if (t === V) return 'Void'
  if (t === '?') return 'open'
  if (names[t]) return names[t]
  let [a, b] = parts(t)
  if (t[0] === '>' && b === V) return 'Nullifier(' + words(a) + ')'
  return tech[t[0]] + '(' + words(a) + ', ' + words(b) + ')'
}
let currentLab = null,
  labState
