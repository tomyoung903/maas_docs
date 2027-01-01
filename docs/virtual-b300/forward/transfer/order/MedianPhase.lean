import Censored

/-! The 21 retained launches in a row can have different true times and
different initial phases. Characterize all attainable true medians given
the observed median, without assuming constant duration within the row. -/
namespace RankStudy
open Stamp
set_option maxHeartbeats 2400000
set_option maxRecDepth 12000

def Middle {α : Type} (z : List α) (f : α → Nat) (m : Nat) :=
  2 * (z.filter (fun x => decide (f x < m))).length < z.length ∧
  2 * (z.filter (fun x => decide (m < f x))).length < z.length

theorem mapped {α β : Type} (z : List α) (f : α → β) (g : β → Nat) (v : Nat) :
    Middle (z.map f) g v ↔ Middle z (fun a => g (f a)) v := by
  simp [Middle,List.filter_map,Function.comp_def]

theorem coverCount {α : Type} (z : List α) (a b : α → Bool)
    (h : ∀ x ∈ z, a x = true ∨ b x = true) :
    z.length ≤ (z.filter a).length + (z.filter b).length := by
  induction z with
  | nil => exact Nat.zero_le _
  | cons x z ih =>
    have u := ih (fun y hy => h y (List.mem_cons_of_mem _ hy))
    have v := h x (by simp)
    simp only [List.length_cons,List.filter_cons]
    split <;> split
    · simp only [List.length_cons];omega
    · simp only [List.length_cons];omega
    · simp only [List.length_cons];omega
    · exact (v.elim (fun h => by contradiction) (fun h => by contradiction))

theorem intersects {α : Type} {z : List α} {f g : α → Nat} {k v : Nat}
    (a : Middle z f k) (b : Middle z g v) :
    ∃ x ∈ z, k ≤ f x ∧ g x ≤ v := by
  apply Classical.byContradiction
  intro h
  have t := coverCount z (fun x => decide (f x < k)) (fun x => decide (v < g x))
    (fun x hx => by
      simp only [decide_eq_true_eq]
      by_cases e : k ≤ f x
      · exact Or.inr (Nat.lt_of_not_ge (fun y => h ⟨x,hx,e,y⟩))
      · exact Or.inl (Nat.lt_of_not_ge e))
  have := a.1
  have := b.2
  omega

theorem medianPhase {α : Type} {z : List α} {f g : α → Nat} {k v d : Nat}
    (hd : 0 < d) (a : Middle z f k) (b : Middle z g v)
    (q : ∀ x ∈ z, recorded d (g x) (f x)) : recorded d v k := by
  obtain ⟨x,hx,xf,xg⟩ := intersects a b
  obtain ⟨y,hy,yg,yf⟩ := intersects b a
  rw [possible hd]
  have i := ((possible hd _ _).mp (q x hx)).1
  have j := ((possible hd _ _).mp (q y hy)).2
  have l := Nat.mul_le_mul_right d xf
  have u := Nat.mul_le_mul_right d (Nat.add_le_add_right yf 1)
  omega

def generate (d v k c : Nat) := if c=k then v else c*d

theorem witness {d v k : Nat} (hd : 0<d) (u : recorded d v k) (c : Nat) :
    recorded d (generate d v k c) c ∧ (generate d v k c < v ↔ c < k) ∧
    (v < generate d v k c ↔ k < c) := by
  by_cases e : c=k
  · subst c
    simp [generate,u]
  rw [generate,ite_eq_right e]
  have m := (possible hd _ _).mp u
  refine ⟨(possible hd _ _).mpr ?_,?_⟩
  · rw [Nat.add_mul,Nat.one_mul]
    omega
  · rcases Nat.lt_or_gt_of_ne e with h|h
    · have := Nat.mul_le_mul_right d (show c+1 ≤ k from h)
      rw [Nat.add_mul,Nat.one_mul] at this
      omega
    · have := Nat.mul_le_mul_right d (show k+1 ≤ c from h)
      omega

def RealMedian (d : Nat) (ks : List Nat) (v : Nat) : Prop :=
  ∃ z : List (Nat × Nat), z.map Prod.fst = ks ∧ Middle z Prod.snd v ∧
    ∀ x ∈ z, recorded d x.2 x.1

theorem attainable {d v k : Nat} {ks : List Nat} (hd : 0<d) (m : Middle ks id k) :
    RealMedian d ks v ↔ recorded d v k := by
  constructor
  · rintro ⟨z,h,b,q⟩
    rw [← h,mapped] at m
    exact medianPhase hd m b q
  · intro u
    let f (c : Nat) := (c,generate d v k c)
    refine ⟨ks.map f,?_,?_,?_⟩
    · simp [f,Function.comp_def]
    · rw [mapped]
      simpa only [Middle,f,(fun c => (witness hd u c).2.1),
        (fun c => (witness hd u c).2.2),id] using m
    · intro x hx
      obtain ⟨c,_,rfl⟩ := List.mem_map.mp hx
      exact (witness hd u c).1

#print axioms attainable
end RankStudy
