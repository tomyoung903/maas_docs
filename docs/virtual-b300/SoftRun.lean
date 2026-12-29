import Sector
import Choice
open Flight Flight.Mem

def bad {α} (m : String) : IO α := throw (IO.userError m)
def nat (s : String) : IO Nat := do
  let some v := s.toNat? | bad "non-natural token"
  return v

/- Independent reference derived from the two FlashInfer cluster layouts.
The dynamic instruction paths include predicated instructions. For warp
uniform barrier init the .EXCH fields are identical across the warp.
We check each lane's operands and count one uniform state transition. -/
structure Ref where
  pc : Nat
  kind : String
  width : Nat
  count : Nat
  addr : Nat → Nat × Nat
  tag : String

def layout (k row cols w rank x y : Nat) : Array Ref := Id.run do
  let p := k == 2
  let home := rank*2^24+1024
  let offset := rank*2048 + w*256
  let active := offset < cols
  let g := fun lane => (row*cols + offset + lane*8)*4
  let none := fun _ : Nat => (0,0)
  let mut z : Array Ref := #[⟨if p then 16 else 13,"gl",4,0,none,"read"⟩]
  if w == 0 then
    z := z.push ⟨29,"sl",1,32,fun _ => (0x7ffff800*2^32+0x1ffffe,home),"init"⟩
    z := z.push ⟨31,"sl",4,1,fun _ => (64*k,home),"expect"⟩
  for j in [:4] do
    z := z.push ⟨57+j,"gl",32,if j == 0 && active then 32 else 0,
      fun l => (x+g l,0),"read"⟩
  z := z.push ⟨if p then 314 else 300,"ss",8,1,fun _ => (0,home+1024+w*8),"stage"⟩
  if w == 0 then
    for j in [:k/2] do
      z := z.push ⟨if p then 327 else 313+j*8,"sl",4,32,
        fun l => (0,home+1024+(l%16)*4),"select"⟩
      z := z.push ⟨if p then 330 else 320+j*2,"ss",4,32,
        fun l =>
          let other := (j*2+l/16)*2^24+1024
          (other,other+1088+64*rank+(l%16)*4),if j == 0 then "send0" else "send1"⟩
  z := z.push ⟨if p then 331 else 323,"sl",4,if w == 0 then 1 else 0,fun _ => (0,home),"arrive"⟩
  z := z.push ⟨if p then 333 else 325,"sl",1,32,fun _ => (0,home),"wait"⟩
  z := z.push ⟨if p then 346 else 334,"sl",8,k*8,fun l => (0,home+1088+8*l),"reduce"⟩
  if active then
    z := z.push ⟨if p then 393 else 381,"gs",32,32,fun l => (y+g l,0),"write"⟩
  return z

def go (id : Nat) (domain : Domain) (grid block : Array Nat)
    (paths : Array (Array Entry)) (order : Array Nat) (rows cols x y : Nat) : IO Unit := do
  let k := (cols+2047)/2048
  if (k != 2 && k != 4) || rows == 0 || cols%256 != 0 || grid != #[k*rows,1,1] ||
      block != #[256,1,1] || order.size != rows*k*8 then bad "shape"
  if x%32 != 0 || y%32 != 0 || min x y + rows*cols*4 > max x y then bad "buffer"
  let mut sent := 0
  let mut copied := 0
  let mut loaded := 0
  for i in [:order.size] do
    let some path := paths[order[i]!]? | bad "warp"
    let w := i%8
    let cta := i/8
    let pts := (Array.range 32).map fun l => #[w*32+l,0,0,cta,0,0,l,2^l-1]
    let touched ← match touchesFor path pts domain with
      | .ok t => pure t
      | .error msg => bad s!"{id} warp {i} {msg}"
    let mem := path.filter (fun j => isMem j.inst.op)
    let expected := layout k (cta/k) cols w (cta%k) x y
    if mem.size != expected.size || mem.size != touched.size then bad s!"roles {i} {mem.size} {expected.size}"
    for j in mem, xs in touched, a in expected do
      if j.pc != a.pc || a.kind != j.inst.op || read #[] j.inst.args.head! != some a.width then bad s!"role {i} {j.pc}"
      if xs.size != a.count then bad s!"count {i} {j.pc} {xs.size} {a.count}"
      for t in xs, lane in [:a.count] do
        let (e,s) := a.addr lane
        if t.lane != lane || t.external != e || t.shared != s then
          bad s!"touch {i} {j.pc} {lane} {t.lane} {t.external} {e} {t.shared} {s}"
      let plain := ["read","write","stage","select","reduce"].contains a.tag
      let b ← if plain then do
          let .ok q := packet j xs | bad s!"packet {i} {j.pc}"
          pure q
        else pure (Packet.mk (2^xs.size-1) 0 0)
      if b.mask != 2^xs.size-1 then bad "mask"
      IO.println s!"V {i} {j.pos} {j.pc} {a.tag} {b.mask} {b.sectors} {b.bankDepth}"
      if a.tag.startsWith "send" then sent := sent+xs.size*a.width
      if a.kind == "gl" then loaded := loaded+xs.size*a.width
      if a.kind == "gs" then copied := copied+xs.size*a.width
  unless copied == rows*cols*4 && copied == loaded && sent == rows*k*k*64 do bad "totals"
  IO.println s!"T {id} {order.size} {loaded} {copied} {sent}"

def main (args : List String) : IO Unit := do
  let [file,roles] := args | bad "pass path and role files"
  let mut params : Std.HashMap Nat (Nat × Nat × Nat × Nat) := {}
  for row in (← IO.FS.readFile roles).trimAscii.toString.splitOn "\n" do
    let [i,a,b,c,d] ← (row.splitOn " ").mapM nat | bad "roles"
    params := params.insert i (a,b,c,d)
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
    let some (a,b,c,d) := params[id]? | bad "role missing"
    do
      go id (if regular == 0 then .unrestricted else .regular) #[gx,gy,gz] #[bx,bt,bz] paths
        (← order.toArray.mapM nat) a b c d
      (← IO.getStdout).flush
