import SameScan
import ReturnProof

/-!
Two sizes of the same program. All claims refer to the declared virtual
machine or to an explicit relaxation. The wave barrier is a hypothesis.
Time comparisons are rational, with d ticks of the reporting scale per
nanosecond. Forecast corrections may be nonnegative and nondecreasing.
-/
namespace Same
open Fabric Fabric.ReturnPath

/-- The positive work of just one issued read gives the infinite tail
    condition, even if no later choice is scheduled promptly. -/
def modeled (l a b : Nat) : Prop :=
  (l < 4096 ∧ represents l a b) ∨ (4096 ≤ l ∧ l+1 ≤ a)

theorem tail_rule (p : Setup) (s : State) (e : Choice) (l b : Nat) (xs : List Choice)
    (long : 4096 ≤ l) (read : returns (opAt p s e) = true) (work : 0 < (opAt p s e).work) :
    modeled l (max ((runFrom p l s (e::xs)).lastIssue+1) (runFrom p l s (e::xs)).drain) b :=
  .inr ⟨long,Nat.le_trans (long_tail _ _ _ _ _ read work) (Nat.le_max_right _ _)⟩

def correction (d a b p q : Nat) : Prop :=
  0 < d ∧ 125*a*d ≤ 254*p ∧ 254*p + 125*b*d ≤ 254*q + 125*a*d

def misses (num den d p q : Nat) :=
  den*p ≤ (den-num)*1312*d ∨ (den+num)*3552*d ≤ den*q ∨ (den+num)*1312*d ≤ den*p

theorem gaps {l a b : Nat} (m : modeled l a b) :
    4097 ≤ a ∨ a + 6629 ≤ b := by
  rcases m with ⟨_,w⟩|⟨_,_⟩
  · obtain ⟨rfl,rfl⟩ := shape w
    unfold smallTime largeTime fullTime tailTime
    omega
  · omega

theorem equality_range {l a b : Nat} (m : represents l a b) :
    a+6629 = b ↔ 209 ≤ l ∧ l ≤ 876 := by
  obtain ⟨rfl,rfl⟩ := shape m
  unfold smallTime largeTime fullTime tailTime
  omega

theorem scale_gap {a b d p q n : Nat} (ok : correction d a b p q)
    (g : 4097 ≤ a ∨ a+n ≤ b) :
    125*4097*d ≤ 254*p ∨ 254*p+125*n*d ≤ 254*q := by
  unfold correction at ok
  rcases g with x|x <;> have h := Nat.mul_le_mul_right d x <;>
    simp only [Nat.add_mul,Nat.mul_assoc] at h ok ⊢ <;> omega

theorem median_floor {l a b d p q : Nat}
    (m : modeled l a b) (ok : correction d a b p q) :
    misses 259665 1235456 d p q := by
  have g := scale_gap ok (gaps m)
  unfold misses
  omega

theorem sharp :
    ∃ l a b d p q, modeled l a b ∧ correction d a b p q ∧
      254*p + 125*b*d = 254*q + 125*a*d ∧
      1235456*p = (1235456-259665)*1312*d ∧
      (1235456+259665)*3552*d = 1235456*q := by
  obtain ⟨a,b,w⟩ := complete 209 (by decide)
  obtain ⟨rfl,rfl⟩ := shape w
  refine ⟨209,_,_,1235456,(1235456-259665)*1312,(1235456+259665)*3552,
    Or.inl ⟨by decide,w⟩,?_⟩
  unfold correction
  decide +kernel

/-- Positive waves. Each element is (resident warp count, duration).
    After 50 compulsory prefix ticks the link must serve two loads and
    one store of 512 bytes per warp. The response to the last load
    must also arrive. These are separate inequalities, not a sum
    of full traffic time and read latency. -/
def batch (l : Nat) (r : Nat × Nat) : Prop :=
    0 < r.1 ∧ r.1 ≤ 148*64 ∧
    50*7672320000 + r.1*1536*2032000 ≤ r.2*7672320000 ∧
    (50+l)*7672320000 + r.1*1024*2032000 ≤ r.2*7672320000

def waveMachine (l a b : Nat) (ws : List (Nat × Nat)) : Prop :=
  (l < 4096 ∧ (∃ b₀, represents l a b₀) ∧
    (∀ w ∈ ws, batch l w) ∧ (ws.map Prod.fst).sum = 16384 ∧ (ws.map Prod.snd).sum = b) ∨
  (4096 ≤ l ∧ l+1 ≤ a)

