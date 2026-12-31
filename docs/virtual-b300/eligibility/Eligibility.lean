import Std

/-!
Projections of a shared permission mask and minimal experiments.

A wave is first decorated with a constant bit or a chip-wide opcode
index at every position. Any deterministic execution of the decorated
wave depends only on the projection of the chip mask at those indices.

For the second result, two hypotheses are different only if some call
in the archive can distinguish them. A panel keeps all distinctions iff
it gives different readings on every such pair. A family of pairs for
which no one call can distinguish two is a lower bound on panel size.
The same test works for cycles, rounded durations and complete logs.
-/
namespace Eligibility
inductive Tag
  | fixed (bit : Bool)
  | flag (i : Nat)
  deriving DecidableEq, Repr

def Tag.decode (chip : Nat) : Tag → Bool
  | .fixed b => b
  | .flag i => chip.testBit i

def Uses (program : List Tag) (mask : Nat) : Prop :=
  ∀ i, Tag.flag i ∈ program → mask.testBit i = true

def projection (mask : Nat) := (List.range 32768).filter (fun i => (i &&& mask) == i)

variable {program : List Tag} {chip mask : Nat}

theorem projected_bytes (h : Uses program mask) (p : Nat) :
    program.map (Tag.decode (p &&& mask)) = program.map (Tag.decode p) := by
  apply List.map_congr_left
  intro r mem
  cases r with
  | fixed => rfl
  | flag i => simp [Tag.decode,Nat.testBit_and,h i mem]

theorem projected_mem (h : mask < 32768) (p : Nat) :
    p &&& mask ∈ projection mask := by
  simp only [projection,List.mem_filter,List.mem_range,beq_iff_eq]
  exact ⟨Nat.lt_of_le_of_lt Nat.and_le_right h,by rw [Nat.and_assoc,Nat.and_self]⟩

theorem complete {α : Type} (execute : List Bool → α)
    (h : Uses program mask) (small : mask < 32768) (obs : α) :
    (∃ p, p < 32768 ∧ execute (program.map (Tag.decode p)) = obs) ↔
    (∃ p ∈ projection mask, execute (program.map (Tag.decode p)) = obs) := by
  constructor
  · rintro ⟨p,_,observed⟩
    exact ⟨p &&& mask, projected_mem small p, by rw [projected_bytes h p,observed]⟩
  · rintro ⟨p,m,e⟩
    exact ⟨p,List.mem_range.mp (List.mem_filter.mp m).1,e⟩

/-- A common projection remains valid even if several launch waves
    use the same bits and their outputs are combined nonlinearly. -/
theorem combined {α β : Type} (execute : List Bool → α) (reduce : List α → β)
    (programs : List (List Tag)) (h : ∀ p ∈ programs, Uses p mask) (chip : Nat) :
    reduce (programs.map (fun p => execute (p.map (Tag.decode (chip &&& mask))))) =
    reduce (programs.map (fun p => execute (p.map (Tag.decode chip)))) := by
  congr 1
  apply List.map_congr_left
  intro p m
  rw [projected_bytes (h p m)]

section panel
variable {X Y : Type} (readout : Nat → X → Y)

def Split (test : Nat) (pair : X × X) :=
  readout test pair.1 ≠ readout test pair.2

def Hits (tests : List Nat) (pairs : List (X × X)) :=
  ∀ p ∈ pairs, ∃ t ∈ tests, Split readout t p

def Keeps (archive panel : List Nat) :=
  ∀ x y, (∀ t ∈ panel, readout t x = readout t y) →
         ∀ t ∈ archive, readout t x = readout t y

def Disjoint (archive : List Nat) (pairs : List (X × X)) :=
  pairs.Pairwise fun a b => ∀ t ∈ archive, Split readout t a → ¬ Split readout t b

variable {archive panel : List Nat} {pairs : List (X × X)}

theorem hereditary (k : Keeps readout archive panel) (hit : Hits readout archive pairs) :
    Hits readout panel pairs := by
  classical
  intro p mem
  obtain ⟨t,mt,e⟩ := hit p mem
  apply Classical.byContradiction
  intro none
  apply e
  apply k p.1 p.2 _ t mt
  intro test inPanel
  exact Classical.byContradiction (fun ne => none ⟨test,inPanel,ne⟩)

theorem packing (hit : Hits readout panel pairs) (valid : panel ⊆ archive)
    (apart : Disjoint readout archive pairs) :
    pairs.length ≤ panel.length := by
  induction pairs generalizing panel with
  | nil => simp
  | cons a rest ih =>
    obtain ⟨t,m,y⟩ := hit a (by simp)
    obtain ⟨avoid,more⟩ := List.pairwise_cons.mp apart
    have left : Hits readout (panel.erase t) rest := by
      intro b mb
      obtain ⟨v,mv,split⟩ := hit b (List.mem_cons_of_mem a mb)
      have ne : v ≠ t := by
        intro eq
        subst v
        exact avoid b mb t (valid m) y split
      exact ⟨v,(List.mem_erase_of_ne ne).mpr mv,split⟩
    have tail := ih left (fun _ mem => valid (List.mem_of_mem_erase mem)) more
    have nonempty : 0 < panel.length := List.length_pos_of_mem m
    rw [List.length_erase_of_mem m] at tail
    rw [List.length_cons]
    omega

theorem lower (valid : panel ⊆ archive) (keeps : Keeps readout archive panel)
    (hit : Hits readout archive pairs) (apart : Disjoint readout archive pairs) :
    pairs.length ≤ panel.length :=
  packing readout (hereditary readout keeps hit) valid apart

theorem minimum {other : List Nat} (valid : other ⊆ archive)
    (keep : Keeps readout archive other) (hit : Hits readout archive pairs)
    (apart : Disjoint readout archive pairs) (tight : pairs.length = panel.length) :
    panel.length ≤ other.length := by
  rw [← tight]
  exact lower readout valid keep hit apart

end panel
#print axioms complete
#print axioms combined
#print axioms minimum
end Eligibility
