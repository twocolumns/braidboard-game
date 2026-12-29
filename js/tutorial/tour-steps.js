// What the quick start teaches, one chapter per screen. tour.js runs these steps.
// `on` finds what to highlight. A step without `act` only explains. `done` says when
// the player has done it, `show` does it for them, `path` is where a drag goes.
// `safe` steps count the tap but never run the button.
const inApp = document.documentElement.classList.contains('app')
const pick = (s) => () => document.querySelector(s)
const socket = (key) => panel.querySelector(`[data-key="${key}"]`)
const partOf = (id) => panel.querySelector(`[data-part="${id}"]`)
const labelled = (text, within = 'body') => () =>
  [...document.querySelectorAll(within + ' :is(button, a, label, summary)')].find(
    (b) => b.getClientRects().length && b.textContent.trim().startsWith(text),
  )
const tell = (title, text, on, more) => ({ title, text, on, ...more })
const press = (title, text, on, more) => ({ title, text, on, act: 'tap', ...more })
const pull = (title, text, on, more) => ({ title, text, on, act: 'drag', ...more })
const closeIt = (text = 'The cross closes any window.') =>
  press('Close', text, pick('#close'), { done: () => !$('dialog').open })
const endInspector = (text = 'Done returns you to where you were.') =>
  press('Done', text, pick('#optic [data-action=close]'), { done: () => !$('#optic').open })
const middle = (el) => {
  const r = el.getBoundingClientRect()
  return [r.x + r.width / 2, r.y + r.height / 2]
}
// A spot on a wire that no case is covering.
function onWire(d) {
  const line = panel.querySelector(`[data-wire="${d}"] path:last-child`)
  if (!line) return null
  const size = line.getTotalLength(),
    m = line.getScreenCTM()
  let spot
  for (const f of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
    spot = line.getPointAtLength(size * f).matrixTransform(m)
    if (document.elementFromPoint(spot.x, spot.y)?.closest(`[data-wire="${d}"]`)) break
  }
  return [spot.x, spot.y]
}
function emptySpot() {
  const r = stage.getBoundingClientRect()
  for (const v of [0.6, 0.7, 0.8, 0.5, 0.9, 0.4, 0.3])
    for (const u of [0.5, 0.7, 0.3, 0.85, 0.15]) {
      const x = r.x + r.width * u,
        y = r.y + r.height * v,
        el = document.elementFromPoint(x, y)
      if (el && stage.contains(el) && !el.closest('[data-key], [data-part], [data-wire]'))
        return [x, y]
    }
  return middle(stage)
}
const looseWire = () => solution.find(([o, d]) => edges[d] !== o)
const lastWire = () => solution.filter(([o, d]) => edges[d] === o).at(-1)
function slidePart(id, x, y) {
  const before = mover.snapshot(),
    [a, b] = mover.part(id)
  mover.setPart(id, [a + x, b + y])
  mover.paint()
  mover.keep(before)
}
function slideWire(d, x, y) {
  const before = mover.snapshot()
  mover.setBend(d, [x, y])
  mover.paint()
  mover.keep(before)
}
const buildPart = (name) => state.items.find((m) => m.name === name)
const token = (t, title, text, more) =>
  press(title, text, pick(`.picker [data-token="${t}"]`), more)

