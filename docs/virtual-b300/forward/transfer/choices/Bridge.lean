import Catalogue
import UniqueDelay

namespace ChoiceStudy
open SmallGrid SmallGrid.Warp
set_option maxHeartbeats 2800000

theorem isUniform {r : Record} (i : r ∈ book) {p : Nat} (h : p ≤ 140) :
    uniformBlock r p (shared r p) := by
  by_cases z : r.late = 0
  · simp only [uniformBlock,shared,z,ite_true]
  simp only [uniformBlock,shared,z,ite_false]
  have ok := secondBranch (archived r i) z
  refine ⟨template .even (r.late+p),?_,(runLate ok h h).1⟩
  simp only [verified,deferred,Bool.and_eq_true] at ok
  have eq := (layoutOK ok.1.1.2).1
  simp only [Four.map,Four.mk.injEq] at eq
  obtain ⟨x,y,u,v⟩ := eq
  simp only [dualRead,Four.zip,allWarps,Four.map,adjusted,template,second,third,fourth,x,y,u,v]
  congr 2 <;> omega

/-- An integer reading before conversion to ns with the known grid term removed. -/
def readsAs (x : Index) (f : Setting) (n p : Nat) (o e v : Int) :=
  ∃ r, book[x.slot f]? = some r ∧ ∃ w : Invocation r n,
    (∀ j, j < n → uniformBlock r p (w.block j)) ∧
    close e (4*(w.clock : Int) + o - 4*(shortClock x.profile n : Int)) v

theorem modelReading {a : Pool} {x : Index} {n p : Nat}
    (i : x ∈ suite a) (hn : ticksOK n) (hp : p ≤ 140) (f : Setting) (o e v : Int) :
    readsAs x f n p o e v ↔ possible e x.test ⟨f.family,p,o⟩ v := by
  obtain ⟨r,h,mem,z⟩ := covered i f
  unfold possible
  constructor
  · rintro ⟨t,g,w,u,k⟩
    have eq := Option.some.inj (g.symm.trans h)
    subst t
    rwa [uniformClock mem z hp hn o w u] at k
  · intro k
    obtain ⟨w,blocks,_,_⟩ := existsShared mem hn hp false
    have b : ∀ j, j < n → uniformBlock r p (w.block j) := by
      intro j l
      rw [blocks j l]
      exact isUniform mem hp
    refine ⟨r,h,w,b,?_⟩
    rw [uniformClock mem z hp hn o w b]
    exact k

theorem representative (f : Law) : ∃ s : Setting, s.family = f := by
  cases f
  · exact ⟨.legacy,rfl⟩
  · exact ⟨.rate,rfl⟩
  · exact ⟨.pipe,rfl⟩
  · exact ⟨.merge,rfl⟩
  · exact ⟨.slowpack,rfl⟩
  · exact ⟨.scalarpack,rfl⟩

theorem indistinguishable {a : Pool} {x : Index} {n p : Nat}
    (i : x ∈ suite a) (hn : ticksOK n) (hp : p ≤ 140) (o e v : Int) :
    (readsAs x .pipe n p o e v ↔ readsAs x .wait n p o e v) ∧
    (readsAs x .pipe n p o e v ↔ readsAs x .own n p o e v) := by
  simp only [modelReading i hn hp, Setting.family,iff_self,and_self]

#print axioms modelReading
#print axioms indistinguishable
end ChoiceStudy
