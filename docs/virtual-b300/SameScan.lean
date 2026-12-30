import SameRows
/-! 16-bit packed rows. All 16,384 output times are checked by kernel
    reduction. A row is one SM wave. This table comes from execution,
    separately checked against a second simulator. -/
namespace Same
def smallTime (l : Nat) := max 467 (393+l)
def fullTime (l : Nat) := max 3133 (2257+l)
def tailTime (l : Nat) := max 965 (756+l)
def largeTime (l : Nat) := fullTime l + fullTime l + tailTime l

def encode (f : Nat → Nat) (k : Nat) : Nat → Nat
  | 0 => 0
  | n+1 => f k + 65536 * encode f (k+1) n

def digit (v : Nat) : Nat → Nat
  | 0 => v % 65536
  | n+1 => digit (v / 65536) n

theorem at_index (f : Nat → Nat) (k i n : Nat) (hi : i < n)
    (bounded : ∀ j < n, f (k+j) < 65536) :
    digit (encode f k n) i = f (k+i) := by
  induction n generalizing k i with
  | zero => omega
  | succ n ih =>
    have sm := bounded 0 (by omega)
    rw [Nat.add_zero] at sm
    cases i with
    | zero =>
      rw [encode,digit,Nat.add_mul_mod_self_left,Nat.mod_eq_of_lt sm,Nat.add_zero]
    | succ i =>
      rw [encode,digit,Nat.add_mul_div_left _ _ (by decide), Nat.div_eq_of_lt sm,Nat.zero_add]
      rw [ih _ _ (by omega) (fun j h => by
        rw [show k+1+j = k+(j+1) by omega]
        exact bounded _ (by omega))]
      congr 1
      omega

def matchesRow (k : Nat) (r : Block) : Bool :=
  r.start == k && r.small == encode smallTime k 64 &&
  r.one == encode fullTime k 64 && r.two == encode fullTime k 64 &&
  r.last == encode tailTime k 64

def scan (k : Nat) : List Block → Bool
  | [] => k == 4096
  | r::rs => matchesRow k r && scan (k+64) rs

set_option maxRecDepth 16000
set_option maxHeartbeats 16000000
theorem checked : scan 0 blocks = true := by decide +kernel

def represents (l a b : Nat) : Prop := ∃ r ∈ blocks,
  r.start ≤ l ∧ l < r.start + 64 ∧
  a = digit r.small (l-r.start) ∧
  b = digit r.one (l-r.start) + digit r.two (l-r.start) + digit r.last (l-r.start)

theorem valid (rs : List Block) (k : Nat) (pass : scan k rs = true) :
    k ≤ 4096 ∧ (∀ r ∈ rs, r.start+64 ≤ 4096 ∧ matchesRow r.start r = true) ∧
    (∀ l, k ≤ l → l < 4096 → ∃ r ∈ rs, r.start ≤ l ∧ l < r.start+64) := by
  induction rs generalizing k with
  | nil =>
    simp [scan] at pass
    refine ⟨by omega,by simp,?_⟩
    intro l lo hi
    omega
  | cons r rs ih =>
    simp only [scan,Bool.and_eq_true] at pass
    obtain ⟨last,sound,complete⟩ := ih (k+64) pass.2
    have eq : r.start = k := by
      have := pass.1
      simp [matchesRow] at this
      exact this.1.1.1.1
    refine ⟨by omega,?_,?_⟩
    · intro v hv
      rcases List.mem_cons.mp hv with h|h
      · subst v
        exact ⟨by omega,by rw [eq];exact pass.1⟩
      · exact sound v h
    · intro l lo hi
      by_cases later : k+64 ≤ l
      · obtain ⟨v,hv,h⟩ := complete l later hi
        exact ⟨v,List.mem_cons_of_mem _ hv,h⟩
      · exact ⟨r,List.mem_cons_self,by omega,by omega⟩

theorem complete (l : Nat) (h : l < 4096) : ∃ a b, represents l a b := by
  obtain ⟨r,m,lb,ub⟩ := (valid blocks 0 checked).2.2 l (Nat.zero_le _) h
  exact ⟨_,_,r,m,lb,ub,rfl,rfl⟩

theorem shape {l a b : Nat} (w : represents l a b) :
    a = smallTime l ∧ b = largeTime l := by
  obtain ⟨r,m,lo,hi,rfl,rfl⟩ := w
  obtain ⟨cap,h⟩ := (valid blocks 0 checked).2.1 r m
  simp [matchesRow] at h
  obtain ⟨⟨⟨e1,e2⟩,e3⟩,e4⟩ := h
  have rem : l-r.start < 64 := by omega
  rw [e1,e2,e3,e4]
  rw [at_index smallTime _ _ _ rem (by unfold smallTime;intro j hh;omega),
      at_index fullTime _ _ _ rem (by unfold fullTime;intro j hh;omega),
      at_index tailTime _ _ _ rem (by unfold tailTime;intro j hh;omega),
      Nat.add_sub_of_le lo]
  exact ⟨rfl,rfl⟩

#print axioms checked
#print axioms complete
#print axioms shape
end Same
