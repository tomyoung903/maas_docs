import Traffic
/-!
Two witnesses, defined by packet layout. The separate byte check
compares these formulas with the original normalized sector streams.
Both statements allow arbitrary interleaving and scheduling.
-/
namespace Traffic
namespace Layout
def sumAt (w j offset : Nat) := w*320+j*16+offset
def sumSector (i : Nat) := ∃ w j b : Nat, w<7104 ∧ j<20 ∧ b<16 ∧ i=sumAt w j b
def moeAt (w j offset : Nat) := (w/20*4+j)*320+w%20*16+offset
def moeSector (i : Nat) := ∃ w j b : Nat, w<30720 ∧ j<4 ∧ b<16 ∧ i=moeAt w j b
def moeWrite (i : Nat) := ∃ w b : Nat, w<30720 ∧ b<16 ∧ i=1966080+16*w+b
theorem sum_all (i : Nat) : sumSector i ↔ i < 2273280 := by
  constructor
  · rintro ⟨w,j,b,_,_,_,rfl⟩
    unfold sumAt
    omega
  · intro h
    refine ⟨i/320,i%320/16,i%16,?_⟩
    unfold sumAt
    omega
theorem moe_all (i : Nat) : moeSector i ↔ i < 1966080 := by
  constructor
  · rintro ⟨w,j,b,_,_,_,rfl⟩
    unfold moeAt
    omega
  · intro h
    refine ⟨i/1280*20+i%320/16,i%1280/320,i%16,?_⟩
    unfold moeAt
    omega
theorem moe_stores (i : Nat) : moeWrite i ↔ 1966080 ≤ i ∧ i < 2457600 := by
  constructor
  · rintro ⟨w,b,_,_,rfl⟩
    omega
  · intro h
    exact ⟨(i-1966080)/16,i%16,by omega⟩
theorem moe_union (i : Nat) : moeSector i ∨ moeWrite i ↔ i < 2457600 := by
  rw [moe_all,moe_stores]
  omega

/- The hardware measurements did not reset the cache. We first grant
   32 extra ns beyond the longest sample and a round 8 TB/s. -/
theorem sum_floor {duration rate : Nat} (t : duration ≤ 7488+32) (b : rate ≤ 8000000)
    (paid : List Nat) (cost : paid.length * 32000 ≤ duration*rate) :
    393280 ≤ (omitted 2273280 paid).length ∧
    12584960 ≤ (omitted 2273280 paid).length * 32 ∧
    (¬ ∀ i, sumSector i → i ∈ paid) := by
  have deficitNow : deficit 2273280 8000000 (7488+32) = 393280 := by decide +kernel
  have h := relax (n:=2273280) paid cost b t
  rw [deficitNow] at h
  refine ⟨h,by omega,?_⟩
  intro all
  have bad := no_cold (n:=2273280) (fun i hi => all i ((sum_all i).mpr hi)) cost
  have cap := Nat.mul_le_mul t b
  omega

theorem combine_floor {duration rate : Nat} (t : duration ≤ 7552+32) (b : rate ≤ 8000000)
    (paid : List Nat) (cost : paid.length * 32000 ≤ duration*rate) :
    70080 ≤ (omitted 1966080 paid).length ∧
    561600 ≤ (omitted 2457600 paid).length := by
  have h := relax (n:=1966080) paid cost b t
  have g := relax (n:=2457600) paid cost b t
  rw [show deficit 1966080 8000000 (7552+32) = 70080 by decide +kernel] at h
  rw [show deficit 2457600 8000000 (7552+32) = 561600 by decide +kernel] at g
  exact ⟨h,g⟩

theorem nominal :
    deficit 2273280 7672320 7488 = 477958 ∧
    deficit 1966080 7672320 7552 = 155413 ∧
    deficit 2457600 7672320 7552 = 646933 := by decide +kernel

/-- Even if the only explanation were prior cache residency, each
    resident 128-byte tag can supply at most four distinct sectors. -/
theorem resident {paid : List Nat} {slots : Nat}
    (possible : 393280 ≤ (omitted 2273280 paid).length)
    (prior : (omitted 2273280 paid).length ≤ 4*slots) : 98320 ≤ slots := by omega
#print axioms sum_all
#print axioms moe_union
#print axioms sum_floor
#print axioms combine_floor
#print axioms nominal
end Layout
end Traffic
