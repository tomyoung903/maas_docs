import Sector
open Flight Flight.Mem

def bad {α} (m : String) : IO α := throw (IO.userError m)
def nat (s : String) : IO Nat := do
  let some v := s.toNat? | bad "non-natural token"
  return v

def coord (shape : Array Nat) (i : Nat) :=
  #[i%shape[0]!, i/shape[0]!%shape[1]!, i/(shape[0]!*shape[1]!)]

structure Sizes where
  tokens : Nat
  heads : Nat
  splits : Nat
  limit : Nat
  buffers : Array Nat
  deriving Inhabited
def parse (v : List Nat) : IO Sizes := do
  let t::h::s::lim::buffers := v | bad "shape"
  if buffers.length != 7 || t == 0 || t%16 != 0 || h == 0 || s != (t+127)/128 then bad "metadata"
  let d := t*h
  let len := [d*256,d*256,d*256,d*256,d*s*512,d*4,d*s*4]
  for left in buffers, size in len do
    if left%256 != 0 then bad "misaligned"
    for right in buffers do
      if left < right && left+size > right then bad "overlap"
  unless buffers.Nodup do bad "alias"
  return ⟨t,h,s,lim,buffers.toArray⟩

def locate (a : Sizes) (addr : Nat) (size : Nat) : IO (Nat × Nat) := do
  let d := a.tokens*a.heads
  let s := a.splits
  for x in a.buffers, len in [d*256,d*256,d*256,d*256,d*s*512,d*4,d*s*4], i in [:7] do
    if addr ≥ x && addr+size ≤ x+len && addr%size == 0 then return (i,addr-x)
  bad s!"unknown address {addr} width {size}"
/-- Map a complete global access to one expected transfer slot of this
    block. Each slot has one width, one operation, and a unique owner.
    The two layouts of the partial arrays are [split, head, token, dim]
    and [split, head, token]. The final output is token-major. -/
def indexFor (a : Sizes) (merge : Bool) (cta : Array Nat)
    (role off width : Nat) (op : String) : Option Nat := do
  let h := a.heads
  let t := a.tokens
  let x := cta[0]!
  let y := cta[1]!
  let z := cta[2]!
  if !merge then
    if role < 3 then
      guard (op == "cp" && width == 16)
      let first := if role == 0 then x*64 else y*128
      let n := if role == 0 then 64 else 128
      guard (x ≥ 2*y && off/256%h == z)
      let q := off/256/h
      guard (q ≥ first && q < first+n)
      return (q-first)*16+off%256/16
    guard (op == "gs" && (role == 4 || role == 6))
    let pitch := if role == 4 then 512 else 4
    guard (width == if role == 4 then 16 else 4)
    let i := off/pitch
    guard (i/t == y*h+z && i%t ≥ x*64 && i%t < x*64+64)
    return (i%t-x*64)*(pitch/width)+off%pitch/width
  else
    let base := x*4
    if role == 3 then
      guard (op == "gs" && width == 8)
      let i := off/256%h*t+off/256/h
      guard (i ≥ base && i < base+4)
      return (i-base)*32+off%256/8
    if role == 5 then
      guard (op == "gs" && width == 4 && off/4 ≥ base && off/4 < base+4)
      return off/4-base
    guard (op == "gl" && (role == 4 || role == 6))
    let pitch := if role == 4 then 512 else 4
    guard (width == if role == 4 then 16 else 4)
    let i := off/pitch
    let within := i%(h*t)
    guard (within ≥ base && within < base+4)
    return (i/(h*t)*4+within-base)*(pitch/width)+off%pitch/width

def lengths (a : Sizes) (merge : Bool) (x y : Nat) : Array Nat :=
  if merge then #[0,0,0,128,a.splits*128,4,a.splits*4]
  else
    let q := min 64 (a.tokens-x*64)
    let k := min 128 (a.tokens-y*128)
    let active := if x ≥ 2*y then 16 else 0
    #[q*active,k*active,k*active,0,q*32,0,q]

