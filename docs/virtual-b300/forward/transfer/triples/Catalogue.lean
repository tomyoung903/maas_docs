import AllSubsets
namespace ThreeSizes
set_option maxHeartbeats 7500000
set_option maxRecDepth 25000

def family (p : List Test) (k : Nat) :=
  p.filter (fun t => t.arity == k)

def cross (p : List Test) : List (Test × Test × Test) :=
  (family p 1).flatMap fun i =>
    (family p 2).flatMap fun j =>
      (family p 3).map fun k => (i,j,k)

def confirm (p : List Test) : Bool :=
  (cross p).all fun t => tested t.1 t.2.1 t.2.2

def names (p : List Test) : List (Nat × Nat × Nat) :=
  ((cross p).filter (fun t => decide (conflict t.1 t.2.1 t.2.2))).map
    (fun t => (t.1.key,t.2.1.key,t.2.2.key))

theorem listed {p : List Test} {i j k : Test} :
    (i,j,k) ∈ cross p ↔
    i ∈ p ∧ i.arity=1 ∧ j ∈ p ∧ j.arity=2 ∧ k ∈ p ∧ k.arity=3 := by
  simp [cross,family,and_assoc]
  constructor
  · rintro ⟨x,hx,ex,y,hy,ey,z,hz,ez,rfl,rfl,rfl⟩
    exact ⟨hx,ex,hy,ey,hz,ez⟩
  · rintro ⟨hx,ex,hy,ey,hz,ez⟩
    exact ⟨i,hx,ex,j,hy,ey,k,hz,ez,rfl,rfl,rfl⟩

theorem done {p : List Test} (h : confirm p = true) : Verified p := by
  intro x hx y hy z hz ex ey ez
  exact List.all_eq_true.mp h (x,y,z) (listed.mpr ⟨hx,ex,hy,ey,hz,ez⟩)

def forbid (items : List (Nat × Grid)) (k : Nat × Nat × Nat) :=
  nine k.1 k.2.1 k.2.2 ⊆ items

theorem occurs {items : List (Nat × Grid)} {a b c : Test} :
    forbid items (a.key,b.key,c.key) ↔ Full items a ∧ Full items b ∧ Full items c := by
  constructor
  · intro h
    refine ⟨?_,?_,?_⟩ <;> intro j <;> apply h <;> cases j <;> simp [nine]
  · rintro ⟨ha,hb,hc⟩
    exact allNine ha hb hc

/-- Actual decision procedure. The list of failures is independent of
the subset being tested. Repetition and ordering of inputs do not matter. -/
theorem containsNone {p : List Test} (h : p.all certified = true) (u : confirm p = true)
    (items : List (Nat × Grid)) :
    Pass p items ↔ ∀ t ∈ names p, ¬ forbid items t := by
  rw [allSubsets h (done u)]
  constructor
  · intro k t ht z
    obtain ⟨⟨x,y,w⟩,a,rfl⟩ := List.mem_map.mp ht
    obtain ⟨hc,hf⟩ := List.mem_filter.mp a
    obtain ⟨hx,ix,hy,iy,hw,iw⟩ := listed.mp hc
    obtain ⟨fx,fy,fw⟩ := (occurs (a:=x) (b:=y) (c:=w)).mp z
    exact k x (picked.mpr ⟨hx,fx⟩) y (picked.mpr ⟨hy,fy⟩) w (picked.mpr ⟨hw,fw⟩)
      ix iy iw (of_decide_eq_true hf)
  · intro k x hx y hy z hz a b c bad
    obtain ⟨ex,fx⟩ := picked.mp hx
    obtain ⟨ey,fy⟩ := picked.mp hy
    obtain ⟨ez,fz⟩ := picked.mp hz
    apply k (x.key,y.key,z.key) _ ((occurs (a:=x) (b:=y) (c:=z)).mpr ⟨fx,fy,fz⟩)
    apply List.mem_map.mpr
    exact ⟨(x,y,z), List.mem_filter.mpr ⟨listed.mpr ⟨ex,a,ey,b,ez,c⟩,decide_eq_true bad⟩,rfl⟩
end ThreeSizes
