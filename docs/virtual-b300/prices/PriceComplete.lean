import PriceIntervals
namespace PriceIntervals
open DurationOrder
variable {I J K : Type}

structure Model (J : Type) where
  base : Law J
  price : Nat
  den : Nat
  positive : 0 < den

variable (a : Domain I J) (x : I → Vec J) (l h m : I → Nat)
    (pos : ∀ i k, 0 < x i k)

def agrees (f : Model J) (i : I) :=
  let value := f.base.get (x i)+f.price*m i
  f.den*l i ≤ value ∧ value ≤ f.den*h i

def could (rows : List I) :=
  ∃ f, ∀ i ∈ rows, agrees x l h m f i

def pairsList (rows : List I) := rows.flatMap fun i => rows.map fun j => (i,j)
theorem present {rows : List I} (i j : I) :
    (i,j) ∈ pairsList rows ↔ i ∈ rows ∧ j ∈ rows := by
  simp [pairsList]

def sample (rows : List K) (all : ∀ i, i ∈ rows) (ne : rows ≠ []) :
    Domain K J where
  rows := rows
  cols := a.cols
  someRow := ne
  someCol := a.someCol
  allRow := all
  allCol := a.allCol

theorem changeUnit (i j : I) {d z k : Nat}
    (fits : edge x l h m d i j z) :
    edge x l h m (k*d) i j (k*z) := by
  obtain ⟨u,v,t,w⟩ := fits
  have g := Nat.mul_le_mul_left k w
  unfold ticket at g
  rw [Nat.mul_add,Nat.mul_add] at g
  refine ⟨?_,?_,t,?_⟩
  · rw [Nat.mul_assoc,Nat.mul_assoc]
    exact Nat.mul_le_mul_left _ u
  · rw [Nat.mul_assoc,Nat.mul_assoc]
    exact Nat.mul_le_mul_left _ v
  · unfold ticket
    simp only [Nat.mul_assoc] at g ⊢
    exact g

include a pos
theorem given (f : Model J) (i j : I)
    (first : agrees x l h m f i) (second : agrees x l h m f j) :
    edge x l h m f.den i j f.price := by
  have aff (r : I) (v : agrees x l h m f r) :
      f.price*m r ≤ f.den*h r ∧
      1*(f.den*l r-f.price*m r) ≤ f.base.get (x r) ∧
      f.base.get (x r) ≤ 1*(f.den*h r-f.price*m r) := by
    unfold agrees at v
    dsimp only at v
    rw [Nat.one_mul,Nat.one_mul]
    omega
  let s := fun b : Bool => if b then j else i
  let b := sample a [false,true] (by intro u;cases u <;> simp) (by decide)
  have picked : Compatible (fun u => x (s u))
      (fun u => f.den*l (s u)-f.price*m (s u))
      (fun u => f.den*h (s u)-f.price*m (s u)) :=
    ⟨f.base,1,by decide,fun u => by
      cases u
      · exact (aff i first).2
      · exact (aff j second).2⟩
  have w := required b _ _ _ (fun u => pos (s u)) picked
  obtain ⟨k,p⟩ := w false true
  exact ⟨(aff i first).1,(aff j second).1,k,
    (rearrange _ _ _ _ _ _ _ _ _ (aff j second).1).mpr p⟩

theorem extendOn (rows : List I) (ne : rows ≠ []) (D z : Nat) (u : 0 < D)
    (all : ∀ i ∈ rows, ∀ j ∈ rows, edge x l h m D i j z) :
    could x l h m rows := by
  let sub := {r // r ∈ rows}
  have some : rows.attach ≠ [] := by
    cases rows with
    | nil => contradiction
    | cons r rs => simp
  let domain := sample a rows.attach (List.mem_attach rows) some
  let L := fun i : sub => D*l i.val-z*m i.val
  let H := fun i : sub => D*h i.val-z*m i.val
  let X := fun i : sub => x i.val
  have localTest : Local X L H := by
    intro i j
    obtain ⟨_,v,k,cert⟩ := all _ i.property _ j.property
    exact ⟨k,(rearrange _ _ _ _ _ _ _ _ _ v).mp cert⟩
  obtain ⟨f,d,q,fits⟩ := sufficient domain X L H (fun i => pos i.val) localTest
  refine ⟨⟨f,d*z,d*D,Nat.mul_pos q u⟩,?_⟩
  intro i hi
  obtain ⟨left,right⟩ := fits ⟨i,hi⟩
  have safe := Nat.mul_le_mul_left d (all i hi i hi).1
  change d*(D*l i-z*m i) ≤ f.get (x i) at left
  change f.get (x i) ≤ d*(D*h i-z*m i) at right
  rw [Nat.mul_sub] at left right
  change d*D*l i ≤ f.get (x i)+d*z*m i ∧ f.get (x i)+d*z*m i ≤ d*D*h i
  simp only [Nat.mul_assoc] at *
  omega

/-- Completeness for a finite positive input table with one common
    nonnegative price. Repetitions allow sets of fewer than four calls. -/
theorem four :
    could x l h m a.rows ↔ ∀ i j k n, could x l h m [i,j,k,n] := by
  constructor
  · rintro ⟨f,r⟩ i j k n
    exact ⟨f,fun u _ => r u (a.allRow u)⟩
  intro all
  let two := pairsList a.rows
  have total (b : I × I) : b ∈ two :=
    (present b.1 b.2).mpr ⟨a.allRow _,a.allRow _⟩
  let fourRows := pairsList two
  have reach (p q : I × I) : (p,q) ∈ fourRows :=
    (present p q).mpr ⟨total p,total q⟩
  let model := fun w : (I × I) × I × I =>
    Classical.choose (all w.1.1 w.1.2 w.2.1 w.2.2)
  obtain ⟨D,u,multiple⟩ := common (fourRows.map (fun w => (model w).den)) (by
    intro n hn
    obtain ⟨w,_,rfl⟩ := List.mem_map.mp hn
    exact (model w).positive)
  let test := fun p : I × I => edge x l h m D p.1 p.2
  have anyTwo (p q : I × I) : ∃ cost, test p cost ∧ test q cost := by
    let f := model (p,q)
    have witness : ∀ i ∈ [p.1,p.2,q.1,q.2], agrees x l h m f i :=
      Classical.choose_spec (all p.1 p.2 q.1 q.2)
    have h1 := given a x l h m pos f p.1 p.2 (witness _ (by simp)) (witness _ (by simp))
    have h2 := given a x l h m pos f q.1 q.2 (witness _ (by simp)) (witness _ (by simp))
    have div : f.den ∣ D :=
      multiple _ (List.mem_map.mpr ⟨(p,q),reach p q,rfl⟩)
    obtain ⟨k,e⟩ := div
    have eq : k*f.den = D := by rw [Nat.mul_comm]; exact e.symm
    have left := changeUnit x l h m p.1 p.2 (k:=k) h1
    have right := changeUnit x l h m q.1 q.2 (k:=k) h2
    rw [eq] at left right
    exact ⟨k*f.price,left,right⟩
  obtain ⟨z,passes⟩ := helly test (fun p => band x l h m D pos p.1 p.2) anyTwo two
  exact extendOn a x l h m pos a.rows a.someRow D z u
    (fun i _ j _ => passes (i,j) (total _))

#print axioms changeUnit
#print axioms given
#print axioms extendOn
#print axioms four
end PriceIntervals
