import StoreFormula
/-!
A row of the store test counts writes issued at or after a given tick.
If one row can uniquely force the finish time, every exact reduction
by deleting rows must retain that row. No placement is enumerated.
-/
namespace Inversion.Placement.Reduction
open Pulse
set_option maxRecDepth 16384
set_option maxHeartbeats 2000000

def pass (W : Stream) (S : Nat → Prop) (T : Nat) :=
  ∀ t, t < 3408 → S t → withinTime T t (tail t W)

def precise (n : Nat) (q : Config) (S : Nat → Prop) :=
  ∀ (f : Choice) (p : Agenda), legal n q f p → ∀ T,
    duration n q f p 3408 ≤ T ↔ pass (completeGrid n q.latency f).outs S T

def tested (x : Samples) :=
  x.full21.2.2.2.1.length ≤ 64 ∧ x.full22.2.2.2.1.length ≤ 64 ∧
  x.part21.2.2.2.1.length ≤ 64 ∧ x.part22.2.2.2.1.length ≤ 64

def word (n : Nat) (x : Samples) (f : Choice) (m : Nat) :=
  total (fun j => bit (j/4) * signal (selected n x j (f j)).2.2.2.1) m

theorem arrange {x : Samples} {d : Nat} (rel : represents x d) (limits : tested x)
    (n : Nat) (f : Choice) (m : Nat) :
    let W := (many (localAt n d f) m).outs
    signal W = word n x f m ∧ W.length ≤ 64*m := by
  induction m with
  | zero => simp [many,signal,word,total]
  | succ j ih =>
    have size : (selected n x j (f j)).2.2.2.1.length ≤ 64 := by
      unfold selected
      split <;> cases f j
      · exact limits.1
      · exact limits.2.1
      · exact limits.2.2.1
      · exact limits.2.2.2
    unfold word at *
    simp only [many,join,pack,signalAppend,signalShift,total,atSM rel n j f]
    constructor
    · rw [ih.1]
    · simp only [List.length_append,shift,List.length_map,Nat.mul_succ]
      exact Nat.add_le_add ih.2 size

theorem compute {x : Samples} {d : Nat} (rel : represents x d) (limits : tested x)
    (n : Nat) (f : Choice) (t : Nat) :
    restCount (word n x f 148) t = tail t (completeGrid n d f).outs := by
  obtain ⟨h,k⟩ := arrange rel limits n f 148
  rw [←h]
  exact extract _ _ (Nat.lt_of_le_of_lt k (by decide))

/-- From start i, a block of consecutive ticks can be checked at once.
Use the largest remaining count in the block and its latest issue time. -/
def through (code T stop : Nat) : Nat → Nat → Bool
  | 0, i => decide (stop ≤ i)
  | k+1,i =>
    if stop ≤ i then true else
    let w := restCount code i
    let last := (T*den - (L+w*H))/den
    decide (i ≤ last ∧ last*den + L + w*H ≤ T*den) &&
      through code T stop k (last+1)

theorem checked {code T stop k i : Nat} {W : Stream}
    (same : ∀ t, restCount code t = tail t W)
    (ok : through code T stop k i = true) :
    ∀ t, i ≤ t → t < stop → withinTime T t (tail t W) := by
  induction k generalizing i with
  | zero =>
    simp only [through,decide_eq_true_eq] at ok
    intros;omega
  | succ k ih =>
    intro t a b
    have e : ¬stop ≤ i := by omega
    simp only [through,ite_eq_right e,Bool.and_eq_true,decide_eq_true_eq] at ok
    let last := (T*den - (L+restCount code i*H))/den
    by_cases h : t ≤ last
    · have count := earlier W a
      have c : tail t W ≤ restCount code i := by rw [same];exact count
      exact Nat.le_trans (Nat.add_le_add
        (Nat.add_le_add_right (Nat.mul_le_mul_right den h) L) (Nat.mul_le_mul_right H c)) ok.1.2
    · exact ih ok.2 t (show last+1 ≤ t by omega) b

structure Example where
  t : Nat
  limit : Nat
  mask : Nat

def strict (n : Nat) (x : Samples) (e : Example) : Bool :=
  let v := word n x (flags e.mask) 148
  decide (e.t < 3408 ∧ e.limit*den < e.t*den+L+restCount v e.t*H) &&
  through v e.limit e.t 128 0 && through v e.limit 3408 128 (e.t+1)

theorem available {n : Nat} {q : Config} (hn : fits n) (h : selectedPlan q)
    (f : Choice) : ∃ p, legal n q f p := by
  rcases h with a|a <;> subst q
  · exact ((universal (q:=plan294) realized294 hn arithmetic294 f).2.2.2.1)
  · exact ((universal (q:=plan434) realized434 hn arithmetic434 f).2.2.2.1)

theorem indispensable {x : Samples} {n : Nat} {q : Config} {S : Nat → Prop} {e : Example}
    (rel : represents x q.latency) (limits : tested x)
    (hn : fits n) (model : selectedPlan q) (proper : precise n q S)
    (cert : strict n x e = true) : S e.t := by
  apply Classical.byContradiction;intro absent
  let f := flags e.mask
  obtain ⟨p,hp⟩ := available hn model f
  simp only [strict,Bool.and_eq_true,decide_eq_true_eq] at cert
  have eq := compute rel limits n f
  have good : pass (completeGrid n q.latency f).outs S e.limit := by
    intro t ht retained
    have ne : t ≠ e.t := fun h => absent (h ▸ retained)
    by_cases left : t < e.t
    · exact checked eq cert.1.2 t (by omega) left
    · exact checked eq cert.2 t (by omega) ht
  have total := (proper f p hp e.limit).mpr good
  have h := (clockFromStores hn model hp _).mp total e.t cert.1.1.1
  rw [←eq e.t] at h
  exact Nat.not_le_of_lt cert.1.1.2 h

def verifies (n : Nat) (x : Samples) (certs : List Example) :=
  certs.all (strict n x)

theorem allNeeded {x : Samples} {n : Nat} {q : Config} {S : Nat → Prop} {certs : List Example}
    (rel : represents x q.latency) (limits : tested x) (hn : fits n) (model : selectedPlan q)
    (proper : precise n q S) (cert : verifies n x certs = true) :
    ∀ e ∈ certs, S e.t := by
  intro e mem
  have ok := (List.all_eq_true.mp cert) e mem
  exact indispensable rel limits hn model proper ok

#print axioms indispensable
#print axioms allNeeded
end Inversion.Placement.Reduction
