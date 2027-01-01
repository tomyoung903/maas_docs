import ClipMedianB00
import ClipMedianB01
import ClipMedianB02
import ClipMedianB03
import ClipMedianB04
import ClipMedianB05
import ClipMedianB06
import ClipMedianB07
import ClipMedianB08
import ClipMedianB09
import ClipMedianB10
import ClipMedianB11
import ClipMedianB12
import ClipMedianB13
import ClipMedianB14
import ClipMedianB15
import ClipMedianB16
import ClipMedianB17
import ClipMedianB18
import ClipMedianB19
import ClipMedianB20
import ClipMedianB21
set_option maxHeartbeats 80000000
set_option maxRecDepth 32768
open SectorLife.WarmClock Retained.Clip
namespace ClipMedian

def board : List Row := part0 ++ (part1 ++ (part2 ++ (part3 ++ (part4 ++ (part5 ++ (part6 ++ (part7 ++ (part8 ++ (part9 ++ (part10 ++ (part11 ++ (part12 ++ (part13 ++ (part14 ++ (part15 ++ (part16 ++ (part17 ++ (part18 ++ (part19 ++ (part20 ++ (part21)))))))))))))))))))))
theorem feasible {c e d : Nat} (pos : 0 < d) (ok : demand rules c e d) : admit board c e d := by
  unfold board
  refine together (enough ok0 pos ok) ?_
  refine together (enough ok1 pos ok) ?_
  refine together (enough ok2 pos ok) ?_
  refine together (enough ok3 pos ok) ?_
  refine together (enough ok4 pos ok) ?_
  refine together (enough ok5 pos ok) ?_
  refine together (enough ok6 pos ok) ?_
  refine together (enough ok7 pos ok) ?_
  refine together (enough ok8 pos ok) ?_
  refine together (enough ok9 pos ok) ?_
  refine together (enough ok10 pos ok) ?_
  refine together (enough ok11 pos ok) ?_
  refine together (enough ok12 pos ok) ?_
  refine together (enough ok13 pos ok) ?_
  refine together (enough ok14 pos ok) ?_
  refine together (enough ok15 pos ok) ?_
  refine together (enough ok16 pos ok) ?_
  refine together (enough ok17 pos ok) ?_
  refine together (enough ok18 pos ok) ?_
  refine together (enough ok19 pos ok) ?_
  refine together (enough ok20 pos ok) ?_
  exact enough ok21 pos ok

theorem force0 {c e d : Nat} (ok : admit board c e d) (cut : 1=0 ∨ c < 1) :
    184*d ≤ e*375 := by
  have inBoard : row143 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 23 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 0 := by omega
  have bad : (d-e)*17888 ≤ (d+e)*6112 :=
    lower (a:=⟨2621440,17888,17888⟩) (b:=⟨0,6112,6112⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force1 {c e d : Nat} (ok : admit board c e d) (cut : 131073=0 ∨ c < 131073) :
    183*d ≤ e*376 := by
  have inBoard : row143 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 23 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 131072 := by omega
  have bad : (d-e)*17888 ≤ (d+e)*6176 :=
    lower (a:=⟨2621440,17888,17888⟩) (b:=⟨131072,6176,6176⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force2 {c e d : Nat} (ok : admit board c e d) (cut : 262145=0 ∨ c < 262145) :
    158*d ≤ e*337 := by
  have inBoard : row140 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 20 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 262144 := by omega
  have bad : (d-e)*15840 ≤ (d+e)*5728 :=
    lower (a:=⟨2621440,15840,15840⟩) (b:=⟨262144,5728,5728⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force3 {c e d : Nat} (ok : admit board c e d) (cut : 327681=0 ∨ c < 327681) :
    5*d ≤ e*13 := by
  have inBoard : row134 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 14 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 327680 := by omega
  have bad : (d-e)*11520 ≤ (d+e)*5120 :=
    lower (a:=⟨2621440,11520,11520⟩) (b:=⟨327680,5120,5120⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force4 {c e d : Nat} (ok : admit board c e d) (cut : 393217=0 ∨ c < 393217) :
    85*d ≤ e*259 := by
  have inBoard : row133 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 13 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 393216 := by omega
  have bad : (d-e)*11008 ≤ (d+e)*5568 :=
    lower (a:=⟨2621440,11008,11008⟩) (b:=⟨393216,5568,5568⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force5 {c e d : Nat} (ok : admit board c e d) (cut : 458753=0 ∨ c < 458753) :
    3231*d ≤ e*12575 := by
  have inBoard : row218 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part9
    iterate 2 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 458752 := by omega
  have bad : (d-e)*7903 ≤ (d+e)*4672 :=
    lower (a:=⟨2621440,7903,7903⟩) (b:=⟨458752,4672,4672⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force6 {c e d : Nat} (ok : admit board c e d) (cut : 524289=0 ∨ c < 524289) :
    1537*d ≤ e*6401 := by
  have inBoard : row336 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part14
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 524288 := by omega
  have bad : (d-e)*3969 ≤ (d+e)*2432 :=
    lower (a:=⟨2621440,3969,3969⟩) (b:=⟨524288,2432,2432⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force7 {c e d : Nat} (ok : admit board c e d) (cut : 589825=0 ∨ c < 589825) :
    1345*d ≤ e*6593 := by
  have inBoard : row336 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part14
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 589824 := by omega
  have bad : (d-e)*3969 ≤ (d+e)*2624 :=
    lower (a:=⟨2621440,3969,3969⟩) (b:=⟨589824,2624,2624⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force8 {c e d : Nat} (ok : admit board c e d) (_cut : 0=0 ∨ c < 0) :
    1919*d ≤ e*16513 := by
  have inBoard : row136 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 16 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 393216 = min c 393216 := by omega
  have bad : (d-e)*9216 ≤ (d+e)*7297 :=
    lower (a:=⟨393216,9216,9216⟩) (b:=⟨393216,7297,7297⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem nilCut (p : Threshold → Prop) : (∀ x ∈ ([] : Rules), p x) ↔ True := by simp
theorem frontier (c e d : Nat) (pos : 0 < d) : admit board c e d ↔ demand rules c e d := by
  constructor
  · intro h
    simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
    exact ⟨force0 h,force1 h,force2 h,force3 h,force4 h,force5 h,force6 h,force7 h,(fun _ => force8 h (.inl rfl))⟩
  · exact feasible pos
theorem target (c : Nat) : admit board c 3 100 ↔ False := by
  constructor
  · intro h;have := force8 h (.inl rfl);omega
  · intro h;contradiction
theorem sharp (e d : Nat) (pos : 0 < d) : (∃ c, admit board c e d) ↔ 1919*d ≤ e*16513 := by
  constructor
  · rintro ⟨c,h⟩;exact force8 h (.inl rfl)
  · intro h; refine ⟨589825,(frontier _ _ _ pos).mpr ?_⟩
    simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
    omega
#print axioms frontier
#print axioms sharp
#print axioms target
end ClipMedian
