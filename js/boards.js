// A board to wire: the parts are placed and the answer is known. Boards 1 to 9
// adapt to what you plug in, so they keep a simple layout and a wire list.
function foundation(title, tip, layout, answer, given = 0) {
  catalog.push({ title, tip, layout, answer, given, laws: [] })
}
// A board without a given solution. The text reads: supplies / goals.
// offer lists the violet hardware in its tray, from none to all six.
function puzzle(title, tip, text, offer = '') {
  const [supply, goals] = text.split('/')
  const list = (s) => s.split(' ').filter(Boolean)
  catalog.push({ title, tip, supply: list(supply), goals: list(goals), laws: list(offer) })
}
// Foundations
foundation(
  'First contact',
  'Connect gold to LEFT and mint to RIGHT.',
  'R B / RY BG / + / YG',
  '0>2 1>3 2>4 3>4.1 4>5',
  2,
)
puzzle(
  'Relay race',
  'Turn coral into mint using the right Relays.',
  'R >RB >RY >YG / G',
)
puzzle(
  'Double duty',
  'Draw two wires from the same Source.',
  'B >BR >BY / &YR',
)
foundation(
  'Crossed wires',
  'Unbraid the cable and reverse its cores.',
  'RB / - / + / BR',
  '0>1 1.1>2 1>2.1 2>3',
)
puzzle(
  'Split shift',
  'Light both Receivers. LEFT carries the left core.',
  '&YG >GB >YR / B R',
)
puzzle(
  'Encore',
  'Reuse a Relay output to fill both slots.',
  'G >GB >GR / &BB',
)
puzzle(
  'Inside job',
  'Build the inner braid first. Keep the sheath intact.',
  'R B G / &R&BG',
)
puzzle(
  'Mirror image',
  'Swap the cores of the coral and blue pair. The other pair is ready to join.',
  '&RB &GY / &&GY&BR',
)
puzzle(
  'Two of a kind',
  'Power both Receivers with a shared signal.',
  '&RB >RG >BY / &YG &GG',
)
// Cartridges
board(
  'Plug and play',
  'Driver takes a cartridge first, then its matching signal.',
  ({ src, drive }) => drive(src(to(R, B)), src(R)),
)
puzzle(
  'Pocket change',
  'Split the supply. Run its cartridge and keep the original coral.',
  '&>RBR / &BR',
)
board(
  'Made to order',
  'Test A is temporary. Seal its result in Forge A.',
  ({ test, forge, drive, src }) => {
    let x = test(R)
    return forge(x, drive(src(to(B, G)), drive(src(to(R, B)), x)))
  },
)
puzzle(
  'Twist and seal',
  'Unbraid the test cable. Return the cores in reverse order.',
  '/ >&BY&YB',
)
puzzle(
  'Russian dolls',
  'Make a cartridge that builds a second cartridge. Seal B first.',
  '/ >R>>RGG',
)
// Flux
board(
  'In a flux',
  'Flux L carries the left option. Send its whole casing to the Receiver.',
  ({ src, pack }) => pack(src(R), B),
)
puzzle(
  'Other channel',
  'Flux R loads the right channel. Braid the two casings.',
  'B / &|GB|BR',
)
board(
  'Either way',
  'Switchboard takes Flux, left cartridge, then right cartridge. Both must land on mint.',
  ({ src, route }) => route(src(flux(R, B)), src(to(R, G)), src(to(B, G))),
)
puzzle(
  'Channel swap',
  'Build both routes. Each must deliver the same reversed Flux.',
  '|RB / |BR',
)
// Void & Couplers
board(
  'Warranty void',
  'Feed a matching signal to the Nullifier. Use the Void to power the Reactor.',
  ({ nullify, src, react }) => react(nullify(src(no(Y)), src(Y)), and(G, B)),
)
puzzle(
  'Back pressure',
  'Use the blue Nullifier to manufacture a coral Nullifier.',
  '>BV >RB / >RV',
)
puzzle(
  'Deep freeze',
  'Test a coral Nullifier against a real coral feed. Seal the Void.',
  'R / >>RVV',
)
board(
  'Two-way traffic',
  'Couple the two opposing cartridges. Then run the reverse one again to turn blue into coral.',
  ({ src, couple, drive, braid }) => {
    let ahead = src(to(R, B)),
      back = src(to(B, R))
    return braid(couple(ahead, back), drive(back, src(B)))
  },
)
board(
  'Round trip',
  'Release both directions and rebuild the Coupler in reverse.',
  ({ src, couple, open }) => {
    let [a, b] = open(src(iff(and(R, B), Y)))
    return couple(b, a)
  },
)
// Interlocks
puzzle(
  'Split decision',
  'Send a shared gold feed down both routes. Preserve the channel order.',
  'Y |RB / |&YR&YB',
)
puzzle(
  'No dead ends',
  'Combine two Nullifiers into one that accepts a whole Flux.',
  '&>RV>GV / >|RGV',
)
puzzle(
  'Failsafe',
  'Build both halves of the safety interlock. A blocked Flux blocks either channel.',
  '/ =>|RBV&>RV>BV',
)
// Meet the violet hardware. One device per board.
board(
  'The Oracle',
  'Oracle supplies coral or its Nullifier. Route both possibilities to mint.',
  ({ oracle, route, src }) => route(oracle(R), src(to(R, G)), src(to(no(R), G))),
)
board(
  'Spring loaded',
  'Rebound needs a cartridge that turns a coral-to-blue cartridge into coral. Build it.',
  ({ rebound, src, test, forge, drive }) => {
    let f = test(to(R, B))
    return drive(rebound(R, B), forge(f, drive(src(to(Y, R)), drive(src(to(to(R, B), Y)), f))))
  },
)
board(
  'Cold storage',
  'Thaw the entire frozen braid, then reverse the cores.',
  ({ thaw, src, split, drive, braid }) => {
    let [a, b] = split(drive(thaw(and(Y, G)), src(no(no(and(Y, G))))))
    return braid(b, a)
  },
)
board(
  'Circuit breaker',
  'Breaker delivers Flux from a blocked pair of Nullifiers. Handle both channels.',
  ({ breaker, src, drive, route }) =>
    route(drive(breaker(R, B), src(no(and(no(R), no(B))))), src(to(R, Y)), src(to(B, Y))),
)
board(
  'Forklift',
  'Forge a through-route. Forklift turns it into a choice of two supplies.',
  ({ forklift, src, test, drive, forge }) => {
    let a = test(R)
    return drive(forklift(R, G), forge(a, drive(src(to(B, G)), drive(src(to(R, B)), a))))
  },
)
board(
  'Second wind',
  'Use Encore to recover coral from a double freeze. Forge the missing cartridge.',
  ({ nullify, src, test, forge, drive, react, encore }) => {
    let a = test(no(R))
    return drive(encore(R), forge(a, react(nullify(src(no(no(R))), a), R)))
  },
)
// Rebuild one device from another.
puzzle(
  'Black ice',
  'Build a double freeze for the entire choice, then use Thaw. No permanent Sources.',
  '/ |R>RV',
  'Thaw',
)
puzzle(
  'Zero inventory',
  'Run an identity cartridge through Forklift. Swap its channels without a Source.',
  '/ |B>BV',
  'Forklift',
)
puzzle(
  'Escape velocity',
  'Make the Oracle’s output using Rebound alone. Test a Nullifier for the entire choice.',
  '/ |G>GV',
  'Rebound',
)
puzzle(
  'Last light',
  'Link a signal and its double freeze in both directions. Only one direction needs violet help.',
  '/ =Y>>YVV',
  'Thaw Rebound Encore',
)
puzzle(
  'Emergency stop',
  'To power Breaker, show that blocking both channels creates a Void. Start with the Test cable.',
  '/ |Y>YV',
  'Breaker',
)
puzzle(
  'Standing ovation',
  'Ask Encore for a whole choice. Produce it from a temporary block on both options.',
  '/ |R>RV',
  'Encore',
)
puzzle(
  'Defrost cycle',
  'Rebuild Thaw with Oracle. One channel passes through. The other needs a Reactor.',
  '/ >>>BVVB',
  'Oracle',
)
puzzle(
  'Closed loop',
  'Link a Relay and a Flux in both directions. One of these devices already runs one way.',
  '/ =>RB|>RVB',
  'Forklift Oracle',
)
// Two or three devices. Pick the right one.
puzzle(
  'Second opinion',
  'A double block on coral is almost coral. Which device removes both blocks at once?',
  '>>RVV >RB / &BR',
  'Oracle Thaw',
)
puzzle(
  'Boomerang',
  'The first Source trades a mint-to-gold Relay for gold. That is half of a loop that ends in mint.',
  '>>GYY >YG / G',
  'Rebound Oracle',
)
puzzle(
  'Loose change',
  'The block covers a pair, and you already own one half of that pair.',
  '>&>BVGV G / B',
  'Thaw Oracle Forklift',
)
puzzle(
  'Dead reckoning',
  'The goal is a block, so borrow coral first. Then borrow the whole Relay to satisfy the double block.',
  '>>>RYVV >YV / >RV',
)
puzzle(
  'Loaded question',
  'One half of the dashed case can be borrowed. Look for a device that lets you assume the block you need.',
  '>|>YVRY / Y',
  'Breaker Oracle Encore',
)
puzzle(
  'Plan B',
  'One device is made for this: two blocked options in, a choice out.',
  '>>RVG / |RG',
  'Thaw Breaker Forklift',
)
puzzle(
  'One must give',
  'Turn the block into a Relay first. Then find the device that turns a Relay into a choice.',
  '>&BYV / |>BV>YV',
  'Oracle Forklift Encore',
)
// Violet is offered but never required. A gem waits for a violet-free build.
puzzle(
  'Double glazing',
  'The signal you borrow has two blocks on it. You can remove them or work around them.',
  '>R>BV / >>>RVV>BV',
  'Oracle Thaw',
)
puzzle(
  'Echo chamber',
  'The goal is a double block, so a block on mint is yours to borrow.',
  '>>GBG / >>GVV',
  'Thaw Rebound',
)
puzzle(
  'Heads or tails',
  'You will load the dashed case twice. Start with the right side and build the left side from inside it.',
  '/ >>|Y>YRRR',
)
puzzle(
  'Cold trail',
  'Plan for both channels. In the coral one, three blocks work just like one.',
  '|RG >>>RVVV / G',
  'Forklift Thaw Breaker',
)
puzzle(
  'Paradox engine',
  'The Coupler says blue and its own block are the same thing. Release it and make them collide.',
  '=B>BV / Y',
  'Encore',
)
puzzle(
  'Foregone conclusion',
  'The Source accepts a choice that is always true. One device simply hands it over. Can you build a stand-in?',
  '>|R>RV>GV / >GV',
  'Encore Oracle Breaker',
)
puzzle(
  'Thin ice',
  'The outer block falls to the very rule written inside it. One device is that rule.',
  '/ >>>>>YVVYVV',
  'Oracle Thaw Forklift',
)
puzzle(
  'Triple lock',
  'Take the two directions one at a time. One adds blocks and the other removes them.',
  '/ =>>>BVVV>BV',
  'Encore Thaw Oracle',
)
// A crowded shelf.
puzzle(
  'Process of elimination',
  'If gold is blocked, so is anything that would make gold.',
  '>>RGY >YV / R',
  'Oracle Thaw Rebound Encore',
)
puzzle(
  'Reverse gear',
  'Borrow coral, then borrow a block on blue. The Source makes them collide.',
  '>>BV>RV / >RB',
  'Oracle Thaw Rebound Encore Breaker Forklift',
)
puzzle(
  'Cold comfort',
  'Mint is the easy channel. The other one is frozen twice.',
  '|G>>RVV / |RG',
  'Oracle Thaw Encore Breaker',
)
puzzle(
  'Fair shares',
  'Open the braid first. Both channels share the gold.',
  '&Y|RB / |&YR&YB',
)
puzzle(
  'Leverage',
  'You may need to load the same choice twice, once inside the other.',
  '>>BRG / |BG',
  'Oracle Rebound Encore',
)
puzzle(
  'Pecking order',
  'One of these two Relays always exists. Use the attempt at one to build the other.',
  '/ |>GR>RG',
  'Thaw Rebound Encore Breaker',
)
puzzle(
  'Buried treasure',
  'Borrow a block on each half, one at a time. Either one lets you build the forbidden Relay.',
  '>>R>YVV / &RY',
  'Oracle Thaw Encore',
)
puzzle(
  'Caught red-handed',
  'Both halves come from the same block. Build the Relay it forbids in two different ways.',
  '>>RBV / &R>BV',
  'Thaw Rebound',
)
// The vault. Mostly pure logic.
puzzle(
  'No comment',
  'A block on the whole choice can be used more than once.',
  '/ >>|>YB>BYVV',
)
puzzle(
  'Pure spring',
  'Violet is on offer here. Check that it saves you anything before you reach for it.',
  '/ >>>>>RGRRVV',
  'Oracle Thaw Forklift',
)
puzzle(
  'Common ground',
  'Open the braid, then route one choice inside the other.',
  '&|RB|RY / |R&BY',
)
puzzle(
  'Photo negative',
  'Release the link once and use both directions.',
  '=GB / =>GV>BV',
  'Thaw Encore',
)
puzzle(
  'Curry favour',
  'One direction opens a braid and the other builds one. Nest your Forges.',
  '/ =>&RBG>R>BG',
)
puzzle(
  'Musical chairs',
  'Route a choice inside a choice. Every channel has to be loaded again in its new place.',
  '||RGY / |R|GY',
)
puzzle(
  'Grand unified',
  'Each direction is a puzzle you have already met. Take them one at a time.',
  '/ =>|BYR&>BR>YR',
)
