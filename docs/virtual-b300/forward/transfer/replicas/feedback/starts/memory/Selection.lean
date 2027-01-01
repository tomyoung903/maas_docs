import Threshold
import Shared
namespace Forecast
set_option maxHeartbeats 10000000
-- All endpoints use 1/18288 ns. The forecasts sum four seeds.
-- 2250 = 18288 * 1000 / (4 * 2032).
def window (v : Matrix) (a b i : Nat) : Row :=
  let x : Int := (value v a i : Int) * 2250
  let y : Int := (value v b i : Int) * 2250
  ⟨x-585216,x+585216,y-585216,y+585216⟩
def pairs : List (Nat × Nat) :=
  (List.range 8).flatMap fun a =>
    ((List.range 8).filter fun b => a < b).map fun b => (a,b)
def ties (v : Matrix) (positions : List Nat) (free : Bool) :=
  pairs.filter fun (a,b) => overlap free (positions.map (window v a b))

theorem tied (v : Matrix) (positions : List Nat) (free : Bool) (a b : Nat) :
    (a,b) ∈ ties v positions free ↔
    (a < b ∧ b < 8) ∧ shared free (positions.map (window v a b)) := by
  simp only [ties,List.mem_filter,correct,pairs,List.mem_flatMap,List.mem_map,
     List.mem_filter,List.mem_range,decide_eq_true_eq,Prod.mk.injEq]
  constructor
  · rintro ⟨⟨x,_,y,⟨_,_⟩,rfl,rfl⟩,h⟩
    exact ⟨by omega,h⟩
  · rintro ⟨⟨l,h⟩,s⟩
    exact ⟨⟨a,by omega,b,⟨h,l⟩,rfl,rfl⟩,s⟩

-- Selecting positions changes what is observed, never how many calls run.
theorem two : ties Fmax.data [1,2] false = [] := by decide +kernel
theorem three : ties Fmax.data [0,1,2] true = [(0,2)] := by decide +kernel
theorem bothAll :
    overlap true ((List.range 24).map (window Joint.data 0 2)) = true := by decide +kernel

def hidden (v : Matrix) (p : List Nat) (free : Bool) : Bool :=
  pairs.any fun (a,b) => (a,b) != (0,2) && overlap free (p.map (window v a b))
theorem anySingle : (List.range 24).all (fun i =>
    pairs.any (fun (a,b) => overlap false [window Joint.data a b i])) = true := by decide +kernel
theorem short (v : Matrix) (i : Nat) :
    (List.range 12).all (fun j => (j ≤ i || hidden v [i,j] true)) = true →
    ∀ j, j < 12 → i < j → hidden v [i,j] true = true := by
  simp only [List.all_eq_true,List.mem_range,Bool.or_eq_true,decide_eq_true_eq]
  intro p j hj g
  exact (p j hj).resolve_left (by omega)
def shortPairs (v : Matrix) : Bool :=
  (List.range 12).all fun i =>
    (List.range 12).all fun j => (j ≤ i || hidden v [i,j] true)

theorem everyFmaxPair : shortPairs Fmax.data = true := by decide +kernel
theorem everyAddcmulPair : shortPairs Addcmul.data = true := by decide +kernel
-- When a hypothesis must use the same unknown constant across both
-- operators, timing fmax 2 and addcmul 12 also separates 27 pairs.
theorem linked : ties Joint.data [1,23] true = [(0,2)] := by decide +kernel
theorem oneFree : (List.range 24).all (fun i =>
   (pairs.all fun (a,b) => overlap true [window Joint.data a b i])) = true := by decide +kernel
#print axioms everyFmaxPair
#print axioms everyAddcmulPair
#print axioms linked
#print axioms oneFree
#print axioms tied
#print axioms two
#print axioms three
#print axioms bothAll
#print axioms anySingle
end Forecast