def go (id : Nat) (domain : Domain) (grid block : Array Nat)
    (paths : Array (Array Entry)) (order : Array Nat) (a : Sizes) : IO Unit := do
  let merge := grid[2]! == 1
  let want := if merge then #[a.tokens*a.heads/4,1,1] else #[(a.tokens+63)/64,a.splits,a.heads]
  if block != #[128,1,1] || grid != want then bad "launch geometry"
  let count := grid.foldl Nat.mul 1
  if order.size != count*4 then bad "warp count"
  let mut table : Std.HashMap (Nat × Array Packet) Nat := {}
  let mut rows : Array (Nat × Array Packet) := #[]
  let mut members : Array Nat := #[]
  let mut bytes := Array.replicate 7 0
  let mut shared := 0
  let mut words := 0
  for b in [:count] do
    let c := coord grid b
    let slots := lengths a merge c[0]! c[1]!
    let sum := slots.foldl Nat.add 0
    let starts := (Array.range 7).map fun k => (slots.extract 0 k).foldl Nat.add 0
    let mut seen := ByteArray.mk (Array.replicate sum (0 : UInt8))
    let mut hits := 0
    for w in [:4] do
      let r := order[b*4+w]!
      if r ≥ paths.size then bad "path"
      let path := paths[r]!
      let pts := (Array.range 32).map fun l => #[w*32+l,0,0,c[0]!,c[1]!,c[2]!,l,2^l-1]
      let .ok touched := touchesFor path pts domain | bad s!"address for {id} {b} {w}"
      let mem := path.filter (fun j => isMem j.inst.op)
      if mem.size != touched.size then bad "alignment"
      let mut packets := #[]
      for j in mem, xs in touched do
        let some width := read #[] j.inst.args.head! | bad "width"
        let op := j.inst.op
        let .ok p := packet j xs | bad s!"packet {j.pc}"
        packets := packets.push p
        for t in xs do
          if op == "cp" || op == "sl" || op == "ss" then
            if t.shared < 1024 || t.shared+width > 1024+a.limit then
              bad s!"shared {id} {b} {j.pc} {t.shared} {width} limit {a.limit}"
            shared := shared+width
            if op != "cp" then continue
          let (role,off) ← locate a t.external width
          let some ix := indexFor a merge c role off width op
            | bad s!"unowned {id} {c} {w} pc={j.pc} role={role} off={off} {width} {op}"
          let k := starts[role]!+ix
          if ix ≥ slots[role]! || seen[k]! != 0 then
            bad s!"outside or repeated {id} {b} {w} {j.pc} {role} {off} {ix} cap {slots[role]!}"
          seen := seen.set! k 1
          hits := hits+1
          bytes := bytes.modify role (·+width)
      let key := (r,packets)
      if let some j := table[key]? then members := members.push j
      else
        table := table.insert key rows.size
        members := members.push rows.size
        rows := rows.push key
    if hits != sum || !seen.data.all (· == 1) then
      bad s!"incomplete {id} {c} count {hits} != {sum} {bytes} {slots}"
    words := words + hits
  let size := count*4
  IO.println s!"A {id} {count} {words} {shared} {String.intercalate " " (bytes.toList.map toString)}"
  IO.println s!"M {id} {size} {size} {rows.size}"
  for (path,ps) in rows do
    let nums := ps.toList.map fun u => s!"{u.mask}/{u.sectors}/{u.bankDepth}"
    IO.println s!"T {path} {String.intercalate " " nums}"
  if rows.size > 1 then IO.println ("O " ++ String.intercalate " " (members.toList.map toString))
def main (args : List String) : IO Unit := do
  let [file,roles] := args | bad "pass path and role files"
  let mut params : Std.HashMap Nat Sizes := {}
  for row in (← IO.FS.readFile roles).trimAscii.toString.splitOn "\n" do
    let i::args ← (row.splitOn " ").mapM nat | bad "roles"
    params := params.insert i (← parse args)
  let mut lines := (← IO.FS.readFile file).trimAscii.toString.splitOn "\n"
  let mut n := lines.length
  while n > 0 do
    let "P"::head := lines.head!.splitOn " " | bad "header"
    lines := lines.tail!
    let [id,regular,gx,gy,gz,bx,bt,bz,npaths] ← head.mapM nat | bad "shape"
    let mut paths := #[]
    for _ in [:npaths] do
      let "R"::nr::_ := lines.head!.splitOn " " | bad "route"
      lines := lines.tail!
      let mut path := #[]
      for _ in [:(← nat nr)] do
        let pos::pc::name::tail := lines.head!.splitOn " " | bad "entry"
        lines := lines.tail!
        let guard::cnt::ops ← tail.mapM nat | bad "fields"
        if cnt > ops.length then bad "truncated output"
        let (op,mask) ← match name.splitOn ":" with
          | [s] => pure (s,4294967295)
          | [s,v] => do pure (s,← nat v)
          | _ => bad "masked operation"
        if mask == 0 || mask > 4294967295 then bad "lane mask"
        path := path.push (Entry.mk (← nat pos) (← nat pc) ⟨op,guard,ops.take cnt,ops.drop cnt⟩ mask)
      paths := paths.push path
    let "O"::order := lines.head!.splitOn " " | bad "ordering"
    lines := lines.tail!
    n := lines.length
    let some q := params[id]? | bad "role missing"
    do
      go id (if regular == 0 then .unrestricted else .regular) #[gx,gy,gz] #[bx,bt,bz] paths
        (← order.toArray.mapM nat) q
      (← IO.getStdout).flush
