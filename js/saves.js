// One allowlist covers all local game data. Ignore unrelated apps on the origin.
const inBuild = !!document.querySelector('.bench')
const saveKeys = [
  'braidboard.boards',
  'braidboard.tutorial.2',
  'braidboard.resume',
  'braidboard.settings',
  'braidboard.scores',
  'braidboard.daily',
  'braidboard.tour',
  'braidboard.gems',
  'braidboard.kits',
  ...Array.from({ length: levels.length }, (_, i) =>
    ['learn', 'build', 'live', 'layout'].map((s) => 'braidboard.' + s + '.' + i),
  ).flat(),
]
// The game was called Wired before its public release. Carry those saves over.
// tutorial.1 used older lesson numbers. course.js converts it.
const formerNames = new Map(
  [...saveKeys, 'braidboard.tutorial.1'].map((k) => [
    k === 'braidboard.boards' ? 'wiredBoards' : k.replace('braidboard.', 'wired.'),
    k,
  ]),
)
try {
  for (const [old, k] of formerNames) {
    const value = localStorage.getItem(old)
    if (value === null) continue
    if (localStorage.getItem(k) === null) localStorage.setItem(k, value)
    localStorage.removeItem(old)
  }
} catch {}
let memory = new Map(),
  temporary = false
function warnSave() {
  temporary = true
  if (document.querySelector('#storageNotice')) return
  let b = document.createElement('button')
  b.id = 'storageNotice'
  b.textContent = 'Saving unavailable · Back up before leaving'
  b.onclick = () => backup()
  document.body.appendChild(b)
}
const vault = {
  getItem(key) {
    if (memory.has(key)) return memory.get(key)
    try {
      return localStorage.getItem(key)
    } catch {
      warnSave()
      return null
    }
  },
  setItem(key, v) {
    try {
      if (v === null) localStorage.removeItem(key)
      else localStorage.setItem(key, v)
      memory.delete(key)
    } catch {
      memory.set(key, v)
      warnSave()
    }
  },
  removeItem(key) {
    this.setItem(key, null)
  },
}
try {
  localStorage.setItem('braidboard.check', '1')
  localStorage.removeItem('braidboard.check')
} catch {
  warnSave()
}
const saves = new Proxy(vault, {
  get: (t, k) => (k in t ? t[k] : t.getItem(k)),
  set: (t, k, v) => {
    t.setItem(k, v)
    return true
  },
})
function readSave(key, fallback = null) {
  try {
    return JSON.parse(vault.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
function allSaves() {
  let data = {}
  for (let k of saveKeys) {
    const value = readSave(k)
    // A circuit saved on a board that has since changed would spoil the whole backup.
    if (value != null && validateData({ [k]: value })) data[k] = value
  }
  return data
}
function backup() {
  const data = allSaves()
  // A first-run export must be importable even before the first move.
  if (!Object.keys(data).length) data['braidboard.settings'] = { ...options }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ format: 'braidboard-2', data }, null, 2)], {
      type: 'application/json',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'Braidboard-progress.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
const boardID = (i) => Number.isInteger(i) && i >= 0 && i < levels.length
const plain = (x) => x && typeof x === 'object' && !Array.isArray(x)
function checkLearn(i, s) {
  if (!boardID(i) || !plain(s)) return false
  const b = levels[i]
  if (!b.list && !b.layout) return false
  if (b.list) {
    for (const [d, o] of Object.entries(s)) {
      if (
        typeof o !== 'string' ||
        !/^(?:0|[1-9]\d*)(\.[12])?$/.test(d) ||
        !/^(?:0|[1-9]\d*)(\.1)?$/.test(o)
      )
        return false
      let a = b.list[parseInt(o)],
        z = b.list[parseInt(d)]
      if (
        !a ||
        !z ||
        a.l >= z.l ||
        !a.outputs[+o.split('.')[1] || 0] ||
        !z.ins[+d.split('.')[1] || 0]
      )
        return false
    }
    return !inspect(b, s).bad.length
  }
  const parts = foundationNodes(b.layout)
  for (let [d, o] of Object.entries(s)) {
    if (
      typeof o !== 'string' ||
      !/^(?:0|[1-9]\d*)(\.1)?$/.test(d) ||
      !/^(?:0|[1-9]\d*)(\.1)?$/.test(o)
    )
      return false
    let a = parts[parseInt(o)],
      z = parts[parseInt(d)]
    if (
      !a ||
      !z ||
      a.l >= z.l ||
      (o.includes('.') && a.code !== '-') ||
      (d.includes('.') && z.code !== '+')
    )
      return false
  }
  return !evaluateFoundation(parts, s).bad.length
}
// A Learn arrangement: how far each part has moved, its layer, and any bent wires.
function checkLayout(i, s) {
  const near = (v) => Number.isFinite(v) && Math.abs(v) <= 1e5
  const b = levels[i]
  if (!b.list && !b.layout) return false
  const count = (b.list || foundationNodes(b.layout)).length
  return (
    plain(s) &&
    Object.keys(s).sort().join() === 'tall,wide' &&
    Object.values(s).every(
      (o) =>
        plain(o) &&
        Object.keys(o).sort().join() === 'at,bend' &&
        plain(o.at) &&
        Object.entries(o.at).every(
          ([id, v]) =>
            /^(?:0|[1-9]\d?)$/.test(id) &&
            +id < count &&
            Array.isArray(v) &&
            v.length === 3 &&
            near(v[0]) &&
            near(v[1]) &&
            Number.isSafeInteger(v[2]) &&
            v[2] >= 0,
        ) &&
        checkBends(o.bend),
    )
  )
}
function checkBends(bends) {
  return (
    plain(bends) &&
    Object.entries(bends).every(
      ([d, v]) =>
        /^(?:0|[1-9]\d{0,6})(\.[12])?$/.test(d) &&
        Array.isArray(v) &&
        v.length === 2 &&
        v.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6),
    )
  )
}
function checkTour(v) {
  return (
    Array.isArray(v) &&
    new Set(v).size === v.length &&
    v.every((id) => tourChapters.some((c) => c.id === id))
  )
}
function validateData(data) {
  if (!plain(data)) return false
  for (let [k, v] of Object.entries(data)) {
    if (!saveKeys.includes(k)) return false
    if (k === 'braidboard.boards' || k === 'braidboard.tutorial.2') {
      if (
        !Array.isArray(v) ||
        !v.every((i) =>
          k === 'braidboard.boards' ? boardID(i) : Number.isInteger(i) && i >= 0 && i < pathEnd,
        )
      )
        return false
    } else if (k === 'braidboard.resume') {
      if (!plain(v) || !boardID(v.board) || !['learn', 'build'].includes(v.mode)) return false
    } else if (k === 'braidboard.settings') {
      if (
        !plain(v) ||
        Object.entries(v).some(
          ([key, val]) => !Object.hasOwn(defaults, key) || typeof val !== 'boolean',
        )
      )
        return false
    } else if (k === 'braidboard.scores') {
      if (
        !plain(v) ||
        Object.entries(v).some(
          ([id, item]) =>
            !/^(learn|build)\.(0|[1-9]\d?)$/.test(id) ||
            !boardID(+id.split('.')[1]) ||
            !plain(item) ||
            Object.keys(item).length !== 2 ||
            !Object.hasOwn(item, 'wires') ||
            !Object.hasOwn(item, 'parts') ||
            Object.values(item).some((a) => !Number.isSafeInteger(a) || a < 0),
        )
      )
        return false
    } else if (k === 'braidboard.daily') {
      if (!checkDaily(v)) return false
    } else if (k === 'braidboard.gems') {
      if (!Array.isArray(v) || !v.every((i) => Number.isInteger(i) && Object.hasOwn(gemPars, i)))
        return false
    } else if (k === 'braidboard.kits') {
      if (
        !plain(v) ||
        !Object.entries(v).every(
          ([i, day]) => /^\d\d?$/.test(i) && boardID(+i) && Number.isSafeInteger(day) && day > 0,
        )
      )
        return false
    } else if (k.includes('.live.')) {
      if (v !== 1) return false
    } else if (k === 'braidboard.tour') {
      if (!checkTour(v)) return false
    } else if (k.includes('.layout.')) {
      if (!checkLayout(+k.split('.')[2], v)) return false
    } else if (k.includes('.learn.')) {
      if (!checkLearn(+k.split('.')[2], v)) return false
    } else if (!checkBuildSave(+k.split('.')[2], v)) return false
  }
  return true
}
// Older versions had other lesson numbers and a Learn version of every board.
// Convert what still makes sense and drop circuits whose board has changed.
const newLesson = (i) => (i >= 26 ? i - 26 + pathStart : -1)
function modernize(old) {
  const data = {}
  for (let [k, v] of Object.entries(old)) {
    if (k === 'braidboard.tutorial.1' && Array.isArray(v)) {
      k = 'braidboard.tutorial.2'
      v = v.map(newLesson).filter((i) => i >= 0)
    }
    if (/^braidboard\.(learn|layout|build)\.\d+$/.test(k) && saveKeys.includes(k))
      if (!validateData({ [k]: v })) continue
    data[k] = v
  }
  return data
}
let toRestore
async function readBackup(file) {
  if (!file) return
  try {
    if (file.size > 8000000) throw Error()
    let { format, data } = JSON.parse(await file.text())
    if (format === 'wired-1' && plain(data)) {
      format = 'braidboard-1'
      data = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [formerNames.get(k) ?? k, v]),
      )
    }
    if (format === 'braidboard-1' && plain(data)) {
      format = 'braidboard-2'
      data = modernize(data)
    }
    if (format !== 'braidboard-2' || !Object.keys(data).length || !validateData(data))
      throw Error()
    toRestore = data
    confirmData(true)
  } catch {
    show(
      '<h2>Cannot restore this file</h2><p>Choose a valid Braidboard progress JSON file. Your current data is unchanged.</p><button onclick="settings()">Return to settings</button>',
    )
  }
}
function confirmData(restore = false) {
  show(
    `<small>LOCAL DATA</small><h2>${restore ? 'Restore this backup?' : 'Erase progress?'}</h2><p>${restore ? 'Restoring replaces your current boards, settings, records and tutorial progress.' : 'This clears your boards, daily puzzles, personal records and tutorial progress. Your display and audio settings stay the same.'}</p><button onclick="backup()">Save a copy first ↓</button><button class="danger" onclick="applyData(${restore})">${restore ? 'Replace current saves' : 'Erase progress'}</button><button onclick="settings()">Cancel</button>`,
  )
}
function applyData(restore) {
  const original = {}
  try {
    saveKeys.forEach((k) => (original[k] = localStorage.getItem(k)))
    for (const k of saveKeys)
      if (restore || k !== 'braidboard.settings') localStorage.removeItem(k)
    if (restore)
      for (const [k, v] of Object.entries(toRestore)) localStorage.setItem(k, JSON.stringify(v))
  } catch {
    try {
      for (let k of Object.keys(original))
        if (original[k] === null) localStorage.removeItem(k)
        else localStorage.setItem(k, original[k])
    } catch {}
    warnSave()
    settings()
    return
  }
  try {
    history.replaceState(null, '', '#home')
  } catch {}
  location.reload()
}
function checkBuildSave(i, s, spec = boardID(i) && challenge(i)) {
  if (!spec) return false
  let state = {
    items: [
      ...spec.supply.map((type) => ({ name: 'Source', type })),
      ...spec.goals.map((type) => ({ name: 'Receiver', type })),
    ],
  }
  let toolsList = Object.keys(machines).filter((x) => !['Source', 'Receiver'].includes(x))
  if (
    !plain(s) ||
    !plain(s.links) ||
    (s.bends !== undefined && !checkBends(s.bends)) ||
    ![s.W, s.H].every((v) => Number.isFinite(v) && v > 0 && v < 1e6)
  )
    return false

  // Recheck immutable level inputs, type grammar and all user-created devices.
  const validType = (t) => {
    if (typeof t !== 'string' || t.length > 4096) return false
    let left = 1
    for (let x of t) {
      if (!left) return false
      if ('&|>='.includes(x)) left++
      else if ('RBGYV'.includes(x)) left--
      else return false
    }
    return left === 0
  }
  if (
    !Array.isArray(s.items) ||
    s.items.length < state.items.length ||
    // The checks below compare every pair of parts. Bound them for crafted files.
    s.items.length > 1000 ||
    !Number.isSafeInteger(s.next) ||
    s.next > 1000001 ||
    typeof s.vertical !== 'boolean'
  )
    return false
  let ids = new Set()
  for (let [i, m] of s.items.entries()) {
    if (
      !plain(m) ||
      !Number.isSafeInteger(m.id) ||
      m.id > 1000000 ||
      m.x < -1000000 ||
      m.y < -1000000 ||
      m.x > 1000000 ||
      m.y > 1000000 ||
      m.id < 0 ||
      m.id >= s.next ||
      ids.has(m.id) ||
      ![m.x, m.y].every(Number.isFinite)
    )
      return false
    ids.add(m.id)
    if (m.z != null && !(Number.isSafeInteger(m.z) && m.z >= 0)) return false
    if (
      typeof m.name !== 'string' ||
      Object.keys(m).some(
        (k) => !['name', 'id', 'x', 'y', 'tag', 'bind', 'params', 'type', 'fixed', 'z'].includes(k),
      )
    )
      return false
    if ((m.name === 'Test' || m.name === 'Forge') !== !!m.tag) return false
    if (m.name === 'Forge' ? !Number.isSafeInteger(m.bind) : m.bind != null) return false
    const violet = !!spec.laws?.includes(m.name)
    if (!violet && m.params != null) return false
    if (m.tag != null && typeof m.tag !== 'string') return false
    if (m.tag && !/^[A-Z][0-9]*$/.test(m.tag)) return false
    if (m.type != null && !validType(m.type)) return false
    if (i < state.items.length) {
      let a = state.items[i]
      if (m.fixed !== true || m.name !== a.name || m.type !== a.type || m.id !== i) return false
    } else if (violet) {
      if (
        !Array.isArray(m.params) ||
        m.params.length !== laws[m.name].signature.length ||
        !m.params.every(validType)
      )
        return false
    } else if (![...toolsList, 'Test'].includes(m.name) || m.fixed) return false
    if (['Test', 'Flux R', 'Flux L', 'Reactor'].includes(m.name) && !m.type) return false
  }
  for (const m of s.items.filter((m) => m.tag)) {
    const pair = s.items.filter((other) => other.tag === m.tag)
    if (
      pair.length !== 2 ||
      pair.find((a) => a.name === 'Forge')?.bind !== pair.find((a) => a.name === 'Test')?.id
    )
      return false
  }
  for (const [d, o] of Object.entries(s.links)) {
    if (
      typeof o !== 'string' ||
      !/^(?:0|[1-9]\d*)(\.[12])?$/.test(d) ||
      !/^(?:0|[1-9]\d*)(\.1)?$/.test(o)
    )
      return false
    const src = s.items.find((m) => m.id === parseInt(o)),
      dst = s.items.find((m) => m.id === parseInt(d))
    if (
      !src ||
      !dst ||
      !(machines[dst.name]?.[0] > (+d.split('.')[1] || 0)) ||
      !((machines[src.name]?.[1] ?? 1) > (+o.split('.')[1] || 0))
    )
      return false
  }
  try {
    return !Object.keys(derive(spec, s).errors).length
  } catch {
    return false
  }
}
