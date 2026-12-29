// Teaching text follows the live source and socket, including recolored solo boards.
const partPurpose = {
  Braider: 'The next cable needs two cores traveling together.',
  Unbraider: 'Open the braid so you can route each core separately.',
  Driver: 'A cartridge needs a Driver to run its route.',
  Forge: 'Borrow a Test feed to build a route you can seal and reuse.',
  'Flux L': 'The left channel is available. The other side only needs a label.',
  'Flux R': 'The right channel is available. The other side only needs a label.',
  Switchboard: 'Either channel could light up. Both routes must reach the same signal.',
  Reactor: 'A Reactor turns the hollow Void ring into the signal you choose.',
  Coupler: 'Wrap the outward and return routes in one two-way case.',
  Release: 'Open the two-way case to use just one direction.',
  Oracle: 'Prepare a choice between a core and its blocker.',
  Thaw: 'Two blockers hide the original signal. Thaw can uncover it.',
  Forklift: 'Turn a one-way route into a choice of a blocker or its destination.',
  Breaker: 'The two blocked channels tell Breaker which choices to offer.',
  Rebound: 'Rebound recovers the starting core from a route that loops back.',
  Encore: 'A route from a blocker to its own core lets Encore recover that core.',
}
function wirePurpose(from, toPin, partsList, links, landing) {
  const src = partsList[parseInt(from)],
    dst = partsList[parseInt(toPin)]
  const name = machineName(dst),
    s = machineName(src),
    j = Number(String(toPin).split('.')[1] || 0)
  if (!landing) {
    if (Object.values(links).includes(String(from)))
      return 'This output can feed another socket without losing its first wire.'
    if (s === 'Test')
      return 'This borrowed feed is usable until its matching Forge seals the route.'
    if (s === 'Unbraider')
      return String(from).endsWith('.1')
        ? 'The second output carries the original right core.'
        : 'The first output carries the original left core.'
    if (s === 'Release')
      return String(from).endsWith('.1')
        ? 'The second cartridge runs the return trip.'
        : 'Pick the cartridge that runs in the direction you need.'
    if (s === 'Forge') return 'The sealed route now travels as a single cartridge.'
    if (s === 'Driver')
      return 'The Driver has run its cartridge. Its result is ready to travel.'
    if (s === 'Braider') return 'Both cores now travel together in the order you wired them.'
    if (partPurpose[s]) return partPurpose[s]
    if (name === 'Braider')
      return j
        ? 'This signal matches the second core of the pair.'
        : 'Start with the signal that belongs on the left of the pair.'
    if (name === 'Unbraider') return 'The core you need is still inside this cable.'
    if (name === 'Reactor') return 'The hollow ring is the feed the Reactor needs.'
    if (name === 'Driver' && j)
      return 'This signal matches the starting side of the loaded route.'
    if (name === 'Relay') return 'This Relay can change the starting color into one you need.'
    if (name === 'Receiver')
      return 'This signal already matches the target. No extra parts are needed.'
    if (name === 'Driver' && !j)
      return 'This cartridge shows which feed goes in and what will come out.'
    if (name === 'Forge')
      return 'This permanent supply works even when you leave the Test unused.'
  }
  switch (name) {
    case 'Receiver':
      return 'The whole picture matches, so this wire can light the Receiver.'
    case 'Braider':
      return j
        ? 'The second socket puts this core on the right.'
        : 'The first socket puts this core on the left.'
    case 'Unbraider':
      return 'The braid opens here. Each core gets its own output.'
    case 'Relay':
      return 'The incoming mark matches the Relay’s starting mark.'
    case 'Driver':
      return j
        ? 'This feed matches the loaded cartridge, so the route can run.'
        : 'Load the route first so the Driver knows which feed to accept.'
    case 'Forge':
      return src.id === dst.bind && s === 'Test'
        ? 'Returning the Test unchanged makes a route that passes its input through.'
        : 'This becomes the result of the route. The matching Test is sealed inside.'
    case 'Flux L':
    case 'Flux R':
      return 'One live channel is enough to carry the whole choice.'
    case 'Switchboard':
      return [
        'This cable carries the two possible channels.',
        'This route handles the left channel.',
        'This route gives the right channel the same destination.',
      ][j]
    case 'Coupler':
      return j
        ? 'The return route completes the round trip.'
        : 'This first cartridge sets the outward direction.'
    case 'Release':
      return 'The two directions can now travel as separate cartridges.'
    case 'Reactor':
      return 'Only the hollow Void ring can power this conversion.'
    default:
      return 'Match the incoming signal to the picture on this socket.'
  }
}
function fieldPurpose(name, role) {
  return (
    {
      'Test feed': 'This sets the starting signal the Forge will lend you.',
      Output: 'Choose what should come out when Void powers the Reactor.',
      'Left core': 'This core will sit on the left inside the braid.',
      'Right core': 'This core completes the right side of the braid.',
      'Left option': 'This names the left channel, even if only the right one is live.',
      'Right option': 'This names the right channel, even if only the left one is live.',
      Accepts: 'This is the feed the cartridge will need.',
      Produces: 'This is the signal the route will deliver.',
      'First end': 'This sets one end of the two-way route.',
      'Second end': 'This sets the other end of the return trip.',
      'Signal A': 'Every A slot uses this same picture.',
      'Signal B': 'Every B slot shares this second picture.',
    }[role] || partPurpose[name]
  )
}
function lessonReason(plan) {
  if (!plan.solo) return plan.reason
  // The solo variant rotates the four core colors. Case and socket colors stay fixed.
  const names = { coral: 'blue', blue: 'mint', mint: 'gold', gold: 'coral' }
  return plan.reason
    .replace('vertical blue mark', 'blue mark')
    .replace(/\b(coral|blue|mint|gold)\b(?! chevron)/gi, (word) => {
      const c = names[word.toLowerCase()]
      return word[0] === word[0].toUpperCase() ? c[0].toUpperCase() + c.slice(1) : c
    })
}
