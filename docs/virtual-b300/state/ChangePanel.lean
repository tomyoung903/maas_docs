import PairedChange
namespace PairedChange

structure Sample where
  lo : Int
  median : Int
  hi : Int
  deriving Repr
def Sample.band (x : Sample) : Band := ⟨x.lo,x.hi⟩
def Sample.valid (x : Sample) := decide (0<x.lo ∧ x.lo ≤ x.median ∧ x.median ≤ x.hi)

structure Case where
  id : Nat
  tags : Nat
  hot : Int
  cold : Int
  base : Sample
  observations : List Sample

/-- Scratch footprint in MiB, counting each tag only once. The last
nine tests are repeated, disjoint and half-overlapping pairs. -/
def footprints : List Nat :=
  [16,32,40,48,56,64,72,88,104,144,320,0,0,32,64,48,48,96,72,64,128,96]
def Case.transition (c : Case) (mib : Nat) :=
  decide (c.tags ≤ 1036288 ∧ 1036288 < c.tags + mib*8192)
def Case.active (c : Case) :=
  ((footprints.zip c.observations).filter (fun p => c.transition p.1)).map Prod.snd
def Case.bands (c : Case) := c.active.map Sample.band
def Case.d (c : Case) := c.cold-c.hot
def Case.dir (c : Case) := decide (0 ≤ c.d)
def Case.bottom (c : Case) := endpoint c.bands c.base.band c.d c.dir
def Case.top (c : Case) := endpoint c.bands c.base.band c.d (!c.dir)
def Case.point (c : Case) := total c.d c.base.median (c.active.map Sample.median)
def Case.naive (c : Case) := (c.observations.map (fun x => mag (x.median-c.base.median))).sum
def Case.ok (c : Case) := c.observations.length == 22 && c.base.valid &&
  c.observations.all Sample.valid && decide (0 < c.hot ∧ 0 < c.cold)
def Case.possible (c : Case) (z : Int) := attainable c.bands c.base.band c.d z

theorem Case.safe {c : Case} (h : c.ok) : c.possible c.bottom ∧ c.possible c.top ∧
    ∀ z, c.possible z → c.bottom ≤ z ∧ z ≤ c.top := by
  simp only [Case.ok,Bool.and_eq_true,List.all_eq_true,Sample.valid,decide_eq_true_eq] at h
  obtain ⟨⟨⟨_,a⟩,b⟩,_⟩ := h
  have g : good c.bands := by
    intro x hx
    simp only [Case.bands,Case.active,List.mem_map,List.mem_filter] at hx
    obtain ⟨y,hy,rfl⟩ := hx
    obtain ⟨p,⟨mem,_⟩,rfl⟩ := hy
    have t := b p.2 (List.of_mem_zip mem).2
    exact Int.le_trans t.2.1 t.2.2
  exact tight g (Int.le_trans a.2.1 a.2.2) c.d

structure Stats where
  cases : Nat
  switches : Nat
  naive : Int
  point : Int
  lower : Int
  upper : Int
  valid : Bool
  deriving DecidableEq,Repr

def score (ls : List Case) : Stats :=
  ⟨ls.length,(ls.map (fun c => c.active.length)).sum,(ls.map Case.naive).sum,
    (ls.map Case.point).sum,(ls.map Case.bottom).sum,(ls.map Case.top).sum,ls.all Case.ok⟩
def merge (a b : Stats) : Stats :=
  ⟨a.cases+b.cases,a.switches+b.switches,a.naive+b.naive,a.point+b.point,
   a.lower+b.lower,a.upper+b.upper,a.valid && b.valid⟩
theorem combine (a b : List Case) : score (a++b) = merge (score a) (score b) := by
  simp [score,merge,List.sum_append,List.all_append]

inductive Achieved : List Case → Int → Prop
  | nil : Achieved [] 0
  | cons {c cs v vs} : Case.possible c v → Achieved cs vs → Achieved (c::cs) (v+vs)

def Sharp (ls : List Case) (s : Stats) := Achieved ls s.lower ∧ Achieved ls s.upper ∧
    ∀ z, Achieved ls z → s.lower ≤ z ∧ z ≤ s.upper

theorem global (ls : List Case) (ok : (score ls).valid) : Sharp ls (score ls) := by
  induction ls with
  | nil =>
    refine ⟨.nil,.nil,?_⟩
    intro z hz;cases hz;exact ⟨Int.le_refl _,Int.le_refl _⟩
  | cons c cs ih =>
    have a : c.ok ∧ (score cs).valid := by simpa [score] using ok
    obtain ⟨p,q,one⟩ := Case.safe a.1
    obtain ⟨ps,qs,many⟩ := ih a.2
    refine ⟨.cons p ps,.cons q qs,?_⟩
    intro z hz
    cases hz with
    | cons h t =>
      have u := one _ h
      have v := many _ t
      exact ⟨Int.add_le_add u.1 v.1, Int.add_le_add u.2 v.2⟩

#print axioms global
end PairedChange
