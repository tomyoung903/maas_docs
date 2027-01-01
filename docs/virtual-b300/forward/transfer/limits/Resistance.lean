import Damage
/-! Which of 5,880 retained durations could change the answer at 3%?
A duration may be replaced by any nonnegative integer nanosecond value.
No rate, shift, delay or magnitude of a replacement is bounded here. -/
namespace RankStudy.Units
set_option maxHeartbeats 12000000
set_option maxRecDepth 64000

def WithinThree (d : Delays) (w : Nat) (q f h : Nat → Nat)
    (m : Sample → Nat) (a : Sample) :=
  97*m a*w + h (board a) ≤ estimate d a*q (board a)+f (board a) ∧
  estimate d a*q (board a)+f (board a) ≤ 103*m a*w + h (board a)

def After (l : List Sample) (m : Sample → Nat) :=
  ∃ d w q f h, 0<w ∧ ∀ a ∈ l, WithinThree d w q f h m a

def resistant : List Sample := [trial560,trial881,trial896]
def other : List Sample := [trial772,trial881,trial912]

theorem inFirst : resistant ⊆ panel := by
  intro a ha
  simp only [resistant,List.mem_cons,List.not_mem_nil,or_false] at ha
  rcases ha with rfl|rfl|rfl <;> exact listed (by decide +kernel)
theorem inSecond : other ⊆ panel := by
  intro a ha
  simp only [other,List.mem_cons,List.not_mem_nil,or_false] at ha
  rcases ha with rfl|rfl|rfl <;> exact listed (by decide +kernel)

theorem rejectFirst {m : Sample → Nat}
    (a : m trial560 ≤ 1120) (b : 1312 ≤ m trial881) (c : m trial896 ≤ 1280) :
    ¬ After resistant m := by
  rintro ⟨d,w,q,f,h,p,r⟩
  have i := (r trial560 (by simp [resistant])).2
  have j := (r trial881 (by simp [resistant])).1
  have k := (r trial896 (by simp [resistant])).2
  change (time d (flat 379)+25)*q 1+f 1 ≤ 103*m trial560*w+h 1 at i
  change 97*m trial881*w+h 1 ≤ (time d (flat 494)+84)*q 1+f 1 at j
  change (time d (flat 621)+25)*q 1+f 1 ≤ 103*m trial896*w+h 1 at k
  simp only [flatTime,Nat.reduceAdd,Nat.mul_assoc] at i j k
  have x := Nat.mul_le_mul_right w a
  have y := Nat.mul_le_mul_right w b
  have z := Nat.mul_le_mul_right w c
  omega

theorem rejectSecond {m : Sample → Nat}
    (a : m trial772 ≤ 1152) (b : 1312 ≤ m trial881) (c : m trial912 ≤ 1281) :
    ¬ After other m := by
  rintro ⟨d,w,q,f,h,p,r⟩
  have i := (r trial772 (by simp [other])).2
  have j := (r trial881 (by simp [other])).1
  have k := (r trial912 (by simp [other])).2
  change (time d (flat 410)+37)*q 1+f 1 ≤ 103*m trial772*w+h 1 at i
  change 97*m trial881*w+h 1 ≤ (time d (flat 494)+84)*q 1+f 1 at j
  change (time d (flat 630)+25)*q 1+f 1 ≤ 103*m trial912*w+h 1 at k
  simp only [flatTime,Nat.reduceAdd,Nat.mul_assoc] at i j k
  have x := Nat.mul_le_mul_right w a
  have y := Nat.mul_le_mul_right w b
  have z := Nat.mul_le_mul_right w c
  omega

theorem editFirst {xs : Sample → List Nat} {m : Sample → Nat} (ed : Edited xs m)
    (i : changes xs trial560 ≤ 2) (j : changes xs trial881 ≤ 8)
    (k : changes xs trial896 ≤ 6) : ¬ After resistant m := by
  exact rejectFirst
    (staysLow ed (listed (by decide +kernel)) i (by decide +kernel))
    (staysHigh ed (listed (by decide +kernel)) j (by decide +kernel))
    (staysLow ed (listed (by decide +kernel)) k (by decide +kernel))

theorem editSecond {xs : Sample → List Nat} {m : Sample → Nat} (ed : Edited xs m)
    (i : changes xs trial772 ≤ 4) (j : changes xs trial881 ≤ 8)
    (k : changes xs trial912 ≤ 0) : ¬ After other m := by
  exact rejectSecond
    (staysLow ed (listed (by decide +kernel)) i (by decide +kernel))
    (staysHigh ed (listed (by decide +kernel)) j (by decide +kernel))
    (staysLow ed (listed (by decide +kernel)) k (by decide +kernel))

theorem twoInEveryRow {xs : Sample → List Nat} {m : Sample → Nat} (ed : Edited xs m)
    (i : ∀ a ∈ resistant, changes xs a ≤ 2) : ¬ After resistant m :=
  editFirst ed (i _ (by simp [resistant]))
    (Nat.le_trans (i _ (by simp [resistant])) (by decide))
    (Nat.le_trans (i _ (by simp [resistant])) (by decide))

theorem necessaryChanges {xs : Sample → List Nat} {m : Sample → Nat} (ed : Edited xs m)
    (h : After panel m) (cap4 : count xs ≤ 4) :
    count xs = 4 ∧ changes xs trial560 = 3 ∧ changes xs trial912 = 1 ∧
    1120 < m trial560 ∧ 1281 < m trial912 := by
  have b : changes xs trial881 ≤ 8 :=
    Nat.le_trans (individual (listed (by decide +kernel)) xs) (by omega)
  have c : changes xs trial896 ≤ 6 :=
    Nat.le_trans (individual (listed (by decide +kernel)) xs) (by omega)
  have a : changes xs trial772 ≤ 4 :=
    Nat.le_trans (individual (listed (by decide +kernel)) xs) cap4
  have bb : 1312 ≤ m trial881 := staysHigh ed (listed (by decide +kernel)) b (by decide +kernel)
  have cc : m trial896 ≤ 1280 := staysLow ed (listed (by decide +kernel)) c (by decide +kernel)
  have aa : m trial772 ≤ 1152 := staysLow ed (listed (by decide +kernel)) a (by decide +kernel)
  obtain ⟨d,w,q,f,g,p,t⟩ := h
  have x : After resistant m := ⟨d,w,q,f,g,p,fun _ i => t _ (inFirst i)⟩
  have y : After other m := ⟨d,w,q,f,g,p,fun _ i => t _ (inSecond i)⟩
  have x0 : ¬changes xs trial560 ≤ 2 := fun i => editFirst ed i b c x
  have y0 : ¬changes xs trial912 ≤ 0 := fun i => editSecond ed a b i y
  have x1 : ¬m trial560 ≤ 1120 := fun i => rejectFirst i bb cc x
  have y1 : ¬m trial912 ≤ 1281 := fun i => rejectSecond aa bb i y
  have pair : changes xs trial560 + changes xs trial912 ≤ count xs :=
    sumPair (a:=trial560) (b:=trial912) (by decide +kernel) (changes xs)
      (listed (by decide +kernel)) (listed (by decide +kernel))
  omega

#print axioms twoInEveryRow
#print axioms necessaryChanges
end RankStudy.Units