/-- The 50 ticks are decoded issue gaps for operations 0 through 13.
    The first global read is operation 14, counting from zero. -/
theorem prefix_ticks :
    ([1,1,1,5,1,3,13,5,1,8,1,4,4,2] : List Nat).sum = 50 := by decide +kernel

theorem waves_add {l : Nat} {ws : List (Nat × Nat)} (ok : ∀ w ∈ ws, batch l w) :
    (ws.map Prod.fst).sum ≤ ws.length*(148*64) ∧
    ws.length*50*7672320000 + (ws.map Prod.fst).sum*1536*2032000 ≤
      (ws.map Prod.snd).sum*7672320000 ∧
    (ws.length*50+ws.length*l)*7672320000 + (ws.map Prod.fst).sum*1024*2032000 ≤
      (ws.map Prod.snd).sum*7672320000 := by
  induction ws with
  | nil => simp
  | cons v vs ih =>
    have h := ok v List.mem_cons_self
    have r := ih (fun w m => ok w (List.mem_cons_of_mem _ m))
    unfold batch at h
    simp only [List.map_cons,List.sum_cons,List.length_cons,Nat.add_mul,Nat.one_mul] at h r ⊢
    omega

/-- No particular block partition, load order or placement in the large
    launch is assumed. 16,384 warps cannot all reside at once. -/
theorem wave_limit {l a b : Nat} {ws : List (Nat × Nat)}
    (m : waveMachine l a b ws) :
    4097 ≤ a ∨ (a + 5262 ≤ b ∧ (3 ≤ ws.length → a + 5683 ≤ b)) := by
  rcases m with ⟨_,⟨u,w⟩,ok,n,t⟩|⟨_,_⟩
  · have h := waves_add ok
    rw [n,t] at h
    have atLeast : 2 ≤ ws.length := by omega
    have repay := Nat.mul_le_mul_right l atLeast
    have ap := (shape w).1
    unfold smallTime at ap
    right
    constructor
    · omega
    · intro three
      have := Nat.mul_le_mul_right l three
      omega
  · omega

theorem two_wave_floor {l a b d p q : Nat} {ws : List (Nat × Nat)}
    (m : waveMachine l a b ws) (ok : correction d a b p q) :
    misses 88790 1235456 d p q := by
  have g := scale_gap (n:=5262) ok (by have := wave_limit m; omega)
  unfold misses
  omega

theorem three_wave_floor {l a b d p q : Nat} {ws : List (Nat × Nat)}
    (m : waveMachine l a b ws) (three : 3 ≤ ws.length) (ok : correction d a b p q) :
    misses 141415 1235456 d p q := by
  have gap : 4097 ≤ a ∨ a+5683 ≤ b := (wave_limit m).imp_right (fun h => h.2 three)
  have g := scale_gap ok gap
  unfold misses
  omega

def band (r prediction actual : Nat) : Prop :=
  (100-r)*actual ≤ 100*prediction ∧ 100*prediction ≤ (100+r)*actual

/-- Extreme observations shifted independently by 11 ns still reject
    the exact scheduler at 20%. The two relaxed statements use the same
    input intervals and reject 6% and 10% respectively. -/
theorem sample_limit {l a b d p q x y : Nat} (m : modeled l a b) (ok : correction d a b p q)
    (sx : 1269*d ≤ x) (sy : y ≤ 3564*d) (cx : x ≤ 1355*d) :
    ¬ (band 20 p x ∧ band 20 q y) := by
  have g := scale_gap ok (gaps m)
  obtain ⟨_,_,_⟩ := ok
  unfold band
  omega

theorem sample_relaxed {l a b d p q x y : Nat} {ws : List (Nat × Nat)}
    (m : waveMachine l a b ws) (ok : correction d a b p q)
    (sx : 1269*d ≤ x) (sy : y ≤ 3564*d) (cx : x ≤ 1355*d) :
    ¬ (band 6 p x ∧ band 6 q y) ∧
      (3 ≤ ws.length → ¬ (band 10 p x ∧ band 10 q y)) := by
  have gap := wave_limit m
  have dd := ok.1
  constructor
  · have g := scale_gap (n:=5262) ok (by omega)
    unfold band
    omega
  · intro three
    have g := scale_gap (n:=5683) ok (gap.imp_right (fun h => h.2 three))
    unfold band
    omega

#print axioms tail_rule
#print axioms median_floor
#print axioms sharp
#print axioms two_wave_floor
#print axioms three_wave_floor
#print axioms sample_limit
#print axioms sample_relaxed
end Same
