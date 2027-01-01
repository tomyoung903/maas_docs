import Counter
namespace Grain
open SmallGrid ChoiceStudy
set_option maxHeartbeats 7200000
set_option maxRecDepth 18000

def band (t : Test) := t.scalar - t.slow
def step (t : Test) := t.slow - t.legacy

def limits (x : Index) : Bool :=
  let t := x.test
  decide (0 ≤ band t ∧ band t ≤ 139 ∧
    (band t ≥ 131 → (x.profile = .even ∧ 77 ≤ step t ∧ step t ≤ 94 ∧
       ((band t = 139 ∧ t.slow = 538) ∨ (band t ≤ 134 ∧ 550 ≤ t.slow ∧ t.slow ≤ 563)))) ∧
    (band t ≤ 8 → 0 ≤ step t ∧ step t ≤ 144) ∧
    0 ≤ t.legacy - t.rate ∧ t.legacy - t.rate ≤ 25 ∧
    -3 ≤ t.merge - t.pipe ∧ t.merge - t.pipe ≤ 18 ∧
    -17 ≤ t.slow - t.merge ∧ t.slow - t.merge ≤ 94 ∧
    0 ≤ t.slow - t.pipe ∧ t.slow - t.pipe ≤ 94 ∧
    0 < t.legacy ∧ 0 < t.rate ∧ 0 < t.pipe ∧ 0 < t.merge ∧ 0 < t.slow ∧ 0 < t.scalar)

theorem checked (a : Pool) : (suite a).all limits = true := by
  cases a <;> decide +kernel

theorem evenBounds {n : Nat} (g : ticksOK n) :
    16 ≤ (shortClock .even n : Int) ∧ (shortClock .even n : Int) ≤ 83 := by
  have gt : (List.range 149).all (fun i => decide (i = 0 ∨
      (16 ≤ shortClock .even i ∧ shortClock .even i ≤ 83))) = true := by decide +kernel
  unfold ticksOK at g
  have h := List.all_eq_true.mp gt n (List.mem_range.mpr (by omega))
  simp only [decide_eq_true_eq] at h
  omega

def admissibleData (q : Query) :=
  let t := q.op
  0 ≤ band t ∧ band t ≤ 139 ∧
  (band t ≥ 131 → 77 ≤ step t ∧ step t ≤ 94 ∧
    ((band t = 139 ∧ 554 ≤ t.slow+q.grid ∧ t.slow+q.grid ≤ 621) ∨
     (band t ≤ 134 ∧ 566 ≤ t.slow+q.grid ∧ t.slow+q.grid ≤ 646))) ∧
  (band t ≤ 8 → 0 ≤ step t ∧ step t ≤ 144)

theorem data {a : Pool} {q : Query} (v : admissible a q) : admissibleData q := by
  obtain ⟨x,i,n,j,rfl⟩ := v
  have p := List.all_eq_true.mp (checked a) x i
  simp only [limits,decide_eq_true_eq] at p
  simp only [admissibleData,experiment]
  refine ⟨p.1,p.2.1,?_,p.2.2.2.1⟩
  intro h
  obtain ⟨w,b,c,d⟩ := p.2.2.1 h
  rw [w]
  have r := evenBounds j
  exact ⟨b,c,by omega⟩

theorem positive {a : Pool} {q : Query} (v : admissible a q) {w : World}
    (g : good w) : 0 < forecast q w := by
  obtain ⟨x,i,n,_,rfl⟩ := v
  have p := List.all_eq_true.mp (checked a) x i
  simp only [limits,decide_eq_true_eq] at p
  have y : 0 < x.test.base w.law := by
    cases w.law <;> simp only [Test.base] <;> omega
  simp only [forecast,signal,experiment]
  unfold good at g
  omega

theorem physical {a : Pool} {q : Query} (v : admissible a q) {w : World} (g : good w)
    (k : Int) : countFrom q w k ↔
      0 ≤ k ∧ Stamp.recorded 32512 (forecast q w).toNat k.toNat := by
  have p := positive v g
  rw [←phase]
  unfold countFrom displays W
  omega

def shifted (l : Law) (o : Int) : World := ⟨l,0,o⟩

theorem emptyLag (q : Query) (l : Law) (o : Int) :
    forecast q (shifted l o) = 500*(q.op.base l+q.grid) + 125*o := by
  have t : 0 ≤ q.op.knee l := by
    unfold Test.knee
    split
    · decide
    · split <;> decide
  simp only [forecast,signal,shifted]
  omega

def chosen (l : Law) :=
  shifted l (match l with | .pipe | .merge => 160 | _ => 0)

theorem validChoice (l : Law) : good (chosen l) := by
  cases l <;> simp [chosen,shifted,good]

def floorFor (q : Query) (g : Group) : Int :=
  let x := fun l => forecast q (chosen l)
  match g with
  | .early => min (x .legacy) (x .rate)
  | .packed => min (x .pipe) (min (x .merge) (x .slowpack))
  | .scalar => x .scalarpack

def response (q : Query) (g : Group) := (floorFor q g + W-1)/W

theorem answer {a : Pool} {q : Query} (v : admissible a q) (r : Law) :
    countFrom q (chosen r) (response q (group r)) := by
  obtain ⟨x,i,n,_,rfl⟩ := v
  have p := List.all_eq_true.mp (checked a) x i
  simp only [limits,decide_eq_true_eq] at p
  have h : floorFor (experiment x n) (group r) ≤ forecast (experiment x n) (chosen r) ∧
      forecast (experiment x n) (chosen r) < floorFor (experiment x n) (group r)+W := by
    cases r <;> simp only [floorFor,group,chosen,emptyLag,experiment,Test.base,W] <;> omega
  unfold countFrom response displays W
  unfold W at h
  omega

theorem obstruction {a : Pool} (r s : Law) (e : group r = group s) :
    ∃ u v : World, good u ∧ good v ∧ u.law = r ∧ v.law = s ∧
      ∀ q, admissible a q → commonCode q u v := by
  refine ⟨chosen r,chosen s,validChoice r,validChoice s,rfl,rfl,?_⟩
  intro q i
  exact ⟨response q (group r),answer i r,by rw [e]; exact answer i s⟩

#print axioms data
#print axioms physical
#print axioms obstruction
end Grain
