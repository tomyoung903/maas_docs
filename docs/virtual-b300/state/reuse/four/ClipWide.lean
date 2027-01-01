import ClipWideB00
import ClipWideB01
import ClipWideB02
import ClipWideB03
import ClipWideB04
import ClipWideB05
import ClipWideB06
import ClipWideB07
import ClipWideB08
import ClipWideB09
import ClipWideB10
import ClipWideB11
import ClipWideB12
import ClipWideB13
import ClipWideB14
import ClipWideB15
import ClipWideB16
import ClipWideB17
import ClipWideB18
import ClipWideB19
import ClipWideB20
import ClipWideB21
set_option maxHeartbeats 80000000
set_option maxRecDepth 32768
open SectorLife.WarmClock Retained.Clip
namespace ClipWide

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
    177*d ≤ e*374 := by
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
  have bad : (d-e)*17632 ≤ (d+e)*6304 :=
    lower (a:=⟨2621440,17632,18368⟩) (b:=⟨0,6048,6304⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force1 {c e d : Nat} (ok : admit board c e d) (cut : 131073=0 ∨ c < 131073) :
    43*d ≤ e*95 := by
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
  have bad : (d-e)*15456 ≤ (d+e)*5824 :=
    lower (a:=⟨2621440,15456,16417⟩) (b:=⟨131072,5504,5824⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force2 {c e d : Nat} (ok : admit board c e d) (cut : 262145=0 ∨ c < 262145) :
    73*d ≤ e*199 := by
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
  have bad : (d-e)*13056 ≤ (d+e)*6048 :=
    lower (a:=⟨2621440,13056,13728⟩) (b:=⟨262144,5312,6048⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force3 {c e d : Nat} (ok : admit board c e d) (cut : 327681=0 ∨ c < 327681) :
    2207*d ≤ e*8929 := by
  have inBoard : row1 ∈ board := by
    unfold board
    apply List.mem_append.mpr;left
    unfold part0
    iterate 1 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 327680 := by omega
  have bad : (d-e)*5568 ≤ (d+e)*3361 :=
    lower (a:=⟨2621440,5568,6144⟩) (b:=⟨327680,3104,3361⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force4 {c e d : Nat} (ok : admit board c e d) (cut : 393217=0 ∨ c < 393217) :
    27*d ≤ e*113 := by
  have inBoard : row0 ∈ board := by
    unfold board
    apply List.mem_append.mpr;left
    unfold part0
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 393216 := by omega
  have bad : (d-e)*4480 ≤ (d+e)*2752 :=
    lower (a:=⟨2621440,4480,4768⟩) (b:=⟨393216,2496,2752⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force5 {c e d : Nat} (ok : admit board c e d) (cut : 524289=0 ∨ c < 524289) :
    27*d ≤ e*154 := by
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
  have bad : (d-e)*5792 ≤ (d+e)*4064 :=
    lower (a:=⟨1048576,5792,6273⟩) (b:=⟨524288,3648,4064⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force6 {c e d : Nat} (ok : admit board c e d) (cut : 589825=0 ∨ c < 589825) :
    19*d ≤ e*195 := by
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
  have bad : (d-e)*3424 ≤ (d+e)*2816 :=
    lower (a:=⟨2621440,3424,3744⟩) (b:=⟨589824,2368,2816⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force7 {c e d : Nat} (ok : admit board c e d) (cut : 786433=0 ∨ c < 786433) :
    21*d ≤ e*709 := by
  have inBoard : row60 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part2
    iterate 12 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 2621440 = min c 786432 := by omega
  have bad : (d-e)*11680 ≤ (d+e)*11008 :=
    lower (a:=⟨2621440,11680,12128⟩) (b:=⟨786432,9984,11008⟩) (ok _ inBoard)
      (by decide +kernel) (by decide +kernel) collide
  simp only [Nat.sub_mul,Nat.add_mul] at bad
  omega
theorem force8 {c e d : Nat} (ok : admit board c e d) (_cut : 0=0 ∨ c < 0) :
    25*d ≤ e*1187 := by
  have inBoard : row34 ∈ board := by
    unfold board
    apply List.mem_append.mpr;right
    apply List.mem_append.mpr;left
    unfold part1
    iterate 10 apply List.mem_cons_of_mem
    exact List.mem_cons_self
  have collide : min c 524288 = min c 524288 := by omega
  have bad : (d-e)*19392 ≤ (d+e)*18592 :=
    lower (a:=⟨524288,19392,20320⟩) (b:=⟨524288,18080,18592⟩) (ok _ inBoard)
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
theorem target (c : Nat) : admit board c 3 100 ↔ 589825 ≤ c := by
  rw [frontier _ _ _ (by decide)]
  simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
  omega
theorem sharp (e d : Nat) (pos : 0 < d) : (∃ c, admit board c e d) ↔ 25*d ≤ e*1187 := by
  constructor
  · rintro ⟨c,h⟩;exact force8 h (.inl rfl)
  · intro h; refine ⟨786433,(frontier _ _ _ pos).mpr ?_⟩
    simp only [demand,rules,List.forall_mem_cons,nilCut,and_true]
    omega
#print axioms frontier
#print axioms sharp
#print axioms target
end ClipWide
