import WindowFlat
/-!
A fixed capacity per SM in nonnegative whole 32-byte sectors. There is
one 16-sector read per warp and there are no block replacements. Below
16 sectors no first read fits. Zero is not a sentinel for unlimited here.
-/
namespace Distributed.Widths.Device
open VectorCompose VectorTail VectorMiss
set_option maxRecDepth 50000
set_option maxHeartbeats 4000000

def width (w c : Nat) := min w (c/16)
def normal (w : Nat) (a : Plan) := a.map (width w)
def holds (n : Nat) (a : Plan) := a.length = n ∧ ∀ c ∈ a, 16 ≤ c
def pinned (a b : Plan) := holds 12 a ∧ holds 136 b
def trace (w : Nat) (a : Plan) := a.map (fun c => project (some c) w)
def assembly (a b : Plan) := trace 24 a ++ trace 28 b
def openPair (a b : Plan) := (∀ c ∈ a, 32 ≤ c) ∧ (∀ c ∈ b, 32 ≤ c)

theorem norm {a : Plan} {n w : Nat} (h : holds n a) (p : 0 < w) :
    domain n w (normal w a) := by
  refine ⟨by simp [normal,h.1],?_⟩
  intro k mem
  obtain ⟨c,m,rfl⟩ := List.mem_map.mp mem
  have := h.2 c m
  unfold width
  omega

theorem normalize (c w : Nat) : project (some c) w = sample w (width w c) := by
  unfold sample project slots width
  simp only
  rw [show min w (16 * min w (c/16) / 16) = min w (c/16) by omega]

theorem below (w c : Nat) (h : 0 < w) : slots (some c) w = 0 ↔ c < 16 := by
  simp only [slots]
  omega

variable {a b : Plan} {xs : Batch}
theorem glue {a b c d : Group} (h : a = c) (v : b = d) : a++b = c++d := by rw [h,v]
theorem remap (h : pinned a b) :
    admitted (normal 24 a) (normal 28 b) ∧
    assembly a b = chip (normal 24 a) (normal 28 b) := by
  have l := norm h.1 (by decide : 0 < 24)
  have r := norm h.2 (by decide : 0 < 28)
  refine ⟨⟨l,r⟩,?_⟩
  simp only [assembly,trace,chip,light,heavy,normal,List.map_map,Function.comp_def]
  refine glue ?_ ?_
  · apply List.map_congr_left
    intro c m
    have ok := h.1.2 c m
    rw [normalize]
    exact (row24Valid (width 24 c) (by unfold width;omega) (by unfold width;omega)).1
  · apply List.map_congr_left
    intro c m
    have ok := h.2.2 c m
    rw [normalize]
    exact (row28Valid (width 28 c) (by unfold width;omega) (by unfold width;omega)).1

theorem labels :
    (∀ k : Fin 25, 1 ≤ k.val →
      ((row24 k.val).2.1 < 7632 ↔ 2 ≤ k.val) ∧ mark (row24 k.val) = 0) ∧
    (∀ k : Fin 29, 1 ≤ k.val →
      ((row28 k.val).2.1 < 7632 ↔ 2 ≤ k.val) ∧ mark (row28 k.val) = if k.val = 2 then 1 else 0) :=
  by decide +kernel

theorem local24 (c : Nat) (h : 16 ≤ c) :
    ((project (some c) 24).2.1 < 7632 ↔ 32 ≤ c) ∧ mark (project (some c) 24) = 0 := by
  have lo : 1 ≤ width 24 c := by unfold width; omega
  have hi : width 24 c ≤ 24 := by unfold width; omega
  rw [normalize,(row24Valid _ lo hi).1]
  have f := labels.1 ⟨width 24 c, by omega⟩ lo
  exact ⟨f.1.trans (by change 2 ≤ width 24 c ↔ _;unfold width;omega),f.2⟩

