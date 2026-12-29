// One frame per visible action, including selecting a wire or filling a single slot.
// The player's own board and undo stacks never enter the demonstration timeline.
let timer,
  checkpoint,
  watching = false,
  demoPaused = false,
  demoSpeed = 1,
  frames = [],
  upcoming = [],
  bar
function scheduleDemo() {
  clearTimeout(timer)
  if (!watching || demoPaused || $('#optic')?.open) return
  timer = setTimeout(demoTick, (won ? 3400 : 2800) / demoSpeed)
}
function makeBar() {
  bar = document.createElement('div')
  bar.id = 'playback'
  bar.innerHTML = `<div class="transport" role="group" aria-label="Demo playback">
 <button id="demoBack" aria-label="Previous step" title="Previous step">‹</button>
 <button id="demoPlay"></button>
 <button id="demoNext" aria-label="Next step" title="Next step">›</button>
 <label><input id="demoSpeed" aria-label="Demo speed" type="range" min="0.5" max="2" step="0.25" value="${demoSpeed}"><output for="demoSpeed"></output></label>
 <button id="demoInspect" data-catalog>Inspect</button>
 <button id="demoStop" aria-label="Stop demo">Stop</button></div>
 <div id="demoReason" role="status"></div>`
  const get = (s) => bar.querySelector(s)
  get('#demoPlay').onclick = () => {
    if (demoPaused && won) return toggleDemo()
    demoPaused = !demoPaused
    syncBar()
    scheduleDemo()
  }
  get('#demoBack').onclick = previousFrame
  get('#demoNext').onclick = () => {
    if (demoPaused && !won) advanceFrame()
  }
  get('#demoStop').onclick = toggleDemo
  get('#demoSpeed').oninput = (e) => {
    demoSpeed = Number(e.target.value)
    updateRate()
    scheduleDemo()
  }
  updateRate()
}
function updateRate() {
  const text = demoSpeed + '×'
  bar.querySelector('output').textContent = text
  bar.querySelector('input').setAttribute('aria-valuetext', text + ' normal speed')
}
function syncBar() {
  const editing = $('dialog').open
  const host = editing ? $('dialog') : $('header')
  if (bar.parentNode !== host) {
    host.prepend(bar)
    bar.querySelector('#demoPlay').focus({ preventScroll: true })
  }
  $('#demoPlay').textContent = demoPaused ? (won ? 'Finish' : 'Play') : 'Pause'
  $('#demoBack').disabled = !demoPaused || !frames.length
  $('#demoNext').disabled = !demoPaused || won
  $('#demoReason').textContent = editing
    ? $('.trail').textContent + ' ' + $('.editorNote').textContent
    : ''
  if (editing) {
    $('#editor').inert = true
    $('#close').onclick = () => (watching ? toggleDemo() : closeBox())
    const control = $('#editor .recommended')
    if (control) {
      const dialog = $('dialog'),
        bounds = control.getBoundingClientRect()
      const bottom = dialog.getBoundingClientRect().bottom
      if (bounds.bottom > bottom - 10) dialog.scrollTop += bounds.bottom - bottom + 16
    }
  }
}
function toggleDemo() {
  clearTimeout(timer)
  frames = []
  upcoming = []
  demoPaused = false
  if (watching) {
    watching = false
    bar.remove()
    closeBox()
    ;({ state, undoStates, redoStates, guided, ratio, autoFit, view, selected, lastMark, picker } =
      checkpoint)
    document.body.classList.remove('watching')
    $('main').inert = false
    lessonWasLive = !!derive(spec, state).complete
    render()
    stage.scrollTo(checkpoint.x, checkpoint.y)
    $('#tray').scrollLeft = checkpoint.tray
    $('#watch').focus({ preventScroll: true })
    checkpoint = null
    return
  }
  checkpoint = {
    state,
    undoStates,
    redoStates,
    guided,
    ratio,
    autoFit,
    view,
    selected,
    lastMark,
    picker,
    x: stage.scrollLeft,
    y: stage.scrollTop,
    tray: $('#tray').scrollLeft,
  }
  watching = guided = true
  selected = gesture = null
  undoStates = []
  redoStates = []
  state = fresh()
  ratio = 0
  document.body.classList.add('watching')
  $('main').inert = true
  makeBar()
  render()
  syncBar()
  scheduleDemo()
}
// Save both directions. Recomputing placement from the viewport midpoint after a
// rewind would move the device when the next note wraps or the screen rotates.
function captureFrame() {
  return {
    state: structuredClone(state),
    selected,
    history: undoStates.slice(),
    editor: $('dialog').open ? structuredClone(picker) : null,
    x: stage.scrollLeft,
    y: stage.scrollTop,
    tray: $('#tray').scrollLeft,
  }
}
function restoreFrame(frame) {
  closeBox()
  state = frame.state
  selected = frame.selected
  undoStates = frame.history
  lastMark = null
  render()
  if (frame.editor) {
    picker = frame.editor
    paintEditor()
  }
  syncBar()
  stage.scrollTo(frame.x, frame.y)
  $('#tray').scrollLeft = frame.tray
}
function previousFrame() {
  if (!demoPaused || !frames.length) return
  upcoming.push(captureFrame())
  restoreFrame(frames.pop())
}
function advanceFrame() {
  if (upcoming.length) {
    frames.push(captureFrame())
    return restoreFrame(upcoming.pop())
  }
  const editing = $('dialog').open
  const action = editing ? $('#editor .recommended') : targetMove()
  if (!action) return toggleDemo()
  frames.push(captureFrame())
  if (editing) action.click()
  else if (action.key) tap(action.key)
  else choose(action.move.name, midpoint())
  syncBar()
}
function demoTick() {
  if (!watching || demoPaused || $('#optic')?.open) return
  if (won) return toggleDemo()
  advanceFrame()
  scheduleDemo()
}
