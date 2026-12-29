// Fewest parts for each Build board. An exhaustive search over the signals inside
// each puzzle found nothing smaller. A build using some other signal could still
// beat par. tools/check.js rechecks these.
const pars = [
  3, 2, 3, 2, 3, 2, 2, 3, 5, 1, 3, 3, 3, 3, 1, 3, 1, 5, 2, 3, 2, 3, 2, 7, 3, 13, 2, 5,
  4, 3, 5, 5, 8, 8, 7, 5, 5, 7, 7, 9, 4, 5, 5, 5, 5, 6, 6, 4, 4, 6, 6, 6, 2, 3, 5, 6, 6,
  7, 8, 8, 8, 8, 9, 8, 8, 9, 10, 11, 11, 13,
]
// Boards that offer violet hardware but can be lit without it, and the fewest
// parts that takes. Any violet-free build there earns a gem.
const gemPars = {
  47: 6,
  48: 6,
  50: 7,
  51: 7,
  52: 8,
  53: 8,
  54: 9,
  64: 8,
  66: 10,
}
// The vault opens once this many gems are found.
const vaultRule = { from: 63, gems: 5 }
// The parts of one build at par. Players can ask to see them.
const kits = [
  'Braider, 2 Driver',
  '2 Driver',
  'Braider, 2 Driver',
  'Braider, Unbraider',
  '2 Driver, Unbraider',
  'Braider, Driver',
  '2 Braider',
  '2 Braider, Unbraider',
  '2 Braider, 2 Driver, Unbraider',
  'Driver',
  'Braider, Driver, Unbraider',
  'Forge, 2 Driver',
  'Forge, Braider, Unbraider',
  '2 Forge, Driver',
  'Flux L',
  'Braider, Flux R, Flux L',
  'Switchboard',
  'Switchboard, 2 Forge, Flux R, Flux L',
  'Reactor, Driver',
  'Forge, 2 Driver',
  'Forge, Driver',
  'Braider, Coupler, Driver',
  'Coupler, Release',
  'Switchboard, 2 Forge, Flux L, 2 Braider, Flux R',
  'Forge, Switchboard, Unbraider',
  'Coupler, 5 Forge, Braider, 2 Driver, Flux L, Flux R, Switchboard, Unbraider',
  'Switchboard, Oracle',
  '3 Driver, Rebound, Forge',
  'Braider, Unbraider, Driver, Thaw',
  'Switchboard, Driver, Breaker',
  '3 Driver, Forklift, Forge',
  '2 Driver, Encore, Forge, Reactor',
  '3 Driver, Thaw, 2 Forge, Flux R, Flux L',
  'Switchboard, Driver, Forklift, 3 Forge, Flux R, Flux L',
  '2 Driver, Rebound, 2 Forge, Flux R, Flux L',
  'Coupler, 2 Forge, Driver, Thaw',
  '2 Driver, Breaker, Forge, Unbraider',
  '2 Driver, Encore, 2 Forge, Flux R, Flux L',
  '3 Forge, Switchboard, Oracle, Reactor, Driver',
  'Coupler, Forklift, 4 Forge, Switchboard, Reactor, Driver',
  'Braider, 2 Driver, Thaw',
  '3 Driver, Rebound, Forge',
  '2 Driver, Thaw, Forge, Braider',
  '2 Forge, 3 Driver',
  '2 Driver, Encore, Forge, Flux L',
  '3 Driver, Breaker, Forge, Unbraider',
  '2 Driver, Forklift, 2 Forge, Braider',
  'Forge, 2 Driver, Thaw',
  'Forge, 2 Driver, Rebound',
  '2 Forge, 2 Driver, Flux R, Flux L',
  '2 Driver, Thaw, 2 Forge, Switchboard',
  'Reactor, 3 Driver, Release, Encore',
  'Driver, Oracle',
  'Forge, Driver, Thaw',
  'Coupler, Thaw, 2 Forge, Driver',
  '3 Driver, Rebound, Forge, Reactor',
  '2 Forge, 3 Driver, Thaw',
  '2 Driver, Breaker, 2 Forge, Switchboard, Unbraider',
  'Switchboard, Unbraider, 2 Forge, Flux L, 2 Braider, Flux R',
  '3 Driver, Rebound, 2 Forge, Flux R, Flux L',
  '2 Driver, Rebound, 3 Forge, Flux R, Flux L',
  '3 Driver, Thaw, 3 Forge, Braider',
  'Braider, 3 Driver, Rebound, 3 Forge, Reactor',
  '3 Forge, 2 Driver, Flux L, Reactor, Flux R',
  '4 Forge, 3 Driver, Reactor',
  '2 Switchboard, Unbraider, 3 Forge, Flux L, Flux R, Braider',
  'Coupler, 4 Forge, 4 Driver, Release',
  'Coupler, 5 Forge, 3 Driver, Braider, Unbraider',
  '2 Switchboard, 4 Forge, 2 Flux L, 3 Flux R',
  'Coupler, 5 Forge, Braider, 2 Driver, Flux L, Flux R, Switchboard, Unbraider',
]
// Three stars at par or better, two for a near miss, one for any working build.
function starCount(parts, par) {
  if (parts <= par) return 3
  return parts <= par + Math.max(1, Math.round(par * 0.3)) ? 2 : 1
}
const starText = (k) => '★'.repeat(k) + '☆'.repeat(3 - k)
const starMarkup = (k) =>
  `<span class="stars" role="img" aria-label="${k} of 3 stars">${starText(k)}</span>`
