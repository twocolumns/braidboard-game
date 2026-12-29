// One Build puzzle a day, the same for everyone on the same calendar date.
// Each line is: supplies / goal / par. Seven lines make a week, Monday first,
// getting harder toward the weekend. The list repeats when it runs out.
// tools/make-daily.js finds puzzles and tools/check.js rechecks every line.
const dailyPool = [
  'Y >Y&RG / G / 2',
  'B Y &Y>YG / &GB / 3',
  'Y &>YG|YG / &G>YG / 3',
  '>|BYY &|BG>BY / >|BY&Y|BG / 4',
  'Y &>YG>RY / &G|YY / 4',
  '&&YRY Y / &R&Y|RY / 5',
  '&>YRB R &RY / &B&Y|YR / 5',
  'Y &>RB>YV / &Y>RB / 2',
  'B &>YR=GB / G / 3',
  'B >G|GR / >G&B|GR / 3',
  '>YB >GY / >Y&B|B>GY / 4',
  'B &>GY>BY / &Y|Y>BY / 4',
  '&>RB&RY B / &R&Y|BG / 5',
  'B >|YG&YR / >|YG&R|GB / 5',
  'G &>GB&BG / B / 2',
  '&>BGY R / &Y|RR / 3',
  'G &>GRB / &>GR|BG / 3',
  'B >>BGG / >>BG&B|RG / 4',
  '>|BR>RG R / &G|BR / 4',
  '&>RY&RG R / &G&R|RB / 5',
  'G >>BG&RY / >>BG&Y|GG / 5',
  'Y >|RY>YR / >YR / 2',
  'B >BR / &R|RG / 3',
  'R &=BYG / &R|BG / 3',
  'R >|GY>RG / >|GY|GG / 4',
  'Y &&GY&YB / &B|GY / 4',
  '&|BGY >RG / >R&Y&G>RG / 5',
  '&|YGG &>RG&YB / &G|BB / 5',
  'G >|YGB / B / 2',
  'G &&BYR / &R|GG / 3',
  'R >>BYG / >>BY&GR / 3',
  'G &|YBB / &B&G|GR / 4',
  '&|GY&GY B / &Y|BB / 4',
  '&>RY&GY =G|BR / &Y|>|BRGB / 5',
  '>B&BR Y / >B&R|YY / 5',
  'Y >YG / >|GRG / 2',
  '&B>BY B / |YY / 3',
  'G &>BG=GR / &G>GR / 3',
  'G &GY =|BRG / &Y|BR / 4',
  '>|RGG Y / >|RG&G|YY / 4',
  'B &>GYB / >G&Y|RB / 5',
  '>Y&GB Y / &G&B|YY / 5',
  '>YV Y / >R|YR / 2',
  'B &|GY>BY / >B&B>BY / 3',
  'B &>BY|GR / |YY / 3',
  '=B|YR &R&YG / &>|YRBG / 4',
  'G >B&GR / >B&RG / 4',
  '&>GR>BY &>YG|GR / >B&Y|GR / 5',
  '&|GB>BR &B>YR / &B|GR / 5',
  '>RB R / |B|YR / 2',
  'G &G=YG / Y / 3',
  '&Y=RY B / &B>YR / 3',
  '&>RB=BG &=YG|GY / &>GB|GY / 4',
  'Y &&YG>YG / >Y&GY / 4',
  '>BR B / >B&R&B|GB / 5',
  'B >>RB&RY / >>RB&Y|GB / 5',
  '>BV B / >B>RG / 2',
  'G >GY / >G|RY / 3',
  'G >GB / &B|>GBB / 3',
  '=>GRR &|GRY / &>R>GR|GY / 4',
  '&>VR>BR B / &R|BY / 4',
  '&>BY>RY &>RBB / >R&BY / 5',
  '>|GY&GR B / >|GY&G|BR / 5',
  'Y >YR / >|BRR / 2',
  'B &>YV>BR / |YR / 3',
  'B =>GRB / &B>GR / 3',
  '>R&BY >&BRR / >&BRY / 4',
  'G &>YG&BR / &G|BR / 4',
  '>Y>YG Y / >Y&G&YY / 5',
  'G =Y|YG / &Y|GY / 5',
  'R &=VBG / &RG / 2',
  'B =RY / &B|Y>YR / 3',
  'G =YG / &YG / 3',
  '>G&YR G / >G|RB / 4',
  '>>YGG Y / >>YG>Y&GY / 4',
  '&>GY&RY &&GR=YB / B / 5',
  '>GY &>BY&GB / &Y|GB / 5',
  'R >|RGY / Y / 2',
  'G &R>GY / >G&G>GY / 3',
  '>B&RY B / |GR / 3',
  'G >|GB>GY / >|GB&Y|GB / 4',
  '>B&BR B / &R&B>B&BR / 4',
  'B &&BYG / &Y&B|GG / 5',
  '&Y&YB =>YGY / &B|>Y>YGR / 5',
]
const firstDaily = Date.UTC(2026, 11, 26) / 86400000
const isDaily = (() => {
  const query = new URLSearchParams(location.search)
  return inBuild && query.has('daily') && !query.has('practice')
})()
// Uses the player's own calendar, so a new puzzle arrives at their midnight.
function dayNumber(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  return Math.max(1, day - firstDaily + 1)
}
function dailyPuzzle(day) {
  // January 1, 1970 was a Thursday. Three days earlier was a Monday.
  const line = dailyPool[(day - 1 + firstDaily + 3) % dailyPool.length]
  const [supply, goal, par] = line.split(' / ')
  return {
    title: 'Daily #' + day,
    supply: supply.split(' '),
    goals: [goal],
    par: Number(par),
    level: { 2: 'Warm-up', 3: 'Easy', 4: 'Medium', 5: 'Hard' }[par],
  }
}
const today = dayNumber()
function checkDaily(v) {
  const count = (x) => Number.isSafeInteger(x) && x >= 0 && x <= 100000
  return (
    plain(v) &&
    Object.keys(v).sort().join() === 'best,day,draft,total' &&
    count(v.day) &&
    v.day > 0 &&
    count(v.total) &&
    (v.best === null ||
      (plain(v.best) &&
        Object.keys(v.best).sort().join() === 'parts,wires' &&
        Object.values(v.best).every(count))) &&
    (v.draft === null || checkBuildSave(null, v.draft, dailyPuzzle(v.day)))
  )
}
// The total only ever goes up. Missing a day costs nothing.
function readDaily(day = today) {
  const saved = readSave('braidboard.daily')
  if (!checkDaily(saved)) return { day, draft: null, best: null, total: 0 }
  return saved.day === day ? saved : { day, draft: null, best: null, total: saved.total }
}
function writeDaily(change) {
  saves['braidboard.daily'] = JSON.stringify({ ...readDaily(), ...change })
}
function openDaily() {
  location.href = 'build.html?daily'
}
function dailyText() {
  const { best } = readDaily()
  return `Braidboard #${today} ${'⭐'.repeat(starCount(best.parts, spec.par))} ${best.parts} parts · par ${spec.par}`
}
// Phones have a share sheet. Elsewhere copying is quicker.
const canShare = !!navigator.share && matchMedia('(pointer: coarse)').matches
const shareLabel = canShare ? 'Share' : 'Copy result'
async function shareDaily(button) {
  const text = dailyText()
  if (canShare)
    try {
      return await navigator.share({ text })
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'Copied ✓'
  } catch {
    // Some browsers refuse the clipboard on local files. Offer the text instead.
    const field = document.createElement('input')
    field.readOnly = true
    field.value = text
    field.className = 'shareText'
    field.setAttribute('aria-label', 'Your result, ready to copy')
    button.replaceWith(field)
    field.select()
  }
}
