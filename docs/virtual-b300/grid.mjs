// Anonymous per-wave tick counts are outputs of Fabric.lean. A zero-entry
// prefix means an empty tail costs nothing. There is no timing input.
export const maxTiles = 2097151
export const modes = ['stream', 'local']
export function prepare(model) {
  const {sm, clock, ticks, spec} = model
  if (!(Number.isSafeInteger(sm) && sm > 0 && Number.isSafeInteger(clock) && clock > 0 &&
    spec.length === 4 && ticks.length === spec.length)) throw Error('Invalid device')
  spec.forEach(({cap, issues, sectors}, i) => {
    if (![cap, issues, sectors].every(n => Number.isSafeInteger(n) && n > 0) || cap % sm)
      throw Error('Invalid program')
    for (const mode of modes) {
      const ns = ticks[i][mode]
      if (ns.length !== cap + 1 || ns[0] !== 0 ||
          ns.some((n, j) => !Number.isSafeInteger(n) || n * sm * 4 < j * issues)) throw Error('Incomplete wave table')
    }
  })
  return model
}
export function predict(model, i, n, mode) {
  if (!modes.includes(mode) || !Number.isInteger(i) || !model.spec[i]) throw Error('Unknown program or memory rule')
  if (!Number.isInteger(n) || n < 1 || n > maxTiles) throw Error('Enter 1 to 2,097,151 whole tiles.')
  const {cap, issues, sectors} = model.spec[i]
  const full = Math.floor(n / cap), rest = n % cap
  const row = model.ticks[i][mode]
  const ticks = full * row[cap] + row[rest]
  const scaled = ticks * 1e6 + model.clock - 1
  if (!Number.isSafeInteger(scaled)) throw Error('Time overflows')
  return {i, mode, n, cap, full, rest, ticks, waves: full + Number(rest > 0), instructions: issues * n,
    values: 1024 * n, bytes: 32 * sectors * n, ns: Math.floor(scaled / model.clock)}
}
