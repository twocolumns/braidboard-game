// Mapping uses the actual player's parts, not their coordinates or creation order.
let guided = !!drill && !drill.solo,
  lastMark,
  lessonWasLive = false
function nextMove() {
  const ids = { z: spec.supply.length }
  spec.supply.forEach((_, i) => (ids['abc'[i]] = i))
  const assigned = new Set()
  const resolve = (t) => {
    const [key, branch] = t.split('.')
    return String(ids[key]) + (branch ? '.' + branch : '')
  }
  for (const [index, step] of spec.steps.entries()) {
    if (step.name) {
      const part = state.items.find(
        (m) =>
          !assigned.has(m.id) &&
          m.name === step.name &&
          (step.name === 'Forge'
            ? nodes[m.bind].type === step.params[0]
            : step.params.length === 0 ||
              JSON.stringify(m.params || [m.type]) === JSON.stringify(step.params)),
      )
      if (!part) return { ...step, index }
      assigned.add(part.id)
      ids[step.id] = part.id
      if (part.name === 'Forge') ids[step.id + 'T'] = part.bind
    } else {
      const o = resolve(step.from),
        d = resolve(step.to)
      if (state.links[d] !== o) return { o, d, index }
    }
  }
}
function targetMove() {
  const move = nextMove()
  if (!move) return null
  if (move.name) return { move, el: document.querySelector('[data-tool="' + move.name + '"]') }
  const key = selected === 'o' + move.o ? 'd' + move.d : selected || 'o' + move.o
  return { move, key, el: panel.querySelector('[data-key="' + key + '"]') }
}
function coachLabel(move, key) {
  if (move.name)
    return (
      'Tap ' +
      move.name +
      ' in the tray.' +
      (move.params.length ? ' Set ' + move.params.map(words).join(' then ') + '.' : '')
    )
  if (selected && selected !== 'o' + move.o)
    return 'Tap the selected output again to release it. Then follow the ring.'
  const src = nodes[parseInt(move.o)],
    dst = nodes[parseInt(move.d)],
    input = Number(move.d.split('.')[1] || 0)
  if (key[0] === 'o') {
    const reuse = Object.values(state.links).includes(move.o)
    return (
      (reuse ? 'Reuse' : 'Tap') +
      ' the ringed ' +
      src.name +
      (src.tag ? ' ' + src.tag : '') +
      ' output' +
      (src.name === 'Source' ? ' · ' + words(src.type) : '') +
      '.'
    )
  }
  const role = {
    Braider: ['left core', 'right core'],
    Driver: ['cartridge', 'feed'],
    Switchboard: ['Flux', 'left route', 'right route'],
    Coupler: ['forward route', 'return route'],
  }[dst.name]?.[input]
  return (
    'Tap the ringed ' +
    dst.name +
    (dst.tag ? ' ' + dst.tag : '') +
    ' socket' +
    (role ? ' · ' + role : '') +
    '.'
  )
}
function setupDrill() {
  document.body.classList.add('drill')
  $('header').innerHTML =
    '<button onclick="signalCourse(\'menu\')">‹ Lessons</button><button id="guideSwitch" onclick="guided=!guided;render()"></button><button id="watch" onclick="toggleDemo()">Watch demo</button><button onclick="signalCourse(\'exit\')">Exit</button>'
  $('section').insertAdjacentHTML('afterend', '<div id="why" aria-live="polite"></div>')
  $('dialog').addEventListener('cancel', (e) => {
    if (watching) {
      e.preventDefault()
      toggleDemo()
    }
  })
}
function guideDrill() {
  $('#count').textContent =
    tracks[spec.group].toUpperCase() +
    ' · ' +
    (watching ? 'DEMO' : spec.solo ? 'YOUR TURN' : 'GUIDED') +
    ' ' +
    num(Math.floor((stepIndex - pathStart) / 2))
  $('#watch').textContent = watching ? 'Stop demo' : 'Watch demo'
  $('#guideSwitch').textContent = guided ? 'Go solo' : 'Guide me'
  $('#guideSwitch').disabled = watching
  $('#why').textContent = guided
    ? lessonReason(spec)
    : 'Build the cable pictured on the Receiver. Use Guide me for the next move.'
  document.querySelectorAll('.recommended').forEach((el) => el.classList.remove('recommended'))
  if (won) {
    if (watching) {
      $('#why').textContent =
        'The complete signal matches the Receiver. Your own board is waiting.'
      msg.textContent = 'Circuit live. Your turn next.'
      return
    }
    if (!notified) {
      signalCourse('complete')
      notified = true
    }
    const chapterEnd =
      spec.solo &&
      chapters[stepIndex + 1]?.plan?.group !== spec.group &&
      chapters
        .slice(pathStart, stepIndex)
        .every(
          (c, i) => c.plan.group !== spec.group || i % 2 === 0 || completed.has(pathStart + i),
        )
    if (!lessonWasLive)
      celebrate(
        chapterEnd
          ? {
              title: tracks[spec.group] + ' complete!',
              tag: 'Checkpoint',
              note: 'You know every circuit in this set.',
              confetti: 84,
            }
          : spec.solo
            ? {
                title: cheerWords[0][stepIndex % 4],
                tag: 'Skill earned',
                note: spec.title,
                confetti: 30,
              }
            : { title: 'Circuit live!', tag: 'Guided build', note: 'Now try it yourself.', confetti: 16 },
      )
    if (chapterEnd)
      $('#why').textContent =
        stepIndex === pathEnd - 1
          ? 'You finished the learning path. Try the original boards in Learn.'
          : 'Checkpoint · Up next, ' +
            tracks[spec.group + 1] +
            '. Your progress is saved on this device when storage is available.'
    lessonWasLive = true
    if (spec.solo && !chapterEnd)
      $('#why').textContent =
        spec.title + ' · You built the target. Try a different route, or move on.'
    const end = stepIndex === pathEnd - 1
    msg.innerHTML =
      '<b>' +
      (spec.solo ? 'Skill earned' : 'Circuit live') +
      '</b><button onclick="signalCourse(\'next\')">' +
      (end ? 'Start Learn' : spec.solo ? 'Next skill' : 'Try it yourself') +
      ' →</button>'
    return
  }
  lessonWasLive = false
  if (!guided) {
    if (!selected)
      msg.textContent = spec.tools.length
        ? 'Choose your parts below.'
        : 'Tap a filled output, then the matching +.'
    return
  }
  const target = targetMove()
  if (!target) return
  const { move, el, key } = target
  const why = move.name
    ? partPurpose[move.name]
    : selected && selected !== 'o' + move.o
      ? 'Release the current wire so you can start from the matching output.'
      : wirePurpose(move.o, move.d, nodes, state.links, key.startsWith('d'))
  $('#why').textContent = why || lessonReason(spec)
  if (!watching) {
    const more = document.createElement('details')
    more.innerHTML = '<summary>Plan</summary><p></p>'
    more.querySelector('p').textContent = lessonReason(spec)
    $('#why').append(more)
  }
  panel.querySelectorAll('.match').forEach((e) => e.classList.remove('match'))
  if (!el) {
    msg.textContent = 'Undo the last change or tap Reset to return to the guided route.'
    return
  }
  if (key) {
    el.classList.add('beacon')
    if (!gesture && !moving && lastMark !== key) centerPort(key)
  } else {
    el.classList.add('recommended')
    if (!gesture) el.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }
  lastMark = key
  msg.textContent = move.index + 1 + ' / ' + spec.steps.length + ' · ' + coachLabel(move, key)
}
function editorCoach() {
  if (!drill || !guided || picker.id !== null) return
  const move = nextMove()
  if (!move?.name || move.name !== picker.name) return
  const expected = new Map()
  function visit(t, path) {
    expected.set(path, t[0])
    if (branches[t[0]]) parts(t).forEach((child, i) => visit(child, path + i))
  }
  move.params.forEach((t, i) => visit(t, String(i)))
  const diff = scan().find((s) => expected.get(s.key) !== s.t[0])
  let el, text
  if (spec.starter && picker.args[0] === spec.starter && picker.at === '0') {
    el = $('.revisions button:nth-child(3)')
    text = 'The pair is reversed. Tap Swap to trade places.'
  } else if (!diff) {
    el = $('.decide .go')
    text = 'The preview matches. Place ' + move.name + '.'
  } else if (diff.key !== picker.at) {
    el = $('.branch[data-path="' + diff.key + '"]')
    text = 'Revisit ' + diff.role + ' in the parts list.'
  } else {
    const token = expected.get(diff.key)
    el = $('.picker [data-token="' + token + '"]')
    text = diff.role + ' · choose ' + (tech[token] || words(token)) + '.'
  }
  if (el) {
    el.classList.add('recommended')
    $('.trail').textContent = text
    const note = document.createElement('div')
    note.className = 'editorNote'
    note.textContent = !diff
      ? partPurpose[picker.name]
      : el.textContent === 'Swap'
        ? 'The same cores in reverse order make a different cable.'
        : fieldPurpose(picker.name, diff.role)
    $('.trail').after(note)
    if (!watching) el.scrollIntoView({ block: 'nearest' })
  }
}
