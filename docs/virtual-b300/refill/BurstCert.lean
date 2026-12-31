import BurstAdmission
namespace BlockWindow

/-- These counts do not depend on which block owned each time interval.
    One list can be concatenated from small checked chunks. -/
structure Count where
  size : Nat
  ended : Nat
  byMain : Nat
  byLate : Nat
  deriving DecidableEq, Repr

def report (u v t : Nat) (ms : List Stamp) : Count :=
  ⟨ms.length, num (lastBefore u) ms, num (firstBy v) ms, num (firstBy t) ms⟩

def add (a b : Count) : Count :=
  ⟨a.size+b.size,a.ended+b.ended,a.byMain+b.byMain,a.byLate+b.byLate⟩

theorem joined {u v t : Nat} {ls rs : List Stamp} {a b : Count}
    (h : report u v t ls = a) (k : report u v t rs = b) :
    report u v t (ls++rs) = add a b := by
  subst a b
  simp [report,add,num,List.filter_append]

def Evidence (ms : List Stamp) (u v t start late : Nat) :=
  report u v t ms = ⟨4884,0,start,late⟩

theorem main_window {ms : List Stamp} {u v t start late : Nat}
    (cert : Evidence ms u v t start late) (order : u ≤ v)
    {xs : List Run} (obs : xs.map Run.mark = ms)
    {scale e c mhz p q b : Nat} (pos : 0 < scale) (valid : ∀ r ∈ xs, Sound scale e r)
    (capacity : Peak c xs) (service : Limit scale mhz p q b xs) :
    (start - c - b) * (1000*q) ≤ (v-u+2*e) * (mhz*p) := by
  have z := necessary pos order valid capacity service
  have l : num (lastBefore u) ms = 0 := congrArg Count.ended cert
  have s : num (firstBy v) ms = start := congrArg Count.byMain cert
  simpa only [obs,demand,l,s,Nat.zero_add] using z

theorem late_window {ms : List Stamp} {u v t start late : Nat}
    (cert : Evidence ms u v t start late) (order : u ≤ t)
    {xs : List Run} (obs : xs.map Run.mark = ms)
    {scale e c mhz p q b : Nat} (pos : 0 < scale) (valid : ∀ r ∈ xs, Sound scale e r)
    (capacity : Peak c xs) (service : Limit scale mhz p q b xs) :
    (late - c - b) * (1000*q) ≤ (t-u+2*e) * (mhz*p) := by
  have z := necessary pos order valid capacity service
  have l : num (lastBefore u) ms = 0 := congrArg Count.ended cert
  have s : num (firstBy t) ms = late := congrArg Count.byLate cert
  simpa only [obs,demand,l,s,Nat.zero_add] using z

#print axioms joined
#print axioms main_window
#print axioms late_window
end BlockWindow
