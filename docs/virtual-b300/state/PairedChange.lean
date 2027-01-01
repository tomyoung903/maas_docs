import Std
/-! A change score with one shared baseline per target. Each intervention has
either zero predicted effect or the same nonzero predicted effect d. The
observations may vary independently in integer intervals. One baseline
must be used for all interventions. -/
namespace PairedChange

def mag (z : Int) := if z < 0 then -z else z
def gain (d x : Int) := mag x - mag (x-d)

theorem up {d x y : Int} (nonneg : 0 ≤ d) (order : x ≤ y) :
    gain d x ≤ gain d y := by
  unfold gain mag
  split <;> split <;> split <;> split <;> omega

theorem down {d x y : Int} (nonpos : d ≤ 0) (order : x ≤ y) :
    gain d y ≤ gain d x := by
  unfold gain mag
  split <;> split <;> split <;> split <;> omega

structure Band where
  low : Int
  high : Int
  deriving DecidableEq, Repr

def Band.has (a : Band) (x : Int) := a.low ≤ x ∧ x ≤ a.high
def Band.good (a : Band) := a.low ≤ a.high

def Band.side (a : Band) (forward : Bool) := if forward then a.low else a.high
theorem Band.chosen {a : Band} (ok : a.good) (f : Bool) :
    a.has (a.side f) := by cases f <;> simp [Band.side,Band.has,show a.low ≤ a.high from ok]

inductive Within : List Band → List Int → Prop
  | nil : Within [] []
  | cons {x : Band} {y : Int} {xs : List Band} {ys : List Int} :
      x.has y → Within xs ys → Within (x::xs) (y::ys)
def good (a : List Band) := ∀ x ∈ a, Band.good x

theorem choose {a : List Band} (ok : good a) (f : Bool) :
    Within a (a.map (fun q => q.side f)) := by
  induction a with
  | nil => exact .nil
  | cons h t ih =>
    exact .cons (Band.chosen (ok h (by simp)) f)
      (ih (fun x hx => ok x (List.mem_cons_of_mem _ hx)))

def total (d b : Int) (v : List Int) := (v.map (fun x => gain d (x-b))).sum

theorem compare {a : List Band} {v : List Int} (h : Within a v) {ref : Band} {b : Int}
    (r : ref.has b) (d : Int) (dir : Bool) (sign : if dir then 0 ≤ d else d ≤ 0) :
    total d (ref.side (!dir)) (a.map (fun q => q.side dir)) ≤ total d b v ∧
    total d b v ≤ total d (ref.side dir) (a.map (fun q => q.side (!dir))) := by
  induction h with
  | nil => simp [total]
  | @cons x y xs ys h _ ih =>
    have one :
        gain d (x.side dir - ref.side (!dir)) ≤ gain d (y-b) ∧
        gain d (y-b) ≤ gain d (x.side (!dir) - ref.side dir) := by
      unfold Band.has at r h
      cases dir <;> simp [Band.side] at sign ⊢
      · exact ⟨down sign (by omega),down sign (by omega)⟩
      · exact ⟨up sign (by omega),up sign (by omega)⟩
    simp only [total,List.map_cons,List.sum_cons] at *
    exact ⟨Int.add_le_add one.1 ih.1,Int.add_le_add one.2 ih.2⟩

def attainable (a : List Band) (ref : Band) (d z : Int) : Prop :=
  ∃ b v, ref.has b ∧ Within a v ∧ z = total d b v

def endpoint (a : List Band) (ref : Band) (d : Int) (f : Bool) :=
  total d (ref.side (!f)) (a.map (fun q => q.side f))

theorem tight {a : List Band} (ok : good a) {ref : Band} (r : ref.good) (d : Int) :
    let f := decide (0 ≤ d)
    let lo := endpoint a ref d f
    let hi := endpoint a ref d (!f)
    attainable a ref d lo ∧ attainable a ref d hi ∧
    ∀ z, attainable a ref d z → lo ≤ z ∧ z ≤ hi := by
  intro dir lo hi
  have se : if dir then 0 ≤ d else d ≤ 0 := by
    dsimp [dir]
    split <;> simp_all <;> omega
  refine ⟨⟨_,_,Band.chosen r (!dir),choose ok dir,rfl⟩,
    ⟨_,_,Band.chosen r (!(!dir)),choose ok (!dir),rfl⟩,?_⟩
  rintro z ⟨b,v,hr,hv,rfl⟩
  simpa [lo,hi,endpoint] using compare hv hr d dir se

theorem zero (b : Int) (v : List Int) : total 0 b v = 0 := by
  induction v with
  | nil => rfl
  | cons a l ih =>
    change gain 0 (a-b) + total 0 b l = _
    simp [gain,ih]

#print axioms tight
end PairedChange
