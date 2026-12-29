// The reward for a finished circuit. It takes over the screen for a moment, never
// blocks a tap, and leaves at the first touch or key.
const cheerWords = {
  3: ['Brilliant!', 'Perfect circuit!', 'Flawless!', 'Pure genius!'],
  2: ['Great work!', 'So close to perfect!', 'Beautifully wired!'],
  1: ['It’s alive!', 'You lit it up!', 'Circuit live!'],
  0: ['Nicely wired!', 'Lit up!', 'Bright idea!', 'What a glow!'],
}
const starShape =
  'M12 1.9l3.1 6.4 7 1-5.1 4.9 1.2 7L12 17.9l-6.2 3.3 1.2-7L1.9 9.3l7-1z'
let cheer = null,
  cheerTimers = []

function endCheer(quick = true) {
  cheerTimers.forEach(clearTimeout)
  cheerTimers = []
  document.body.classList.remove('cheering')
  const el = cheer
  cheer = null
  if (!el) return
  if (options.still) return el.remove()
  if (!quick && sendStarsHome(el)) return
  const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: quick ? 160 : 520,
    easing: 'ease-in',
    fill: 'forwards',
  })
  fade.onfinish = fade.oncancel = () => el.remove()
}
// The big stars fly down into the score line, so the two read as one reward.
function sendStarsHome(el) {
  const home = document.querySelector('.verdict .stars')?.getBoundingClientRect(),
    stars = [...el.querySelectorAll('.cheerStar')]
  if (!home?.width || !stars.length) return false
  const clear = { duration: 260, easing: 'ease-out', fill: 'forwards' }
  for (const other of el.querySelectorAll('.cheer > :not(.cheerCard), .cheerCard > :not(.cheerStars)'))
    other.animate({ opacity: 0 }, clear)
  el.querySelector('.cheerCard').animate({ opacity: 0 }, { ...clear, pseudoElement: '::before' })
  document.body.classList.add('cheering')
  const flights = stars.map((star, i) => {
    const r = star.getBoundingClientRect(),
      x = home.x + (home.width * (i + 0.5)) / 3 - r.x - r.width / 2,
      y = home.y + home.height / 2 - r.y - r.height / 2
    return star.animate(
      { transform: ['none', `translate(${x}px, ${y}px) scale(${home.width / 3 / r.width})`] },
      { duration: 460, delay: 90 + i * 60, easing: 'cubic-bezier(.5,0,.7,.6)', fill: 'forwards' },
    ).finished
  })
  Promise.allSettled(flights).then(() => {
    el.remove()
    if (!cheer) document.body.classList.remove('cheering')
  })
  return true
}
// stars is null where a circuit is not scored: Learn and the lessons.
function showCheer({ title, note = '', tag = '', stars = null, confetti = 0 }) {
  endCheer()
  // The score line keeps its stars back until the big ones have landed.
  if (stars) document.body.classList.add('cheering')
  const calm = options.still,
    beat = 300,
    land = calm ? 0 : stars === null ? 120 : (stars - 1) * beat + 260
  const el = document.createElement('div')
  el.className = 'cheer'
  // The score line below says the same to screen readers.
  el.setAttribute('aria-hidden', 'true')
  const star = (i) =>
    `<span class="cheerStar${i < stars ? ' won' : ''}" style="--wait:${i * beat}ms"><svg viewBox="0 0 24 24"><path d="${starShape}"/></svg></span>`
  el.innerHTML = `<div class="cheerDim"></div><div class="cheerCard" style="--land:${land}ms">
 ${stars === null ? '<div class="cheerBadge"><svg viewBox="0 0 24 24"><path d="M5 12.6l4.6 4.6L19 7.4"/></svg></div>' : '<div class="cheerStars">' + [0, 1, 2].map(star).join('') + '</div>'}
 <small></small><b></b><p></p></div>`
  el.querySelector('small').textContent = tag
  el.querySelector('b').textContent = title
  el.querySelector('p').textContent = note
  document.body.append(el)
  cheer = el
  const later = (ms, run) => cheerTimers.push(setTimeout(run, ms))
  if (!calm && stars !== null)
    for (let i = 0; i < stars; i++) later(i * beat + 130, () => chime(i, stars))
  later(land, () => {
    effect('win')
    if (!calm) throwConfetti(el, confetti)
  })
  later(land + (calm ? 2200 : 1900), () => endCheer(false))
}
// Each star lands on the next note up. The last one leaves room for the win sound.
function chime(i, stars) {
  if (options.haptics && navigator.vibrate && navigator.userActivation?.hasBeenActive)
    try {
      if (i < stars - 1) navigator.vibrate(9)
    } catch {}
  if (!options.sound) return
  const a = sound('click')
  a.volume = 0.36
  a.playbackRate = [1.5, 1.89, 2.25][i]
  a.currentTime = 0
  a.play().catch(() => {})
}
// Bits of colored wire and signal cores. They fall once and fade, with no flashing.
function throwConfetti(el, count) {
  const inks = Object.values(colors),
    w = innerWidth,
    h = innerHeight
  const from = el.querySelector('.cheerCard').getBoundingClientRect(),
    x0 = from.x + from.width / 2,
    y0 = from.y + from.height / 3
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i'),
      angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.7,
      force = (0.35 + Math.random() * 0.65) * Math.min(480, Math.max(w, h) * 0.5),
      x = Math.cos(angle) * force,
      y = Math.sin(angle) * force * 0.75,
      turn = (Math.random() - 0.5) * 900
    bit.className = i % 3 ? 'strip' : 'dot'
    bit.style.left = x0 + 'px'
    bit.style.top = y0 + 'px'
    bit.style.background = inks[i % inks.length]
    el.querySelector('.cheerCard').before(bit)
    bit.animate(
      [
        { transform: 'translate(0,0) scale(.4)', opacity: 0, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { opacity: 1, offset: 0.06, easing: 'cubic-bezier(.1,.7,.4,1)' },
        {
          transform: `translate(${x}px,${y}px) rotate(${turn / 2}deg)`,
          opacity: 1,
          offset: 0.36,
          easing: 'cubic-bezier(.45,0,.8,.7)',
        },
        {
          transform: `translate(${x * 1.25}px,${y + h * (0.35 + Math.random() * 0.3)}px) rotate(${turn}deg)`,
          opacity: 0,
        },
      ],
      { duration: 1700 + Math.random() * 600, delay: Math.random() * 90, fill: 'both' },
    )
  }
}
// A tap or key skips it. The same tap still reaches whatever is underneath.
for (const type of ['pointerdown', 'keydown', 'wheel'])
  window.addEventListener(type, () => cheer && endCheer(), { capture: true, passive: true })