theorem local28 (c : Nat) (h : 16 ≤ c) :
    ((project (some c) 28).2.1 < 7632 ↔ 32 ≤ c) ∧
    mark (project (some c) 28) = if 32 ≤ c ∧ c < 48 then 1 else 0 := by
  have lo : 1 ≤ width 28 c := by unfold width; omega
  have hi : width 28 c ≤ 28 := by unfold width; omega
  rw [normalize,(row28Valid _ lo hi).1]
  obtain ⟨f,g⟩ := labels.2 ⟨width 28 c,by omega⟩ lo
  change mark (row28 (width 28 c)) = if width 28 c=2 then 1 else 0 at g
  refine ⟨f.trans (by change 2 ≤ width 28 c ↔ _;unfold width;omega),?_⟩
  rw [g]
  unfold width
  split <;> split <;> omega

def exactlyTwo (b : Plan) := b.countP (fun q => decide (32 ≤ q ∧ q < 48))

theorem twoHeavy (h : ∀ c ∈ b, 16 ≤ c) : twoCount (trace 28 b) = exactlyTwo b := by
  induction b with
  | nil => rfl
  | cons c b ih =>
    have prev := ih (fun _ m => h _ (List.mem_cons_of_mem _ m))
    have now := (local28 _ (h c (by simp))).2
    unfold exactlyTwo at *
    rw [show trace 28 (c::b) = project (some c) 28 :: trace 28 b by rfl,
        twoCount,now,prev,List.countP_cons,Nat.add_comm]
    simp only [decide_eq_true_eq]

theorem twoAll (h : ∀ c ∈ a, 16 ≤ c) (ps : Group) : twoCount (trace 24 a ++ ps) = twoCount ps := by
  induction a with
  | nil => rfl
  | cons c a ih =>
    have prev := ih (fun _ m => h _ (List.mem_cons_of_mem _ m))
    rw [show trace 24 (c::a) = project (some c) 24 :: trace 24 a by rfl,
        List.cons_append,twoCount,(local24 _ (h c (by simp))).2,prev,Nat.zero_add]

theorem noOne (h : pinned a b) : noSingle (assembly a b) ↔ openPair a b := by
  have d : noSingle (assembly a b) ↔ drain (assembly a b) ≤ 7631 := by
    unfold noSingle;omega
  rw [d,limits]
  constructor
  · intro ok
    constructor
    · intro c m
      have u := ok (project (some c) 24)
        (List.mem_append.mpr (Or.inl (List.mem_map.mpr ⟨c,m,rfl⟩)))
      exact (local24 c (h.1.2 _ m)).1.mp (by omega)
    · intro c m
      have u := ok (project (some c) 28)
        (List.mem_append.mpr (Or.inr (List.mem_map.mpr ⟨c,m,rfl⟩)))
      exact (local28 c (h.2.2 _ m)).1.mp (by omega)
  · intro ok p m
    rcases List.mem_append.mp m with z|z
    · obtain ⟨c,w,rfl⟩ := List.mem_map.mp z
      have u := (local24 c (h.1.2 _ w)).1.mpr (ok.1 c w)
      omega
    · obtain ⟨c,w,rfl⟩ := List.mem_map.mp z
      have u := (local28 c (h.2.2 _ w)).1.mpr (ok.2 c w)
      omega

theorem sharpGap (h : pinned a b) (c : calendar (work (assembly a b)) xs)
    (m : Nat) (obs : compatible 0 m) :
    Hit zero xs ∧ 2750 ≤ elapsed (assembly a b) xs ∧ elapsed (assembly a b) xs ≤ 8837 ∧
    259*m ≤ 2592*delta (ns (elapsed (assembly a b) xs)) m ∧
    (100*delta (ns (elapsed (assembly a b) xs)) m ≤ 10*m ↔
        m=2592 ∧ openPair a b ∧ 133 ≤ exactlyTwo b) := by
  have g : grid (assembly a b) := by rw [(remap h).2];exact ready (remap h).1
  have val := missed g c m obs
  have count : twoCount (assembly a b) = exactlyTwo b := (twoAll h.1.2 _).trans (twoHeavy h.2.2)
  rw [noOne h,count] at val
  exact ⟨allHit g c,bound g c,globalMax g c,val⟩
#print axioms below
#print axioms remap
#print axioms sharpGap
end Distributed.Widths.Device
