import Thresholds
import Smallest

/-! Count explicit duplicate-free lists, including the open positive
octant and the version allowing zero delays. Use the length of a
contiguous range to count s, avoiding a scan over the 3D box. -/
namespace RankStudy
set_option maxHeartbeats 3500000
set_option maxRecDepth 24000

def span (lo stop : Nat) := List.range' lo (stop-lo)

theorem spanMem {lo stop x : Nat} : x ∈ span lo stop ↔ lo ≤ x ∧ x < stop := by
  simp only [span,List.mem_range',Nat.one_mul]
  constructor
  · rintro ⟨i,h,u⟩
    omega
  · rintro ⟨l,h⟩
    exact ⟨x-lo,by omega,by omega⟩

theorem spanND (lo stop : Nat) : (span lo stop).Nodup :=
  List.nodup_range' 1

def column (m e r : Nat) :=
  (span (max m (threshold e r region)) 30).map (fun s => Delays.mk e r s)
def layer (m e : Nat) := (span m 31).flatMap (column m e)
def pointsIn (m : Nat) := (span m 40).flatMap (layer m)

theorem columnMem {m e r : Nat} {d : Delays} :
    d ∈ column m e r ↔
      d.e = e ∧ d.r = r ∧ m ≤ d.s ∧ threshold e r region ≤ d.s ∧ d.s < 30 := by
  rw [column,List.mem_map]
  constructor
  · rintro ⟨s,w,rfl⟩
    obtain ⟨l,h⟩ := spanMem.mp w
    exact ⟨rfl,rfl,by dsimp;omega,by dsimp;omega,h⟩
  · rintro ⟨a,b,l,u,h⟩
    exact ⟨d.s,spanMem.mpr ⟨by omega,h⟩,by rw [← a,← b]⟩

theorem layerMem {m e : Nat} {d : Delays} :
    d ∈ layer m e ↔ d.e = e ∧ m ≤ d.r ∧ d.r < 31 ∧
      m ≤ d.s ∧ threshold e d.r region ≤ d.s ∧ d.s < 30 := by
  rw [layer,List.mem_flatMap]
  constructor
  · rintro ⟨r,h,j⟩
    obtain ⟨x,y,v⟩ := columnMem.mp j
    subst r
    exact ⟨x,(spanMem.mp h).1,(spanMem.mp h).2,v⟩
  · rintro ⟨x,a,b,y⟩
    exact ⟨d.r,spanMem.mpr ⟨a,b⟩,columnMem.mpr ⟨x,rfl,y⟩⟩

theorem pointsIff {m : Nat} {d : Delays} :
    d ∈ pointsIn m ↔ (m ≤ d.e ∧ m ≤ d.r ∧ m ≤ d.s) ∧ Pass panel d := by
  rw [pointsIn,List.mem_flatMap,inRegion]
  constructor
  · rintro ⟨e,h,j⟩
    obtain ⟨x,a,b,c,k,l⟩ := layerMem.mp j
    subst e
    obtain ⟨g,p⟩ := spanMem.mp h
    exact ⟨⟨g,a,c⟩,by omega,by omega,by omega,k⟩
  · rintro ⟨⟨a,b,c⟩,e,r,s,h⟩
    exact ⟨d.e,spanMem.mpr ⟨a,by omega⟩,layerMem.mpr ⟨rfl,b,by omega,c,h,by omega⟩⟩

theorem columnND (m e r : Nat) : (column m e r).Nodup := by
  apply List.pairwise_map.mpr
  apply (spanND _ _).imp
  intro x y h eq
  exact h (congrArg Delays.s eq)

theorem layerND (m e : Nat) : (layer m e).Nodup := by
  apply List.pairwise_flatMap.mpr
  refine ⟨fun r _ => columnND m e r,?_⟩
  apply (spanND _ _).imp
  intro a b ne d x f y eq
  subst f
  exact ne ((columnMem.mp x).2.1.symm.trans (columnMem.mp y).2.1)

theorem unique (m : Nat) : (pointsIn m).Nodup := by
  apply List.pairwise_flatMap.mpr
  refine ⟨fun e _ => layerND m e,?_⟩
  apply (spanND _ _).imp
  intro a b ne d x f y eq
  subst f
  exact ne ((layerMem.mp x).1.symm.trans (layerMem.mp y).1)

def cardinal (m : Nat) :=
  ((span m 40).map (fun e =>
    ((span m 31).map (fun r => 30 - max m (threshold e r region))).sum)).sum

theorem length (m : Nat) : (pointsIn m).length = cardinal m := by
  simp only [pointsIn,layer,column,List.length_flatMap,List.length_map,
    cardinal,span,List.length_range']

set_option maxHeartbeats 90000000 in
theorem population : cardinal 0 = 32600 ∧ cardinal 1 = 29742 := by decide +kernel

theorem positiveRegion :
    (pointsIn 1).Nodup ∧ (pointsIn 1).length = 29742 ∧
    ∀ d, d ∈ pointsIn 1 ↔ Positive d ∧ Pass panel d :=
  ⟨unique _,(length 1).trans population.2,fun _ => pointsIff⟩

theorem closedRegion :
    (pointsIn 0).Nodup ∧ (pointsIn 0).length = 32600 ∧
    ∀ d, d ∈ pointsIn 0 ↔ Pass panel d := by
  refine ⟨unique _,(length 0).trans population.1,?_⟩
  intro d
  simp [pointsIff]

#print axioms positiveRegion
#print axioms closedRegion
end RankStudy
