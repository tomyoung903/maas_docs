import FP8Shape
namespace FP8

def quotient (d x : Nat) :=
  let (m,u,v) := fastDiv d
  let hi := x*m/4294967296
  (hi+(x-hi)/2^u)/2^v

theorem div1 (x : Nat) (bound : x < 4294967296) : quotient 1 x = x/1 := by
  rw [quotient,show fastDiv 1 = (1,0,0) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/1 = x/1
  omega

theorem div2 (x : Nat) (bound : x < 4294967296) : quotient 2 x = x/2 := by
  rw [quotient,show fastDiv 2 = (1,0,1) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/2 = x/2
  omega

theorem div3 (x : Nat) (bound : x < 4294967296) : quotient 3 x = x/3 := by
  rw [quotient,show fastDiv 3 = (1431655766,1,1) from by decide +kernel]
  change (x*1431655766/4294967296 + (x-x*1431655766/4294967296)/2)/2 = x/3
  omega

theorem div4 (x : Nat) (bound : x < 4294967296) : quotient 4 x = x/4 := by
  rw [quotient,show fastDiv 4 = (1,0,2) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/4 = x/4
  omega

theorem div5 (x : Nat) (bound : x < 4294967296) : quotient 5 x = x/5 := by
  rw [quotient,show fastDiv 5 = (2576980378,1,2) from by decide +kernel]
  change (x*2576980378/4294967296 + (x-x*2576980378/4294967296)/2)/4 = x/5
  omega

theorem div6 (x : Nat) (bound : x < 4294967296) : quotient 6 x = x/6 := by
  rw [quotient,show fastDiv 6 = (1431655766,1,2) from by decide +kernel]
  change (x*1431655766/4294967296 + (x-x*1431655766/4294967296)/2)/4 = x/6
  omega

theorem div7 (x : Nat) (bound : x < 4294967296) : quotient 7 x = x/7 := by
  rw [quotient,show fastDiv 7 = (613566757,1,2) from by decide +kernel]
  change (x*613566757/4294967296 + (x-x*613566757/4294967296)/2)/4 = x/7
  omega

theorem div8 (x : Nat) (bound : x < 4294967296) : quotient 8 x = x/8 := by
  rw [quotient,show fastDiv 8 = (1,0,3) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/8 = x/8
  omega

theorem div9 (x : Nat) (bound : x < 4294967296) : quotient 9 x = x/9 := by
  rw [quotient,show fastDiv 9 = (3340530120,1,3) from by decide +kernel]
  change (x*3340530120/4294967296 + (x-x*3340530120/4294967296)/2)/8 = x/9
  omega

theorem div10 (x : Nat) (bound : x < 4294967296) : quotient 10 x = x/10 := by
  rw [quotient,show fastDiv 10 = (2576980378,1,3) from by decide +kernel]
  change (x*2576980378/4294967296 + (x-x*2576980378/4294967296)/2)/8 = x/10
  omega

theorem div11 (x : Nat) (bound : x < 4294967296) : quotient 11 x = x/11 := by
  rw [quotient,show fastDiv 11 = (1952257862,1,3) from by decide +kernel]
  change (x*1952257862/4294967296 + (x-x*1952257862/4294967296)/2)/8 = x/11
  omega

theorem div12 (x : Nat) (bound : x < 4294967296) : quotient 12 x = x/12 := by
  rw [quotient,show fastDiv 12 = (1431655766,1,3) from by decide +kernel]
  change (x*1431655766/4294967296 + (x-x*1431655766/4294967296)/2)/8 = x/12
  omega

theorem div13 (x : Nat) (bound : x < 4294967296) : quotient 13 x = x/13 := by
  rw [quotient,show fastDiv 13 = (991146300,1,3) from by decide +kernel]
  change (x*991146300/4294967296 + (x-x*991146300/4294967296)/2)/8 = x/13
  omega

theorem div14 (x : Nat) (bound : x < 4294967296) : quotient 14 x = x/14 := by
  rw [quotient,show fastDiv 14 = (613566757,1,3) from by decide +kernel]
  change (x*613566757/4294967296 + (x-x*613566757/4294967296)/2)/8 = x/14
  omega

theorem div15 (x : Nat) (bound : x < 4294967296) : quotient 15 x = x/15 := by
  rw [quotient,show fastDiv 15 = (286331154,1,3) from by decide +kernel]
  change (x*286331154/4294967296 + (x-x*286331154/4294967296)/2)/8 = x/15
  omega

theorem div16 (x : Nat) (bound : x < 4294967296) : quotient 16 x = x/16 := by
  rw [quotient,show fastDiv 16 = (1,0,4) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/16 = x/16
  omega

theorem div17 (x : Nat) (bound : x < 4294967296) : quotient 17 x = x/17 := by
  rw [quotient,show fastDiv 17 = (3789677026,1,4) from by decide +kernel]
  change (x*3789677026/4294967296 + (x-x*3789677026/4294967296)/2)/16 = x/17
  omega

theorem div18 (x : Nat) (bound : x < 4294967296) : quotient 18 x = x/18 := by
  rw [quotient,show fastDiv 18 = (3340530120,1,4) from by decide +kernel]
  change (x*3340530120/4294967296 + (x-x*3340530120/4294967296)/2)/16 = x/18
  omega

theorem div19 (x : Nat) (bound : x < 4294967296) : quotient 19 x = x/19 := by
  rw [quotient,show fastDiv 19 = (2938661835,1,4) from by decide +kernel]
  change (x*2938661835/4294967296 + (x-x*2938661835/4294967296)/2)/16 = x/19
  omega

theorem div20 (x : Nat) (bound : x < 4294967296) : quotient 20 x = x/20 := by
  rw [quotient,show fastDiv 20 = (2576980378,1,4) from by decide +kernel]
  change (x*2576980378/4294967296 + (x-x*2576980378/4294967296)/2)/16 = x/20
  omega

theorem div21 (x : Nat) (bound : x < 4294967296) : quotient 21 x = x/21 := by
  rw [quotient,show fastDiv 21 = (2249744775,1,4) from by decide +kernel]
  change (x*2249744775/4294967296 + (x-x*2249744775/4294967296)/2)/16 = x/21
  omega

theorem div22 (x : Nat) (bound : x < 4294967296) : quotient 22 x = x/22 := by
  rw [quotient,show fastDiv 22 = (1952257862,1,4) from by decide +kernel]
  change (x*1952257862/4294967296 + (x-x*1952257862/4294967296)/2)/16 = x/22
  omega

theorem div23 (x : Nat) (bound : x < 4294967296) : quotient 23 x = x/23 := by
  rw [quotient,show fastDiv 23 = (1680639377,1,4) from by decide +kernel]
  change (x*1680639377/4294967296 + (x-x*1680639377/4294967296)/2)/16 = x/23
  omega

theorem div24 (x : Nat) (bound : x < 4294967296) : quotient 24 x = x/24 := by
  rw [quotient,show fastDiv 24 = (1431655766,1,4) from by decide +kernel]
  change (x*1431655766/4294967296 + (x-x*1431655766/4294967296)/2)/16 = x/24
  omega

theorem div25 (x : Nat) (bound : x < 4294967296) : quotient 25 x = x/25 := by
  rw [quotient,show fastDiv 25 = (1202590843,1,4) from by decide +kernel]
  change (x*1202590843/4294967296 + (x-x*1202590843/4294967296)/2)/16 = x/25
  omega

theorem div26 (x : Nat) (bound : x < 4294967296) : quotient 26 x = x/26 := by
  rw [quotient,show fastDiv 26 = (991146300,1,4) from by decide +kernel]
  change (x*991146300/4294967296 + (x-x*991146300/4294967296)/2)/16 = x/26
  omega

theorem div27 (x : Nat) (bound : x < 4294967296) : quotient 27 x = x/27 := by
  rw [quotient,show fastDiv 27 = (795364315,1,4) from by decide +kernel]
  change (x*795364315/4294967296 + (x-x*795364315/4294967296)/2)/16 = x/27
  omega

theorem div28 (x : Nat) (bound : x < 4294967296) : quotient 28 x = x/28 := by
  rw [quotient,show fastDiv 28 = (613566757,1,4) from by decide +kernel]
  change (x*613566757/4294967296 + (x-x*613566757/4294967296)/2)/16 = x/28
  omega

theorem div29 (x : Nat) (bound : x < 4294967296) : quotient 29 x = x/29 := by
  rw [quotient,show fastDiv 29 = (444306962,1,4) from by decide +kernel]
  change (x*444306962/4294967296 + (x-x*444306962/4294967296)/2)/16 = x/29
  omega

theorem div30 (x : Nat) (bound : x < 4294967296) : quotient 30 x = x/30 := by
  rw [quotient,show fastDiv 30 = (286331154,1,4) from by decide +kernel]
  change (x*286331154/4294967296 + (x-x*286331154/4294967296)/2)/16 = x/30
  omega

theorem div31 (x : Nat) (bound : x < 4294967296) : quotient 31 x = x/31 := by
  rw [quotient,show fastDiv 31 = (138547333,1,4) from by decide +kernel]
  change (x*138547333/4294967296 + (x-x*138547333/4294967296)/2)/16 = x/31
  omega

theorem div32 (x : Nat) (bound : x < 4294967296) : quotient 32 x = x/32 := by
  rw [quotient,show fastDiv 32 = (1,0,5) from by decide +kernel]
  change (x*1/4294967296 + (x-x*1/4294967296)/1)/32 = x/32
  omega

theorem exact_div (d x : Nat) (positive : d>0) (top : d≤32) (bound : x < 4294967296) :
    quotient d x = x/d := by
  match d with
  | 1 => exact div1 x bound
  | 2 => exact div2 x bound
  | 3 => exact div3 x bound
  | 4 => exact div4 x bound
  | 5 => exact div5 x bound
  | 6 => exact div6 x bound
  | 7 => exact div7 x bound
  | 8 => exact div8 x bound
  | 9 => exact div9 x bound
  | 10 => exact div10 x bound
  | 11 => exact div11 x bound
  | 12 => exact div12 x bound
  | 13 => exact div13 x bound
  | 14 => exact div14 x bound
  | 15 => exact div15 x bound
  | 16 => exact div16 x bound
  | 17 => exact div17 x bound
  | 18 => exact div18 x bound
  | 19 => exact div19 x bound
  | 20 => exact div20 x bound
  | 21 => exact div21 x bound
  | 22 => exact div22 x bound
  | 23 => exact div23 x bound
  | 24 => exact div24 x bound
  | 25 => exact div25 x bound
  | 26 => exact div26 x bound
  | 27 => exact div27 x bound
  | 28 => exact div28 x bound
  | 29 => exact div29 x bound
  | 30 => exact div30 x bound
  | 31 => exact div31 x bound
  | 32 => exact div32 x bound
  | 0 => omega
  | n+33 => omega

theorem exact_tasks (m x : Nat) (low : 80≤m) (high : m≤8192) (bound : x<4294967296) :
    quotient (Fabric.ceilD m 256) x = x / Fabric.ceilD m 256 := by
  apply exact_div _ _ _ _ bound <;> unfold Fabric.ceilD <;> omega

theorem block_route (m : Nat) :
    blockProgram m = 39 ↔ m ≤ 576 := by
  unfold blockProgram
  split
  · rename_i pos; change (m+63)/64*16 ≤ 148 at pos; omega
  · rename_i neg; change ¬(m+63)/64*16 ≤ 148 at neg
    split
    · rename_i pos; change (m+127)/128*16 ≤ 148 at pos; omega
    · rename_i tail; change ¬(m+127)/128*16 ≤ 148 at tail; omega

theorem paired_route (m : Nat) :
    blockProgram m = 55 ↔ 1152 < m := by
  unfold blockProgram
  split
  · rename_i pos; change (m+63)/64*16 ≤ 148 at pos; omega
  · rename_i neg; change ¬(m+63)/64*16 ≤ 148 at neg
    split
    · rename_i pos; change (m+127)/128*16 ≤ 148 at pos; omega
    · rename_i tail; change ¬(m+127)/128*16 ≤ 148 at tail; omega

theorem axis_route (m : Nat) :
    axisProgram m = 52 ↔ 256 < m := by
  simp [axisProgram]

#print axioms exact_div
#print axioms exact_tasks
#print axioms block_route
#print axioms paired_route
#print axioms axis_route
end FP8