const tourChapters = [
  {
    id: 'home',
    title: 'Main menu',
    page: 'index.html',
    hash: '#home',
    saves: {
      'braidboard.resume': { mode: 'build', board: 4 },
      'braidboard.boards': [0, 3],
      'braidboard.live.0': 1,
      'braidboard.live.1': 1,
      'braidboard.build.2': 1,
      'braidboard.scores': {
        'build.0': { parts: 3, wires: 6 },
        'build.1': { parts: 3, wires: 4 },
      },
      'braidboard.tutorial.2': [19, 20, 21],
    },
    steps: [
      tell(
        'Your home base',
        'This tour shows you every screen and button. You work in a practice copy, so nothing here changes your real progress.',
      ),
      tell(
        'Continue',
        'The big button always picks up where you left off. The label tells you which board that is.',
        pick('.power'),
      ),
      press(
        'Learning path',
        'Short lessons that teach the puzzles. The bar shows how many skills you have earned. Tap to open it.',
        pick('.progressLink'),
        { done: () => $('dialog').open },
      ),
      tell(
        'Two buttons per skill',
        'The left button is a guided lesson. Try solo gives you the same idea in new colors. Finished ones get a check.',
        pick('.pair'),
      ),
      press(
        'Original tutorials',
        'Longer walkthroughs live here. Tap to see them.',
        labelled('Original tutorials', 'dialog'),
        { done: () => !document.querySelector('.pair') },
      ),
      press('Back to the path', 'This returns to the lessons.', labelled('‹ Learning path', 'dialog'), {
        done: () => !!document.querySelector('.pair'),
      }),
      closeIt(),
      press(
        'Learn',
        'Learn introduces each new idea on a board of its own. The parts are placed and you add the wires. Tap to see its boards.',
        pick('.slots button'),
        { done: () => $('dialog').open },
      ),
      tell(
        'One per idea',
        'Tap any row to play it. A check means the board is live and a dot means you have started it.',
        pick('.lessonRow'),
      ),
      press('Switch lists', 'These two tabs swap between the Learn and Build lists. Tap Build.', labelled('Build', '.tabs'), {
        done: () => pick('.tabs button:last-child')()?.ariaPressed === 'true',
      }),
      tell(
        'Stars',
        'Build boards earn up to three stars. Fewer parts earn more stars.',
        pick('.lessonRow'),
      ),
      tell(
        'Violet hardware',
        'Later boards offer special violet parts. The label says how many: sometimes one, sometimes all six, often none.',
        () => [...document.querySelectorAll('.offer')][0],
      ),
      tell(
        'Gems',
        'This sign marks a board that can be solved without its violet parts. Do that to find its gem. Five gems open the vault at the end of the list.',
        () => document.querySelector('.lessonRow .gem'),
      ),
      closeIt(),
      tell(
        'Build',
        'Build has all seventy boards. You choose and place the parts yourself, and they get harder as you go.',
        pick('.slots button:nth-child(2)'),
      ),
      tell(
        'Daily puzzle',
        'A new puzzle arrives at midnight, your time. The line below it shows how hard it is, or your stars once you solve it.',
        pick('.today'),
      ),
      press('Walkthroughs', 'A shortcut to the original tutorials.', labelled('Walkthroughs', '.links'), {
        done: () => $('dialog').open,
      }),
      closeIt(),
      tell(
        'Skill review',
        'After your first solo lesson, this offers one you have already solved, as a quick refresher.',
        pick('.hub > .daily'),
      ),
      tell(
        'Guide and settings',
        'Field guide explains every part and rule. Settings holds sound, motion and backups. Both have their own chapter in this tour.',
        pick('.links'),
      ),
    ],
  },
  {
    id: 'board',
    title: 'Playing a Learn board',
    page: 'index.html',
    hash: '#0',
    steps: [
      tell(
        'The lesson card',
        'New ideas open with a short card like this one.',
        pick('article h2'),
      ),
      press('Next', 'Next moves through the card.', labelled('Next', '.choices')),
      press('Back', 'Back goes to the page before.', labelled('Back', '.choices')),
      tell(
        'More ways to learn',
        'These open the learning path, the field guide, or the same board in Build.',
        pick('.courseStart'),
        { also: ['.bookStart', '.buildlink'] },
      ),
      press('Skip', 'Skip closes the card so you can start.', labelled('Skip', '.choices'), {
        done: () => !$('dialog').open,
      }),
      tell('The goal', 'Every Receiver shows the signal it wants. Light them all to win.', () =>
        partOf(nodes.findLastIndex((m) => machineName(m) === 'Receiver')),
      ),
      tell('Your next move', 'Tips and results appear here.', pick('#message')),
      press('Look inside', 'Tap any part to see what it takes and makes.', () => partOf(0), {
        done: () => $('dialog').open,
        show: () => scope(0),
      }),
      closeIt(),
      press(
        'Start a wire',
        'Tap the filled output. Every input it fits gets a ring.',
        ([o]) => socket('o' + o),
        {
          was: looseWire,
          done: ([o]) => selected === 'o' + o,
          show: ([o]) => activate('o' + o),
        },
      ),
      press(
        'Finish the wire',
        'Now tap the matching input.',
        ([o, d]) => socket(selected === 'o' + o ? 'd' + d : 'o' + o),
        {
          was: looseWire,
          done: ([o, d]) => edges[d] === o,
          show: ([o, d]) => commit(candidate(o, d)),
        },
      ),
      pull(
        'Or drag it',
        'You can also drag from an output to an input. Try it with this pair.',
        ([o]) => socket('o' + o),
        {
          was: looseWire,
          also: ([, d]) => [socket('d' + d)],
          path: ([o, d]) => [middle(socket('o' + o)), middle(socket('d' + d))],
          done: ([o, d]) => edges[d] === o,
          show: ([o, d]) => commit(candidate(o, d)),
        },
      ),
      press(
        'Unplug a wire',
        'Tap a connected input to unplug it. Anything it powered goes dark.',
        ([, d]) => socket('d' + d),
        {
          was: lastWire,
          done: ([, d]) => edges[d] == null,
          show: ([, d]) => activate('d' + d),
        },
      ),
      press('Undo', 'Undo takes back your last change, one step at a time.', pick('#undo')),
      press('Redo', 'Redo puts it back.', pick('#redo')),
      pull(
        'Move a part',
        'Drag any part anywhere you like, even on top of another one. Its wires follow.',
        () => partOf(3),
        {
          was: () => JSON.stringify(place().at),
          done: (was) => !moving && JSON.stringify(place().at) !== was,
          path: () => {
            const [x, y] = middle(partOf(3))
            return [
              [x, y],
              [x - 40, y + 50],
            ]
          },
          show: () => slidePart(3, -60, 80),
        },
      ),
      pull(
        'Bend a wire',
        'Wires move too. Drag the middle of this one to route it your way.',
        ([, d]) => panel.querySelector(`[data-wire="${d}"]`),
        {
          was: () => solution.find(([o, d]) => edges[d] === o),
          done: ([, d]) => !moving && !!place().bend[d],
          path: ([, d]) => {
            const [x, y] = onWire(d)
            return [
              [x, y],
              [x + 30, y + 34],
            ]
          },
          show: ([, d]) => slideWire(d, 40, 46),
        },
      ),
      press('Tidy', 'Tidy lines every part up again. Your wires stay connected.', labelled('Tidy', 'nav')),
      press('Zoom in', 'Plus makes the board bigger. You can also pinch with two fingers.', pick('nav [aria-label="Zoom in"]')),
      pull('Look around', 'Drag the empty space to slide the board.', () => stage, {
        was: () => [stage.scrollLeft, stage.scrollTop],
        done: ([x, y]) => Math.hypot(stage.scrollLeft - x, stage.scrollTop - y) > 12,
        path: () => {
          const [x, y] = emptySpot(),
            across = stage.scrollLeft > 20 ? 50 : -50,
            down = stage.scrollTop > 20 ? 50 : -50
          return [
            [x, y],
            [x + across, y + down],
          ]
        },
        show: () => {
          const { scrollLeft: x, scrollTop: y } = stage
          stage.scrollTo(x > 40 ? x - 40 : x + 40, y > 40 ? y - 40 : y + 40)
        },
      }),
      press('Zoom out', 'Minus makes it smaller.', pick('nav [aria-label="Zoom out"]')),
      press('Fit', 'Fit brings the whole board into view. The number shows your current zoom.', labelled('Fit', 'nav')),
      press('Hint', 'Stuck? Hint rings one correct pair of sockets.', labelled('Hint', 'footer')),
      press('Reset', 'Reset starts the board over. Undo can bring your work back.', labelled('Reset', 'footer')),
      press('Guide', 'Guide reopens the lesson card.', pick('#teach'), {
        done: () => $('dialog').open,
      }),
      press(
        'Guide my wires',
        'Tap through the card to its last button. It rings every move until the board is live.',
        pick('.choices .go'),
        { done: () => coached, show: () => coach() },
      ),
      press('End guide', 'The same button turns the ring off again.', pick('#teach'), {
        done: () => !coached,
      }),
      press('Next board', 'The arrows step through the Learn boards.', pick('section > button:last-of-type'), {
        done: () => n === learnBoards[1],
      }),
      press('Previous board', 'And back.', pick('section > button:first-of-type'), {
        before: () => $('dialog').close(),
        done: () => n === 0,
      }),
      tell(
        'Build this board',
        'This opens the same puzzle in Build. From Build it brings you back to Learn.',
        pick('#build'),
        { before: () => $('dialog').close() },
      ),
      tell('Tutorial', 'A shortcut to the learning path.', pick('.courseButton'), { web: true }),
      press('Boards', 'Jump to any other board from here.', pick('.boardsButton'), {
        done: () => $('dialog').open,
      }),
      closeIt(),
      tell('Field guide', 'The book opens the full guide without leaving your board.', pick('header [data-i=book]')),
      press(
        'Main menu',
        inApp
          ? 'The arrow returns to the main menu. Your board is saved as you go.'
          : 'The three lines return to the main menu. Your board is saved as you go.',
        pick('#menuBtn'),
        { done: () => !lobby.hidden },
      ),
    ],
  },
  {
    id: 'build',
    title: 'The Build bench',
    page: 'build.html',
    hash: '#3',
    steps: [
      tell(
        'An empty bench',
        'Build gives you only the Sources and Receivers. You decide what goes between them.',
        pick('h1'),
      ),
      tell(
        'Par',
        'Par is the fewest parts found so far. Match it for three stars.',
        pick('#count'),
      ),
      tell(
        'The tray',
        'Every part you can use, as many times as you like. Swipe sideways to see the rest.',
        pick('#tray'),
      ),
      tell(
        'What does it do?',
        inApp
          ? 'Touch and hold a part to see what it takes and what it makes.'
          : 'Point at a part, or touch and hold it, to see what it takes and what it makes.',
        pick('[data-tool=Driver]'),
        { before: () => peek(document.querySelector('[data-tool=Driver]')) },
      ),
      press('Add a part', 'Tap Unbraider to drop one on the bench.', pick('[data-tool=Unbraider]'), {
        before: () => peek(),
        done: () => !!buildPart('Unbraider'),
        show: () => choose('Unbraider', midpoint()),
      }),
      pull('Place it yourself', 'Or drag a part up to the exact spot you want. Try the Braider.', pick('[data-tool=Braider]'), {
        done: () => !!buildPart('Braider'),
        path: () => {
          const r = stage.getBoundingClientRect(),
            [x, y] = middle(document.querySelector('[data-tool=Braider]'))
          const top = r.y + r.height * (portrait ? 0.75 : 0.5),
            across = r.x + r.width * (portrait ? 0.5 : 0.68) - x,
            // A flat drag would swipe the tray instead.
            most = 0.7 * (y - top)
          return [
            [x, y],
            [x + Math.max(-most, Math.min(most, across)), top],
          ]
        },
        show: () => add('Braider', [], midpoint()),
      }),
      press(
        'Wire it up',
        'Wires work the same as in Learn. Tap the ringed output, then the ringed input. Dragging works too.',
        () => socket(selected === 'o0' ? 'd' + buildPart('Unbraider').id : 'o0'),
        {
          // If a part landed on a socket this step needs, line the parts up.
          before() {
            const covered = ['o0', 'd' + buildPart('Unbraider').id].some((key) => {
              const el = socket(key)
              return !el.contains(document.elementFromPoint(...middle(el)))
            })
            if (covered) tidy()
          },
          done: () => state.links[buildPart('Unbraider').id] === '0',
          show: () => link('0', String(buildPart('Unbraider').id)),
        },
      ),
      pull('Move anything', 'Drag parts and wires anywhere. They can overlap and nothing gets in the way.', () => partOf(buildPart('Braider').id), {
        was: () => JSON.stringify(state.items.map((m) => [m.x, m.y])),
        done: (was) => !moving && JSON.stringify(state.items.map((m) => [m.x, m.y])) !== was,
        path: () => {
          const from = middle(partOf(buildPart('Braider').id)),
            to = middle(partOf(buildPart('Unbraider').id))
          return [from, [to[0] + 20, to[1] + 24]]
        },
        show: () => slidePart(buildPart('Braider').id, -50, 40),
      }),
      press('Tidy', 'Tidy sorts the bench into neat rows, following your wires.', labelled('Tidy', 'nav')),
      press('Inspect a part', 'Tap a part on the bench to look inside it.', () => partOf(buildPart('Unbraider').id), {
        done: () => $('dialog').open,
        show: () => inspectCase(buildPart('Unbraider').id),
      }),
      press('Follow a wire back', 'These buttons walk along a wire to the part feeding it.', pick('.trace'), {
        done: () => trace.length > 1,
      }),
      press('Return', 'And this walks back.', labelled('Return to', 'article'), {
        done: () => trace.length === 1,
      }),
      press('Remove', 'This takes the part and its wires off the bench.', labelled('Remove', 'article'), {
        done: () => !buildPart('Unbraider'),
      }),
      press('Undo', 'Changed your mind? Undo brings it back, wires and all.', pick('#back'), {
        done: () => !!buildPart('Unbraider'),
      }),
      press('Redo', 'Redo repeats the change.', pick('#forward'), {
        done: () => !buildPart('Unbraider'),
      }),
      press('Reset', 'Reset clears the bench. Undo can still bring it back.', labelled('Reset', 'nav')),
      tell(
        'Zoom and Fit',
        'Minus, plus and Fit work the same as in Learn.',
        pick('nav [aria-label="Zoom out"]'),
        { also: ['#scale', 'nav [aria-label="Zoom in"]', 'nav button:nth-of-type(3)'] },
      ),
      press('Hint', 'Stuck? Hint gives you a thought to start from.', pick('#nudge'), {
        done: () => $('dialog').open,
      }),
      tell(
        'Show me the parts',
        'If you need more, this lists the parts of one good build. Your stars stop at two until you solve the board again on another day.',
        labelled('Show me the parts', 'article'),
      ),
      closeIt(),
      tell('Back to Learn', 'Boards that introduce an idea have a Learn version, with the parts already placed. This button takes you there.', pick('#build')),
    ],
  },
  {
    id: 'editor',
    title: 'The signal editor',
    page: 'build.html',
    hash: '#14',
    steps: [
      press('Parts with a choice', 'Some parts ask for a signal before you place them. Tap Flux L.', pick('[data-tool="Flux L"]'), {
        done: () => !!$('#editor'),
        show: () => choose('Flux L', midpoint()),
      }),
      tell('Live preview', 'This picture updates as you choose. The outline marks the piece you are editing.', pick('#editor .viewport')),
      token('&', 'Choose a braid', 'Tap Braid. A braid holds two signals, so two new gaps appear.', {
        done: () => picker?.args[0][0] === '&',
      }),
      tell('The parts list', 'Every piece of the signal has a row. Tap a row to go back to it.', pick('.branchlist')),
      token('B', 'Fill the first gap', 'Choose blue. The editor moves on to the next gap by itself.', {
        done: () => picker?.args[0][1] === 'B',
      }),
      token('Y', 'Fill the second', 'Choose gold.', { done: () => picker?.args[0] === '&BY' }),
      press('Select the pair', 'Tap the Braid row to select the whole pair.', pick('.branch[data-path="0"]'), {
        done: () => picker?.at === '0',
      }),
      press('Swap', 'Swap trades the two sides.', labelled('Swap', '.revisions'), {
        done: () => picker?.args[0] === '&YB',
      }),
      press('Undo', 'The editor has its own Undo.', labelled('Undo', '.revisions')),
      press('Redo', 'And its own Redo.', labelled('Redo', '.revisions')),
      press('Enlarge part', 'This zooms the preview in on your selection.', labelled('Enlarge part', '.magnify'), {
        done: () => picker?.focus,
      }),
      press('Show all', 'This shows the complete signal again.', labelled('Show all', '.magnify'), {
        done: () => !picker?.focus,
      }),
      press('Clear', 'Clear empties the selected piece.', labelled('Clear', '.revisions'), {
        done: () => picker?.args[0] === '?',
      }),
      token('B', 'One color is fine', 'Choose blue. A single color fills the whole gap.', {
        done: () => picker?.args[0] === 'B',
      }),
      press('Inspect', 'Inspect opens the preview full size, so you can check every layer.', pick('.editorZoom'), {
        done: () => $('#optic')?.open,
      }),
      endInspector('Done brings you back to the editor.'),
      press('Place it', 'When nothing is left to fill, this button places the part.', pick('.decide .go'), {
        done: () => !!buildPart('Flux L'),
      }),
      press('Change it later', 'Tap the part you placed.', () => partOf(buildPart('Flux L').id), {
        done: () => $('dialog').open,
        show: () => inspectCase(buildPart('Flux L').id),
      }),
      press('Edit signal', 'This reopens the editor with your choice filled in.', labelled('Edit signal', 'article'), {
        done: () => !!$('#editor'),
      }),
      tell(
        'Apply or cancel',
        'Apply saves your change. If that would break a wire, the editor lists it first.',
        pick('.decide .go'),
      ),
      press('Cancel', 'Cancel leaves the part as it was.', labelled('Cancel', '.decide'), {
        done: () => !$('dialog').open,
      }),
    ],
  },
  {
    id: 'inspect',
    title: 'The inspector',
    page: 'index.html',
    hash: '#3',
    saves: { 'braidboard.boards': [0, 3] },
    steps: [
      press('Look closer', 'The magnifier opens the inspector for the whole board.', pick('#inspectAll'), {
        done: () => $('#optic')?.open,
      }),
      press('Pick a part', 'Every part on the board is listed here. Tap the first one.', pick('.opticRows button'), {
        done: () => !!document.querySelector('.opticView'),
      }),
      press('Zoom in', 'Plus enlarges the picture. You can also pinch it or tap it.', pick('#optic [data-action=plus]')),
      press('Zoom out', 'Minus shrinks it.', pick('#optic [data-action=minus]')),
      press('Fit', 'Fit shows the whole picture again.', pick('#optic [data-action=fit]')),
      press('Go deeper', 'A signal can hold other signals. Tap a row to open that layer.', pick('.opticRows button')),
      press('Go back up', 'The arrow goes up one layer.', pick('#optic [data-action=back]')),
      tell('Your trail', 'This line shows the layers above you. Tap a name to jump straight to it.', pick('.crumbs')),
      endInspector(),
      press('From any part', 'Now tap this Receiver on the board.', () => partOf(nodes.length - 1), {
        done: () => $('dialog').open,
        show: () => scope(nodes.length - 1),
      }),
      press('Tap a picture', 'Every signal picture in the game opens the inspector. Tap this row.', pick('article .row'), {
        done: () => $('#optic')?.open,
      }),
      endInspector(),
      closeIt(),
    ],
  },
  {
    id: 'win',
    title: 'Winning and stars',
    page: 'build.html',
    hash: '#9',
    // One wire short of a win, with a spare part on the bench.
    setup() {
      add('Driver', [], midpoint())
      add('Braider', [], midpoint())
      const driver = buildPart('Driver').id,
        [run, feed] = state.items.filter((m) => m.name === 'Source')
      const [a, b] = run.type[0] === '>' ? [run, feed] : [feed, run]
      link(String(a.id), String(driver))
      link(String(b.id), driver + '.1')
      zoom(0)
    },
    steps: [
      press(
        'One wire to go',
        'Connect the Driver to the Receiver.',
        () => socket(selected === 'o' + buildPart('Driver').id ? 'd' + buildPart('Receiver').id : 'o' + buildPart('Driver').id),
        {
          done: () => won,
          show: () => link(String(buildPart('Driver').id), String(buildPart('Receiver').id)),
        },
      ),
      tell('Your result', 'A win shows your stars and how you compare with par. One spare part cost you a star here.', pick('.verdict')),
      press('Find the spare', 'Tap the Braider that is not wired to anything.', () => partOf(buildPart('Braider').id), {
        done: () => $('dialog').open,
        show: () => inspectCase(buildPart('Braider').id),
      }),
      press('Remove it', 'Fewer parts means more stars.', labelled('Remove', 'article'), {
        done: () => !buildPart('Braider'),
      }),
      press('Stats', 'Three stars. Tap Stats for the details.', labelled('Stats', '#message'), {
        done: () => $('dialog').open,
      }),
      tell('Your record', 'Your best circuit is kept here. Beat it any time by using fewer parts or wires.', pick('.bigStars')),
      press('All boards', 'This opens the board list.', labelled('All boards', 'article')),
      closeIt(),
      tell('Next', 'And this goes to the next board.', labelled('Next', '#message')),
    ],
  },
  {
    id: 'daily',
    title: 'The daily puzzle',
    page: 'build.html',
    query: 'daily&',
    steps: [
      tell('One puzzle a day', 'The daily puzzle uses the same bench as Build. Everyone gets the same one each day.', pick('h1')),
      tell('Level and par', 'Puzzles run from Warm-up to Hard, and get harder toward the weekend.', pick('#count')),
      tell('Come back later', 'Your bench is saved until midnight. Missing a day costs you nothing.', pick('#stage')),
      press(
        shareLabelFor(),
        'After a win you can share your stars. The text shows only the puzzle number, your stars, your parts and par.',
        pick('#tourShare'),
        {
          safe: true,
          before: () =>
            (msg.innerHTML = `<span class="verdict">${starMarkup(3)} ${plural(spec.par, 'part')}. Right on par.</span><button>Stats</button><button id="tourShare">${shareLabel}</button>`),
        },
      ),
    ],
  },
  {
    id: 'lessons',
    title: 'Lessons and demos',
    page: 'build.html',
    query: 'practice=19&',
    steps: [
      tell('Inside a lesson', 'This line explains the current move and why it helps.', pick('#why')),
      press('Plan', 'Plan shows the idea behind the whole circuit.', pick('#why summary')),
      press('Follow the ring', 'In a guided lesson the ring marks your next tap.', () => panel.querySelector('.beacon') || socket('o0'), {
        done: () => !!selected,
        show: () => tap(targetMove().key),
      }),
      press('Go solo', 'This turns the ring off so you can try alone.', pick('#guideSwitch'), {
        done: () => !guided,
      }),
      press('Guide me', 'And this brings it back.', pick('#guideSwitch'), { done: () => guided }),
      press('Watch demo', 'Watch the game solve the circuit. Your own board waits for you.', pick('#watch'), {
        done: () => watching,
      }),
      press('Pause', 'Pause to look around.', pick('#demoPlay'), { done: () => demoPaused }),
      press('Step forward', 'While paused, step through one move at a time.', pick('#demoNext')),
      press('Step back', 'Or go back a move.', pick('#demoBack')),
      pull('Speed', 'Slide to play from half speed to double speed.', pick('#demoSpeed'), {
        was: () => demoSpeed,
        done: (was) => demoSpeed !== was,
        path: () => {
          const r = document.querySelector('#demoSpeed').getBoundingClientRect()
          return [
            [r.x + r.width * 0.35, r.y + r.height / 2],
            [r.right - 8, r.y + r.height / 2],
          ]
        },
        show: () => {
          const bar = document.querySelector('#demoSpeed')
          bar.value = 2
          bar.dispatchEvent(new Event('input'))
        },
      }),
      press('Inspect', 'Look inside the parts mid-demo. The demo waits for you.', pick('#demoInspect'), {
        done: () => $('#optic')?.open,
      }),
      endInspector(),
      press('Play', 'Play carries on from here.', pick('#demoPlay'), { done: () => !demoPaused }),
      press('Stop', 'Stop ends the demo and returns your own board.', pick('#demoStop'), {
        done: () => !watching,
      }),
      press('Lessons', 'This opens the lesson list, so you can jump anywhere.', labelled('‹ Lessons', 'header'), { safe: true }),
      press('Exit', 'And this returns you to your game.', labelled('Exit', 'header'), { safe: true }),
    ],
  },
  {
    id: 'settings',
    title: 'Settings and field guide',
    page: 'index.html',
    hash: '#home',
    steps: [
      press('Settings', 'Tap Settings.', labelled('Settings', '.links'), { done: () => $('dialog').open }),
      ...[
        ['sound', 'Sound effects', 'Turn sounds on or off. Try the switch.'],
        ['haptics', 'Haptics', 'Small vibrations on phones that support them.'],
        ['still', 'Reduce motion', 'Calms the animations.'],
        ['contrast', 'High contrast', 'Makes text and outlines stronger.'],
      ].map(([key, name, text]) =>
        press(name, text, labelled(name, 'article'), {
          was: () => options[key],
          done: (was) => options[key] !== was,
          show: () => labelled(name, 'article')().querySelector('input').click(),
        }),
      ),
      press(
        'Back up',
        'This saves all your progress as a file. Do it before you change devices. Nothing is saved during the tour.',
        labelled(inApp ? 'Save a backup' : 'Download backup', 'article'),
        { safe: true },
      ),
      press(
        'Restore',
        'This loads a backup file. It checks the file and asks before replacing anything.',
        labelled('Restore from file', 'article'),
        { safe: true },
      ),
      press('Erase progress', 'It always asks first, so tapping it is safe.', labelled('Erase progress', 'article'), {
        done: () => !document.querySelector('article .choice'),
      }),
      tell('The real thing', 'Only this button erases your progress. You can save a copy first with the button above it.', pick('article .danger')),
      press('Cancel', 'Cancel goes back without changing anything.', labelled('Cancel', 'article'), {
        done: () => !!document.querySelector('article .choice'),
      }),
      tell('Privacy policy', 'In short, your progress stays on this device.', labelled('Privacy policy', 'article')),
      closeIt(),
      press('Field guide', 'Now open the guide.', labelled('Field guide', '.links'), {
        done: () => !!$('#handbook'),
      }),
      {
        ...press('Search', 'Type a word, such as forge.', pick('#handbook input')),
        act: 'type',
        done: () => $('#handbook input').value.trim().length > 2,
        show: () => {
          $('#handbook input').value = 'forge'
          searchGuide('forge')
        },
      },
      press('Topics', 'These jump to a subject. Tap one.', pick('.topics button:nth-child(2)'), {
        before: () => {
          $('#handbook input').value = ''
          $('#handbook input').blur()
          searchGuide('')
        },
      }),
      press('Open an answer', 'Tap a question to open or close it.', pick('#topic1 details:nth-of-type(2) summary')),
      press('Back to top', 'This returns to the search box.', pick('#topic1 .up')),
      tell('More help', 'Full tutorial opens the learning path. App tour is this quick start. The last button opens the boards, or help for the board you are on.', pick('.guideActions')),
      closeIt('You can replay this tour any time from the main menu, Settings or the field guide.'),
    ],
  },
  {
    id: 'phone',
    title: 'App gestures',
    page: 'index.html',
    hash: '#home',
    app: true,
    steps: [
      tell('Swipe to go back', 'Swipe in from the left edge of the screen to go back, from any board or window.'),
      press('Open a sheet', 'Tap Settings.', labelled('Settings', '.links'), { done: () => $('dialog').open }),
      press('Daily reminder', 'Turn this on to hear about each new daily puzzle, at a time you choose. The tour leaves it as it is.', () => document.querySelector('#remind')?.closest('label'), { safe: true }),
      pull('Drag it away', 'Drag the sheet down to close it. Tapping outside it works too.', pick('article h2'), {
        allow: pick('dialog'),
        path: () => {
          const [x, y] = middle(document.querySelector('article h2'))
          return [
            [x, y],
            [x, y + 200],
          ]
        },
        done: () => !$('dialog').open,
        show: () => $('dialog').close(),
      }),
      tell('Icon shortcuts', 'Hold the Braidboard icon on your Home Screen to jump straight to the daily puzzle or the learning path.'),
    ],
  },
]
function shareLabelFor() {
  return typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches
    ? 'Share'
    : 'Copy result'
}
