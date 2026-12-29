// Fewest parts for each Build board. An exhaustive search over the signals inside
// each puzzle found nothing smaller. A build using some other signal could still
// beat par. tools/check.js rechecks these.
const pars = [
  3, 2, 3, 2, 3, 2, 2, 3, 5, 1, 3, 3, 3, 3, 1, 3, 1, 5, 2, 3, 2, 3, 2, 7, 3, 13, 2, 5, 4, 3, 5,
  5, 8, 8, 7, 5, 5, 7, 7, 9,
]
// Three stars at par or better, two for a near miss, one for any working build.
function starCount(parts, par) {
  if (parts <= par) return 3
  return parts <= par + Math.max(1, Math.round(par * 0.3)) ? 2 : 1
}
const starText = (k) => '★'.repeat(k) + '☆'.repeat(3 - k)
const starMarkup = (k) =>
  `<span class="stars" role="img" aria-label="${k} of 3 stars">${starText(k)}</span>`
