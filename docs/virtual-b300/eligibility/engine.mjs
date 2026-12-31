// One bit per candidate opcode. No per-program rates or measured durations.
// A slot belongs to a complete CTA and a core represents identical SMs.
export const sourceDigest = '53c8da945507b34e69808f54e1ec7b81a5a281a7ec9318f4bb5734989b860ffc'
const fail = message => { throw new Error(message) }
const guard = (ok, message) => { if (!ok) fail(message) }
const infinity = 0xffffffff
const ns = ticks => Math.floor((ticks * 125 + 253) / 254)
const pipes = 'fp sfu exchange integer conversion uniform control memory tensor'
const kinds = 'alu load store copy shared exit drain barrier'

function compile(list) {
  guard(list.length > 0 && !(list.length % 6), 'Invalid program')
  const ops = []
  for (let j = 0; j < list.length; j += 6) {
    const [pipe, kind, work, size, c, label] = list.slice(j, j + 6)
    const span = Math.max(work, Math.ceil(size / 128))
    const wait = []
    for (let bit = 0; bit < 6; bit++) if (c & (1 << (11 + bit))) wait.push(bit)
    const put = c >> 5 & 7, use = c >> 8 & 7
    guard(pipe < 9 && kind < 8 && (!label || !kind) && work >= 1 && work <= 8 &&
      size % 32 === 0 && size <= 4096 && c < 131072 && put !== 6 && use !== 6, 'Invalid instruction')
    guard((pipe === 7) === (kind >= 1 && kind <= 4) && (pipe === 7) === (!!size || kind === 3), 'Wrong route')
    guard(label <= 15 || label === 255, 'Unknown permission')
    ops.push({pipe, kind, label, put, use, wait, span, spacing: Math.max(1, c & 15),
      allow: label === 255 ? 32768 : label ? (1 << (label - 1)) : 0,
      amount: kind === 4 ? 0 : size,
      index: [0, 1, 2, 3].map(i => pipe === 8 ? 33 + i : pipe === 7 ? 32 : 8 * i + pipe)})
  }
  guard(ops[ops.length - 1].kind === 5, 'Missing exit')
  return ops
}
export function prepare(data) {
  guard(data.code === 1 && data.bus === 'B 148 2032000 7680 3996000' &&
    data.units.join(' ') === pipes && data.kinds.join(' ') === kinds &&
    data.ops.length === 15 && data.waves.length === 1997 && Object.keys(data.launch).length === 2153, 'Wrong program format')
  const programs = data.programs.map(compile)
  const waves = data.waves.map(([per, count, ids, groups, mask]) => {
    let events = 0, blocks = 0, devices = 0, demand = 0, arrivals = 0, issues = 0
    const cores = groups.map(([copies, ...assigned]) => {
      guard(copies > 0 && per > 0 && per <= 32 && assigned.length <= 64 &&
        assigned.length && assigned.length % per === 0, 'Invalid CTA')
      blocks += copies * (assigned.length / per)
      devices += copies
      const paths = assigned.map(i => {
        const code = programs[ids[i]]
        events += code.length
        issues += code.length * copies
        for (const op of code) {
          demand += op.amount * copies
          if (op.kind === 7) arrivals += copies
        }
        return code
      })
      return {paths, copies}
    })
    guard(blocks === count && devices <= 148 && events && mask < 32768, 'Invalid cohort')
    return {per, count, mask, cores, events, demand, arrivals, issues}
  })
  return {waves, ops: data.ops, launch: data.launch}
}

function start({paths, copies}, per) {
  const ctas = Array.from({length: paths.length / per}, () =>
    ({remaining: per, release: 0, present: 0, copy: 0}))
  const warps = paths.map((path, i) => ({
    path, port: i % 4, block: Math.floor(i / per), pc: 0, age: 0, ready: 0,
    pending: false, dependency: new Uint32Array(8)
  }))
  return {warps, copies, ctas, ports: new Uint32Array(4), busy: new Uint32Array(37),
    tick: infinity, age: infinity, winner: -1}
}

function choose(core, time, permissions) {
  let tick = infinity, age = infinity, winner = -1
  const warps = core.warps
  for (let i = 0; i < warps.length; i++) {
    const w = warps[i]
    if (w.pc === w.path.length || w.ready > tick) continue
    const op = w.path[w.pc], port = w.port, slot = core.ctas[w.block]
    const mayPass = (permissions & op.allow) !== 0
    if (w.pending && !mayPass) continue
    const t = Math.max(time, w.ready, core.ports[port], core.busy[op.index[port]],
      mayPass ? 0 : slot.release, op.kind === 6 ? slot.copy : 0)
    if (t < tick || (t === tick && w.age < age)) {
      tick = t
      age = w.age
      winner = i
    }
  }
  core.tick = tick
  core.winner = winner
  core.age = age
}

