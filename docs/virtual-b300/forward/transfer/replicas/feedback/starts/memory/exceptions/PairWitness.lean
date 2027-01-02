import ExactPrices
/-! The same list of forecast columns is used for both inputs. Each input
may choose one offset covering its three calls. A feasible test uses the
same mixture on both inputs, with separate clocks on each call. -/
namespace Board.Decode.Pairs
open Mixtures
set_option maxHeartbeats 1500000

def models := List.range 161
def chip := clock 7620 10160
def slack (w : Combo Nat) := 32*18288*sumW w
def goal (xs : List Group) :=
  budget chip true models xs (maxError (parts xs)) 1 18288 32 1

structure Ticket where
  id : Nat
  group : Group
  options : List (Nat × Int)

abbrev Menu := Nat → Combo Nat

def accepts (w : Combo Nat) (g : Group) (off : Int) : Bool :=
  decide (0 ≤ off) && g.2.all fun v =>
    decide (lin w (fun m => (difference chip).early m v.2) ≤ slack w + off) &&
    decide (lin w (fun m => (difference chip).late m v.2) ≤ slack w - off)

def good (r : Menu) (t : Ticket) : Bool :=
  t.options.all fun v => choices models (r v.1) && accepts (r v.1) t.group v.2

def link (p q : Ticket) :=
  p.options.any fun a => q.options.any fun b => a.1 == b.1

def common (ps : List Ticket) :=
  ps.all fun p => ps.all fun q =>
    decide (p.id > q.id) || decide (p.id=45 ∧ q.id=54) || link p q

theorem member {r : Menu} {t : Ticket} {v : Nat × Int}
    (h : good r t = true) (m : v ∈ t.options) :
    choices models (r v.1) = true ∧ accepts (r v.1) t.group v.2 = true := by
  exact Bool.and_eq_true _ _ |>.mp (List.all_eq_true.mp h _ m)

theorem room {w : Combo Nat} (h : 0 < sumW w) : 0 ≤ slack w := by
  unfold slack
  omega

theorem sound {w : Combo Nat} {g : Group} {t : Int}
    (pos : 0 < sumW w) (ok : accepts w g t = true) :
    fitsGroup (difference chip) true w (fun _ => slack w) g.2 := by
  simp only [accepts,Bool.and_eq_true,decide_eq_true_eq,List.all_eq_true] at ok
  exact ⟨t,⟨ok.1,by simp⟩,fun x hm => ⟨room pos,ok.2 x hm⟩⟩

theorem two {w : Combo Nat} {x y : Group} {a b : Int}
    (h : choices models w = true) (u : accepts w x a = true) (v : accepts w y b = true) :
    goal [x,y] := by
  simp only [choices,Bool.and_eq_true,decide_eq_true_eq,posIff,List.all_eq_true] at h
  have le := room h.1.2
  refine ⟨w,fun _ => slack w,slack w,⟨?_,⟨le,fun _ _ => Int.le_refl _⟩⟩,?_⟩
  · apply (agreement (clockOrdered 7620 10160 models) true _ _ _).mp
    refine ⟨h.1.1,h.1.2,h.2,?_⟩
    intro z hz
    simp only [parts,List.map_cons,List.map_nil,List.mem_cons,List.not_mem_nil,or_false] at hz
    rcases hz with rfl|rfl
    · exact sound h.1.2 u
    · exact sound h.1.2 v
  · simp [slack]

theorem matchPair {r : Menu} {p q : Ticket}
    (u : good r p = true) (v : good r q = true) (k : link p q = true) :
    goal [p.group,q.group] := by
  simp only [link,List.any_eq_true,beq_iff_eq] at k
  obtain ⟨a,ha,b,hb,e⟩ := k
  have h := member u ha
  have z := (member v hb).2
  rw [←e] at z
  exact two h.1 h.2 z

theorem cover {r : Menu} {ps : List Ticket} (valid : ps.all (good r) = true)
    (cert : common ps = true) {p q : Ticket} (hp : p ∈ ps) (hq : q ∈ ps)
    (ord : p.id ≤ q.id) (other : ¬(p.id=45 ∧ q.id=54)) :
    goal [p.group,q.group] := by
  have both := List.all_eq_true.mp (List.all_eq_true.mp cert p hp) q hq
  simp only [Bool.or_eq_true,decide_eq_true_eq] at both
  have z : link p q = true := both.resolve_left (by omega)
  exact matchPair (List.all_eq_true.mp valid p hp) (List.all_eq_true.mp valid q hq) z

#print axioms cover
end Board.Decode.Pairs
