import ServiceBand
/-!
Conditional application to the ten endpoint times computed for the RMS
normalization example. Nothing here postulates an NVIDIA timing law.
The compiled-path to grant-list correspondence and the endpoint totals
are checked independently by executable simulators, not by reduction
of the nine million grants in Lean.
-/
namespace ServiceOrder.Example
open OrderTransfer ReadRank Vary

inductive Native
  | common
  | delayed
  | striped
  | both

abbrev Script := List (List Grant)
def cap := 1036288
def top : Bool → Nat
  | false => 46932
  | true => 47198
def bottom : Bool → Native → Nat
  | false, .common => 48104
  | false, .delayed => 48108
  | false, .striped => 47857
  | false, .both => 47852
  | true, .common => 48412
  | true, .delayed => 48425
  | true, .striped => 47877
  | true, .both => 47868

structure Endpoints (alt : Script) (native : Native → Script) : Prop where
  hi : ∀ s, ServiceOrder.time (upper s) asap cap initial alt = top s
  lo : ∀ s n, ServiceOrder.time (lower s) asap cap initial (native n) = bottom s n

def Guaranteed (alt : Script) (native : Native → Script) (s t : Bool) (gap : Nat) :=
  ∀ n P Q, InBand s P → InBand t Q → ∀ delay,
    total P asap cap initial alt + gap ≤ total Q delay cap initial (native n)

variable {alt : Script} {native : Native → Script}

theorem criterion (e : Endpoints alt native) (s t : Bool) (gap : Nat) :
    Guaranteed alt native s t gap ↔ ∀ n, top s + gap ≤ bottom t n := by
  constructor
  · intro all n
    have r := (exact_margin (s₁:=s) (s₂:=t) alt (native n) cap gap).mp (all n)
    rw [e.hi,e.lo] at r
    exact r
  · intro h n
    apply (exact_margin (s₁:=s) (s₂:=t) alt (native n) cap gap).mpr
    rw [e.hi,e.lo]
    exact h n

theorem one_route (e : Endpoints alt native) (s : Bool) (gap : Nat) :
    Guaranteed alt native s s gap ↔ gap ≤ (if s then 670 else 920) := by
  rw [criterion e]
  constructor
  · intro r
    specialize r .both
    cases s <;> simp [top,bottom] at * <;> omega
  · intro r n
    cases s <;> cases n <;> simp [top,bottom] at * <;> omega

theorem fixed_routing_sharp (e : Endpoints alt native) (gap : Nat) :
    (∀ s, Guaranteed alt native s s gap) ↔ gap ≤ 670 := by
  constructor
  · intro h
    exact (one_route e true gap).mp (h true)
  · intro h s
    apply (one_route e s gap).mpr
    cases s <;> simp <;> omega

theorem changed_routing_sharp (e : Endpoints alt native) (gap : Nat) :
    (∀ s t, Guaranteed alt native s t gap) ↔ gap ≤ 654 := by
  constructor
  · intro h
    have b := (criterion e true false gap).mp (h true false) .both
    simp [top,bottom] at b
    omega
  · intro h s t
    rw [criterion e]
    intro n
    cases s <;> cases t <;> cases n <;> simp [top,bottom] <;> omega

#print axioms criterion
#print axioms fixed_routing_sharp
#print axioms changed_routing_sharp
end ServiceOrder.Example
