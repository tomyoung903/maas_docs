import Population
/-! A small frontier suffices to bound any monotone prediction. The
passing region itself need not be downward closed. -/
namespace RankStudy
set_option maxHeartbeats 2800000
set_option maxRecDepth 22000

def corner : Delays := ⟨33,30,29⟩
def corners : List Delays :=
  [corner,⟨34,29,29⟩,⟨35,28,29⟩,⟨36,27,29⟩,⟨37,26,29⟩,⟨38,22,29⟩,⟨39,18,29⟩]

def allowed (d : Delays) :=
  decide (d.e ≤ 39 ∧ d.r ≤ 30 ∧ d.s ≤ 29 ∧ threshold d.e d.r region ≤ d.s)

theorem accepted (d : Delays) : allowed d = true ↔ Pass panel d :=
  by rw [allowed,decide_eq_true_eq,inRegion]

theorem positiveCorner {p : Delays} (h : p ∈ corners) : Positive p ∧ Pass panel p := by
  have w : corners.all (fun d =>
      decide (0 < d.e ∧ 0 < d.r ∧ 0 < d.s) && allowed d) = true := by decide +kernel
  obtain ⟨i,j⟩ := Bool.and_eq_true_iff.mp (List.all_eq_true.mp w p h)
  have p' := of_decide_eq_true i
  exact ⟨p',(accepted _).mp j⟩

theorem jointLimits {d : Delays} (pass : Pass panel d) :
    Under d ceiling ∧ d.e+d.r ≤ 63 ∧ 4*d.e+d.r ≤ 174 := by
  have h := (transformed _).mp pass
  have u := h ⟨96,82,1⟩ (by simp [basis])
  have v := h ⟨95,103,1⟩ (by simp [basis])
  change time d fn82 + 1 ≤ time d (flat 658) at u
  change time d fn103 + 1 ≤ time d (flat 594) at v
  rw [flatTime] at u v
  have a := pieceBound (show (⟨466,3,3,0⟩ : Piece) ∈ fn82 from by simp [fn82]) d
  have b := pieceBound (show (⟨419,4,1,0⟩ : Piece) ∈ fn103 from by simp [fn103]) d
  simp only [price,Nat.zero_mul,Nat.add_zero,Nat.one_mul] at a b
  exact ⟨limited h,by omega,by omega⟩

theorem upperCorners {d : Delays} (pass : Pass panel d) :
    ∃ p ∈ corners, Under d p := by
  have h := jointLimits pass
  simp only [Under,ceiling] at h
  by_cases k39 : d.e = 39
  · exact ⟨⟨39,18,29⟩,by simp [corners],by simp only [Under];omega⟩
  by_cases k38 : d.e = 38
  · exact ⟨⟨38,22,29⟩,by simp [corners],by simp only [Under];omega⟩
  by_cases k37 : d.e = 37
  · exact ⟨⟨37,26,29⟩,by simp [corners],by simp only [Under];omega⟩
  by_cases k36 : d.e = 36
  · exact ⟨⟨36,27,29⟩,by simp [corners],by simp only [Under];omega⟩
  by_cases k35 : d.e = 35
  · exact ⟨⟨35,28,29⟩,by simp [corners],by simp only [Under];omega⟩
  by_cases k34 : d.e = 34
  · exact ⟨⟨34,29,29⟩,by simp [corners],by simp only [Under];omega⟩
  exact ⟨corner,by simp [corners],by simp only [Under,corner];omega⟩

theorem sharpCaps :
    (∀ d, Pass panel d → d.e ≤ 39 ∧ d.r ≤ 30 ∧ d.s ≤ 29) ∧
    (∃ d, Positive d ∧ Pass panel d ∧ d.e = 39) ∧
    (∃ d, Positive d ∧ Pass panel d ∧ d.r = 30 ∧ d.s = 29) := by
  have a := positiveCorner (show (⟨39,18,29⟩ : Delays) ∈ corners by simp [corners])
  have b := positiveCorner (show corner ∈ corners by simp [corners])
  exact ⟨fun _ h => (jointLimits h).1,⟨_,a.1,a.2,rfl⟩,⟨_,b.1,b.2,rfl,rfl⟩⟩

def difference (x y : Nat) := x-y + (y-x)
def distance (d : Delays) :=
  difference d.e 38 + difference d.r 42 + difference d.s 40
def maximumMove (d : Delays) :=
  max (difference d.e 38) (max (difference d.r 42) (difference d.s 40))

theorem moves : (∀ d, Pass panel d → 28 ≤ distance d ∧ 12 ≤ maximumMove d) ∧
    (Positive corner ∧ Pass panel corner ∧ distance corner = 28 ∧ maximumMove corner = 12) := by
  have a := positiveCorner (show corner ∈ corners by simp [corners])
  refine ⟨?_,⟨a.1,a.2,rfl,rfl⟩⟩
  intro d h
  have k := jointLimits h
  simp only [Under,ceiling] at k
  simp only [distance,maximumMove,difference]
  omega

theorem notDownward :
    Pass panel corner ∧ Under ⟨33,30,1⟩ corner ∧ ¬Pass panel ⟨33,30,1⟩ := by
  rw [← accepted,← accepted]
  unfold Under
  decide +kernel

#print axioms upperCorners
#print axioms moves
#print axioms sharpCaps
end RankStudy