export function replay(wave, stream, flags, trace = false) {
  guard(Number.isInteger(flags) && flags >= 0 && flags < 32768, 'Expected a 15-bit policy')
  const {per, events} = wave, permissions = flags | 32768
  const cores = wave.cores.map(group => start(group, per))
  const journal = trace ? new Uint32Array(events * 8) : null
  let tick = 0, end = 0, line = 0, issues = 0, bytes = 0, bars = 0, early = 0, example = null
  for (const c of cores) choose(c, 0, permissions)
  for (let n = 0; n < events; n++) {
    let key = 0
    for (let j = 1; j < cores.length; j++) {
      const a = cores[j], b = cores[key]
      if (a.tick < b.tick || (a.tick === b.tick && a.age < b.age)) key = j
    }
    const c = cores[key], i = c.winner
    guard(i >= 0 && c.tick >= tick && c.tick < 1000000000, 'Invalid grant or stalled CTA')
    tick = c.tick
    const w = c.warps[i], s = c.ctas[w.block], op = w.path[w.pc++], port = w.port
    const passed = w.pending || tick < s.release
    if (passed) {
      guard(!!(permissions & op.allow), 'Unpermitted pass')
      early += c.copies
      if (!example) example = {tick, warp: i, core: key, bit: op.label - 1, slot: w.block,
        present: s.present || per, per, step: w.pc - 1, copies: c.copies}
    }
    const local = tick + op.span
    let done = local
    c.ports[port] = tick + 1
    c.busy[op.index[port]] = local
    if (op.amount) {
      const request = op.amount * c.copies
      bytes += request
      if (stream) {
        // The nominal bus transfers 479520 bytes in 127 SM ticks.
        line = Math.max(line, tick * 479520) + request * 127
        done = Math.max(done, Math.floor((line + 479519) / 479520))
      }
    }
    if (op.kind === 3) s.copy = Math.max(done, s.copy)
    w.dependency[op.put] = Math.max(w.dependency[op.put], done)
    w.dependency[op.use] = Math.max(w.dependency[op.use], local)
    w.age = tick + 1
    w.ready = tick + op.spacing
    if (w.pc === w.path.length) {
      guard(op.kind === 5 && !w.pending, 'Invalid exit')
      s.remaining--
    } else {
      for (const bit of w.path[w.pc].wait) w.ready = Math.max(w.ready, w.dependency[bit])
    }
    end = Math.max(done, end)
    if (journal) {
      const offset = n * 8
      journal[offset] = tick
      journal[offset + 1] = key * 64 + i
      journal[offset + 2] = w.path.length - w.pc
      journal[offset + 3] = done
      journal[offset + 4] = local
      journal[offset + 5] = w.ready
      journal[offset + 6] = c.copies
      journal[offset + 7] = Number(passed) + 2 * Number(op.kind === 7)
    }
    if (op.kind === 7) {
      guard(!w.pending && tick >= s.release, 'Repeated arrival')
      w.pending = true
      bars += c.copies
      if (++s.present === per) {
        s.present = 0
        s.release = tick + 1
        for (let a = w.block * per; a < (w.block + 1) * per; a++) {
          guard(c.warps[a].pending, 'Missing arrival')
          c.warps[a].pending = false
        }
      }
    }
    issues += c.copies
    choose(c, tick, permissions)
  }
  guard(cores.every(c => c.winner < 0 && c.ctas.every(s => !s.remaining && !s.present && s.copy <= end)), 'Incomplete block')
  guard(issues === wave.issues && bars === wave.arrivals && bytes === wave.demand &&
    end > tick && Number.isSafeInteger(line + 479519), 'Conservation failure')
  return {issues, bytes, bars, events, early, ticks: end, tail: end - tick - 1, ns: ns(end), journal, example}
}
export function launch(machine, job, stream, flags) {
  const waves = machine.launch[job]
  guard(waves?.length > 0, 'Unknown launch')
  const cache = new Map(), totals = {ticks: 0, issues: 0, bars: 0, bytes: 0, early: 0, events: 0, tail: 0}
  let example = null
  for (const [i, id] of waves.entries()) {
    if (!cache.has(id)) cache.set(id, replay(machine.waves[id], stream, flags))
    const q = cache.get(id)
    if (!example && q.example) example = {...q.example, wave: i, launchTick: totals.ticks + q.example.tick}
    for (const k of Object.keys(totals)) totals[k] += q[k]
  }
  return {...totals, example, waves: waves.length, ns: ns(totals.ticks)}
}

export function firstChange(a, b) {
  guard(a && b && a.length === b.length && a.length % 8 === 0, 'Mismatched grant logs')
  let j = 0
  while (j < a.length && a[j] === b[j]) j++
  if (j === a.length) return null
  const i = j - j % 8
  return [i / 8, Array.from(a.subarray(i, i + 8)), Array.from(b.subarray(i, i + 8))]
}
export function divergence(machine, job, stream, x, y) {
  let elapsed = 0, grants = 0, sequence = 0
  const equal = new Map()
  for (const id of machine.launch[job]) {
    if (!equal.has(id)) {
      const wave = machine.waves[id], a = replay(wave, stream, x, true), b = replay(wave, stream, y, true)
      const diff = firstChange(a.journal, b.journal)
      if (diff) return {wave: sequence, elapsed, grant: grants + diff[0], a: diff[1], b: diff[2]}
      equal.set(id, {ticks: a.ticks, count: a.events})
    }
    elapsed += equal.get(id).ticks
    grants += equal.get(id).count
    sequence++
  }
  return null
}
