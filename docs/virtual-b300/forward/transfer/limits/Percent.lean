import ClockBudget
/-! Relative error against each saved raw median. e/w is the
allowed fraction of that row's own nanosecond duration. f-h allows
an unrestricted signed time shift. -/
namespace RankStudy.Units
set_option maxHeartbeats 4900000
set_option maxRecDepth 56000

def Accurate (d : Delays) (w e : Nat) (q : Nat → Nat) (u v : Sample → Nat) (a : Sample) :=
  ns a*w + v a ≤ estimate d a*q (board a)+u a+ns a*e ∧
  estimate d a*q (board a)+u a ≤ ns a*w+v a+ns a*e

def Relative (xs : List Sample) (d : Delays) (w e : Nat) (q : Nat → Nat)
    (u v : Sample → Nat) := ∀ a ∈ xs, Accurate d w e q u v a

def byBoard (f : Nat → Nat) (a : Sample) := f (board a)
def byGroup (f : Nat → Nat) (a : Sample) := f (group a)
def plusGrid (f h : Nat → Nat) (a : Sample) := f (board a)+h a.n

def three : List Sample := [trial560,trial882,trial912]
def four : List Sample := [trial352,trial560,trial882,trial2]
theorem insideThree : three ⊆ panel := by
  intro a ha
  simp only [three,List.mem_cons,List.not_mem_nil,or_false] at ha
  rcases ha with rfl|rfl|rfl <;> exact listed (by decide +kernel)
theorem insideFour : four ⊆ panel := by
  intro a ha
  simp only [four,List.mem_cons,List.not_mem_nil,or_false] at ha
  rcases ha with rfl|rfl|rfl|rfl <;> exact listed (by decide +kernel)

/-- Three rows on one board force the exact lower bound even with
an unknown time scale. At equality that board's scale is unique. -/
theorem threeLimit {d : Delays} {w e : Nat} {q f h : Nat → Nat}
    (r : Relative three d w e q (byBoard f) (byBoard h)) :
    10089*w ≤ 319223*e ∧ (10089*w = 319223*e → 319223*q 1 = 211232*w) := by
  have a := (r trial560 (by simp [three])).2
  have b := (r trial882 (by simp [three])).1
  have c := (r trial912 (by simp [three])).2
  change (time d (flat 379)+25)*q 1+f 1 ≤ 1120*w+h 1+1120*e at a
  change 1312*w+h 1 ≤ (time d (flat 494)+84)*q 1+f 1+1312*e at b
  change (time d (flat 630)+25)*q 1+f 1 ≤ 1281*w+h 1+1281*e at c
  simp only [flatTime,Nat.reduceAdd] at a b c
  omega

/-- Board offset plus common function of block count. The clock is
nominal. These four rows form a 2 by 2 contrast, eliminating both. -/
theorem fourLimit {d : Delays} {m e : Nat} {f h j k : Nat → Nat}
    (r : Relative four d (254*m) e (fun _ => 125*m) (plusGrid f h) (plusGrid j k)) :
    43279*m ≤ 5023*e := by
  have a := (r trial352 (by simp [four])).1
  have b := (r trial560 (by simp [four])).2
  have c := (r trial882 (by simp [four])).1
  have l := (r trial2 (by simp [four])).2
  change 1375*(254*m)+(j 0+k 37) ≤ (time d (flat 630)+25)*(125*m)+(f 0+h 37)+1375*e at a
  change (time d (flat 379)+25)*(125*m)+(f 1+h 37) ≤ 1120*(254*m)+(j 1+k 37)+1120*e at b
  change 1312*(254*m)+(j 1+k 148) ≤ (time d (flat 494)+84)*(125*m)+(f 1+h 148)+1312*e at c
  change (time d (flat 379)+83)*(125*m)+(f 0+h 148) ≤ 1216*(254*m)+(j 0+k 148)+1216*e at l
  simp only [flatTime,Nat.reduceAdd] at a b c l
  omega

theorem twoLimit {d : Delays} {m e : Nat} {f h : Nat → Nat}
    (r : Relative panel d (254*m) e (fun _ => 125*m) (byGroup f) (byGroup h)) :
    18639*m ≤ 2559*e := by
  have a := (r trial352 (listed (by decide +kernel))).1
  have b := (r trial288 (listed (by decide +kernel))).2
  change 1375*(254*m)+h 37 ≤ (time d (flat 630)+25)*(125*m)+f 37+1375*e at a
  change (time d (flat 391)+25)*(125*m)+f 37 ≤ 1184*(254*m)+h 37+1184*e at b
  simp only [flatTime,Nat.reduceAdd] at a b
  omega

#print axioms threeLimit
#print axioms fourLimit
#print axioms twoLimit
end RankStudy.Units
