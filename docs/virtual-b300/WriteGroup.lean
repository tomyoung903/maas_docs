import Std

/-!
Conditional semantics for a write combiner.
Addresses name bytes. A sector is represented by a set of byte addresses;
the invariant even permits a flush of an arbitrary subset of a sector.
A read accepted from the backing store needs a separate permission.
There is no claim that any particular cache uses this representation.
-/
namespace WriteGroup
variable {A V : Type}

abbrev Patch (A V : Type) := A → Option V
abbrev Mem (A V : Type) := A → V
structure Store (A V : Type) where
  base : Mem A V
  pending : Patch A V

def apply (m : Mem A V) (p : Patch A V) : Mem A V :=
  fun a => (p a).getD (m a)
def view (b : Store A V) := apply b.base b.pending

def put (b : Store A V) (p : Patch A V) : Store A V :=
  {b with pending := fun a => match p a with
    | some v => some v
    | none => b.pending a}

def flush (b : Store A V) (which : A → Bool) : Store A V :=
  ⟨fun a => if which a then view b a else b.base a,
   fun a => if which a then none else b.pending a⟩

theorem put_view (b : Store A V) (p : Patch A V) :
    view (put b p) = apply (view b) p := by
  funext a
  cases h : p a <;> simp [view,put,apply,h]

theorem flush_view (b : Store A V) (which : A → Bool) :
    view (flush b which) = view b := by
  funext a
  cases h : which a <;> simp [view,apply,flush,h]

theorem backing_read (b : Store A V) (a : A) (clear : b.pending a = none) :
    b.base a = view b a := by simp [view,apply,clear]

theorem backing_counterexample : ∃ (b : Store Nat Nat) (a : Nat), b.base a ≠ view b a := by
  exact ⟨⟨fun _ => 0, fun _ => some 1⟩, 0, by decide⟩

structure Action (A V : Type) where
  data : Patch A V
  send : A → Bool

def step (b : Store A V) (x : Action A V) := flush (put b x.data) x.send
def execute (xs : List (Action A V)) (b : Store A V) := xs.foldl step b
def immediate (xs : List (Action A V)) (m : Mem A V) :=
  xs.foldl (fun z x => apply z x.data) m

/-- Covers every interleaving with the same byte update order.
    For any prefix, the two machines return the same value on a read
    whose address has no pending byte. -/
theorem prefix_view (xs : List (Action A V)) (b : Store A V) :
    view (execute xs b) = immediate xs (view b) := by
  induction xs generalizing b with
  | nil => rfl
  | cons x xs ih =>
    change view (execute xs (step b x)) = immediate xs (apply (view b) x.data)
    rw [ih,step,flush_view,put_view]

theorem prefix_read (xs : List (Action A V)) (b : Store A V) (a : A)
    (clear : (execute xs b).pending a = none) :
    (execute xs b).base a = immediate xs (view b) a := by
  rw [backing_read _ _ clear,prefix_view]

theorem drain (xs : List (Action A V)) (m : Mem A V) :
    (flush (execute xs ⟨m, fun _ => none⟩) (fun _ => true)).base =
    immediate xs m := by
  have init : view (Store.mk m (fun _ => none)) = m := by
    funext a
    rfl
  have h := prefix_view xs (Store.mk m (fun _ => none))
  rw [init] at h
  funext a
  exact congrFun h a

theorem no_pending_outside (xs : List (Action A V)) (b : Store A V) (a : A)
    (clear : b.pending a = none) (outside : ∀ x ∈ xs, x.data a = none) :
    (execute xs b).pending a = none := by
  induction xs generalizing b with
  | nil => exact clear
  | cons x xs ih =>
    apply ih
    · simp [step,flush,put,outside x (by simp),clear]
    · exact fun y hy => outside y (by simp [hy])

theorem read_disjoint (xs : List (Action A V)) (m : Mem A V) (a : A)
    (outside : ∀ x ∈ xs, x.data a = none) :
    (execute xs ⟨m, fun _ => none⟩).base a = immediate xs m a := by
  exact prefix_read xs _ a (no_pending_outside xs _ a rfl outside)

/-- Slots hold individual tagged sectors. A live sector has already
    received a byte and still lacks a byte. If every such sector must
    survive without external traffic, the tags must be injective. -/
theorem slot_lower (live capacity : Nat) (tag : Fin live → Fin capacity)
    (distinct : ∀ i j, tag i = tag j → i = j) : live ≤ capacity := by
  let xs := (List.finRange live).map tag
  have h : xs.Nodup := by
    apply List.pairwise_map.mpr
    exact (List.nodup_finRange live).imp (fun h e => h (distinct _ _ e))
  have hcap : xs.length ≤ (List.finRange capacity).length :=
    List.Nodup.length_le_of_subset h (fun x _ => List.mem_finRange x)
  simpa [xs] using hcap

/-- The eight footprints in instruction order. Each mask has one byte
    in each of the four eight-byte pieces of a 32-byte sector. -/
def offsets : List Nat := [1,0,2,6,3,7,4,5]
def mask (j : Nat) := 16843009 <<< j
def advance (p j : Nat) := p ||| mask j

example : offsets.map mask = [33686018,16843009,67372036,1077952576,
    134744072,2155905152,269488144,538976288] := by decide +kernel
theorem partition :
    offsets.foldl advance 0 = 2^32-1 ∧
    ∀ n : Fin 8, ((offsets.take n.val).foldl advance 0 < 2^32-1 ∧
      (offsets.take n.val).foldl advance 0 &&& mask offsets[n.val]! = 0) := by
  decide +kernel

#print axioms drain
#print axioms prefix_read
#print axioms read_disjoint
#print axioms slot_lower
#print axioms partition
end WriteGroup
