import ClipRangeB00
import ClipRangeB01
import ClipRangeB02
import ClipRangeB03
import ClipRangeB04
import ClipRangeB05
import ClipRangeB06
import ClipRangeB07
import ClipRangeB08
import ClipRangeB09
import ClipRangeB10
import ClipRangeB11
import ClipRangeB12
import ClipRangeB13
import ClipRangeB14
import ClipRangeB15
import ClipRangeB16
import ClipRangeB17
import ClipRangeB18
import ClipRangeB19
import ClipRangeB20
import ClipRangeB21
set_option maxHeartbeats 80000000
set_option maxRecDepth 32768
open SectorLife.WarmClock Retained.Clip
namespace ClipRange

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
    89*d ≤ e*187 := by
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
  have bad : (d-e)*17664 ≤ (d+e)*6272 :=
    lower (a:=⟨2621440,17664,18336⟩) (b:=⟨0,6080,6272⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force1 {c e d : Nat} (ok : admit board c e d) (cut : 131073=0 ∨ c < 131073) :
    303*d ≤ e*665 := by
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
  have collide : min c 2621440 = min c 131072 := by omega
  have bad : (d-e)*15488 ≤ (d+e)*5792 :=
    lower (a:=⟨2621440,15488,16385⟩) (b:=⟨131072,5536,5792⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force2 {c e d : Nat} (ok : admit board c e d) (cut : 262145=0 ∨ c < 262145) :
    221*d ≤ e*597 := by
  have inBoard : row137 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part5
    iterate 17 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 262144 := by omega
  have bad : (d-e)*13088 ≤ (d+e)*6016 :=
    lower (a:=⟨2621440,13088,13696⟩) (b:=⟨262144,5344,6016⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force3 {c e d : Nat} (ok : admit board c e d) (cut : 327681=0 ∨ c < 327681) :
    2271*d ≤ e*8929 := by
  have inBoard : row1 ∈ board := by
    unfold board
    apply List.mem_append.mpr;left
    unfold part0
    iterate 1 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 327680 := by omega
  have bad : (d-e)*5600 ≤ (d+e)*3329 :=
    lower (a:=⟨2621440,5600,6112⟩) (b:=⟨327680,3136,3329⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force4 {c e d : Nat} (ok : admit board c e d) (cut : 393217=0 ∨ c < 393217) :
    28*d ≤ e*113 := by
  have inBoard : row0 ∈ board := by
    unfold board
    apply List.mem_append.mpr;left
    unfold part0
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 393216 := by omega
  have bad : (d-e)*4512 ≤ (d+e)*2720 :=
    lower (a:=⟨2621440,4512,4736⟩) (b:=⟨393216,2528,2720⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force5 {c e d : Nat} (ok : admit board c e d) (cut : 524289=0 ∨ c < 524289) :
    2*d ≤ e*11 := by
  have inBoard : row217 ∈ board := by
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
    iterate 1 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 1048576 = min c 524288 := by omega
  have bad : (d-e)*5824 ≤ (d+e)*4032 :=
    lower (a:=⟨1048576,5824,6241⟩) (b:=⟨524288,3680,4032⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force6 {c e d : Nat} (ok : admit board c e d) (cut : 589825=0 ∨ c < 589825) :
    7*d ≤ e*65 := by
  have inBoard : row252 ∈ board := by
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
    apply List.mem_append.mpr;left
    unfold part10
    iterate 12 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 589824 := by omega
  have bad : (d-e)*3456 ≤ (d+e)*2784 :=
    lower (a:=⟨2621440,3456,3712⟩) (b:=⟨589824,2400,2784⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force7 {c e d : Nat} (ok : admit board c e d) (cut : 786433=0 ∨ c < 786433) :
    23*d ≤ e*709 := by
  have inBoard : row60 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part2
    iterate 12 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 786432 := by omega
  have bad : (d-e)*11712 ≤ (d+e)*10976 :=
    lower (a:=⟨2621440,11712,12096⟩) (b:=⟨786432,10016,10976⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force8 {c e d : Nat} (ok : admit board c e d) (_cut : 0=0 ∨ c < 0) :
    27*d ≤ e*1187 := by
  have inBoard : row34 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part1
    iterate 10 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 524288 = min c 524288 := by omega
  have bad : (d-e)*19424 ≤ (d+e)*18560 :=
    lower (a:=⟨524288,19424,20288⟩) (b:=⟨524288,18112,18560⟩) (ok _ inBoard)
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
theorem target (c : Nat) : admit board c 3 100 ↔ 786433 ≤ c := by
  rw [frontier _ _ _ (by decide)]
  simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
  omega
theorem sharp (e d : Nat) (pos : 0 < d) : (∃ c, admit board c e d) ↔ 27*d ≤ e*1187 := by
  constructor
  · rintro ⟨c,h⟩;exact force8 h (.inl rfl)
  · intro h; refine ⟨786433,(frontier _ _ _ pos).mpr ?_⟩
    simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
    omega
#print axioms frontier
#print axioms sharp
#print axioms target
end ClipRange
