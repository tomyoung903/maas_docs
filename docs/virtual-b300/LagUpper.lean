import LagGuards

/-!
A checked cut permits at most one full return-latency allowance per wave.
The cost of unrelated instructions is accounted for by port as in Bill.
No assumption about the choice among equally early instructions is needed.
-/
namespace Fabric.Response.OneRound
open Audit Issue Supply ReturnPath Bill
variable {p : Setup} {s last : State} {e : Choice} {c : Cut} {lo hi d n : Nat}

structure Budget (p : Setup) (s : State) (c : Cut) (hi : Nat) (g : Group)
    (i : Nat) (w : Warp) (n : Nat) : Prop where
  path : w.path < p.paths.size
  free : w.blocked = false
  last : s.lastIssue ≤ n + allow c hi w.pc
  ready : w.readyAt ≤ n + allow c hi w.pc
  signals : Within (cap c hi w.pc n) w.signals
  port : g.ports[i%4]! ≤ n + allow c hi w.pc
  fabric : ∀ j, lane (i%4) j → g.fabric[j]! ≤ n + allow c hi w.pc
  link : s.link ≤ (n + allow c hi w.pc)*p.chip.rate

def cover (p : Setup) (s : State) (c : Cut) (hi : Nat) (a : Paid) (k : Nat) (g : Group) :=
  ∀ (i : Nat) (w : Warp), i < g.warps.size → g.warps[i]! = w → still p w →
    Budget p s c hi g i w (a (home k i))

def funded (p : Setup) (s : State) (c : Cut) (hi : Nat) (a : Paid) :=
  ∀ k, k < s.groups.size → cover p s c hi a k s.groups[k]!

theorem offers {a : Paid} {k i : Nat} (ok : valid p = true) (avail : funded p s c hi a)
    (k_ok : k < s.groups.size) (i_ok : i < s.groups[k]!.warps.size)
    (active : still p s.groups[k]!.warps[i]!) :
    First.openNow p s k i (a (home k i) + allow c hi s.groups[k]!.warps[i]!.pc) := by
  have r := avail k k_ok i _ i_ok rfl active
  obtain ⟨ordinary,small⟩ := standard ok _ r.path _ active
  exact ⟨r.free,active,ordinary,Nat.max_le.mpr
    ⟨Nat.max_le.mpr ⟨r.last,Nat.max_le.mpr ⟨r.ready,r.port⟩⟩,r.fabric _ (here _ _ small)⟩⟩

theorem urgent {a : Paid} {k i : Nat} {w : Warp}
    (ok : valid p = true) (avail : funded p s c hi a) (legal : admitted true p s e = true)
    (k_ok : k < s.groups.size) (i_ok : i < s.groups[k]!.warps.size)
    (same : s.groups[k]!.warps[i]! = w) (active : still p w) :
    e.tick ≤ a (home k i) + allow c hi w.pc := by
  subst w
  exact First.noLater k_ok i_ok (offers ok avail k_ok i_ok active) legal

theorem other {k i : Nat} {v w : Warp} {g g' : Group}
    (rate : 0 < p.chip.rate) (old : Budget p s c hi g i v n)
    (time : e.tick ≤ n + allow c hi v.pc) (u : Update p s e d g' w) :
    Budget p (progress p s e d) c hi g i v (n+billed p s e (home k i)) := by
  have inc := Nat.add_le_add_right (Nat.le_add_right n (billed p s e (home k i))) (allow c hi v.pc)
  refine ⟨old.path,old.free,?_,Nat.le_trans old.ready inc,
    grow old.signals (Nat.le_add_right _ _) (Nat.le_refl _),Nat.le_trans old.port inc,
    fun z m => Nat.le_trans (old.fabric z m) inc,?_⟩
  · rw [u.lastIssue]; exact Nat.le_trans time inc
  · rw [u.link,Nat.add_right_comm n]
    exact after_link rate old.link time

theorem resources {i : Nat} {g : Group} {v w : Warp}
    (u : Update p s e d g w) (small : (instr p s e).pipe < 8)
    (time : e.tick ≤ n + allow c hi v.pc)
    (b : Budget p s c hi (chosen s e) i v n) :
    g.ports[i%4]! ≤ n+billed p s e (home e.sm i) + allow c hi v.pc ∧
    ∀ j, lane (i%4) j → g.fabric[j]! ≤ n+billed p s e (home e.sm i) + allow c hi v.pc := by
  have inc := Nat.le_add_right (n + allow c hi v.pc) (billed p s e (home e.sm i))
  rw [u.fabric,u.ports,Nat.add_right_comm n]
  constructor
  · exact Bill.change (Nat.le_trans b.port inc)
      (fun h => Nat.add_le_add time (port_price _ _ _ h))
  · intro j v
    apply Bill.change (Nat.le_trans (b.fabric j v) inc)
    intro eq
    subst j
    exact Nat.add_le_add time (cost_lane _ _ _ _ small v)

theorem chosenWarp {g : Group} {w : Warp}
    (rate : 0 < p.chip.rate) (test : checked p c = true)
    (pc : (warp s e).pc < (ops p s e).size)
    (u : Update p s e d g w) (small : (instr p s e).pipe < 8) (le : d ≤ hi)
    (time : e.tick ≤ n + allow c hi (warp s e).pc)
    (old : Budget p s c hi (chosen s e) e.warp (warp s e) n) :
    Budget p (progress p s e d) c hi g e.warp (postpone p s e w d)
      (n+billed p s e (own e)) := by
  let m := n+billed p s e (own e)
  have serveBy : serve p s e ≤ m + allow c hi (warp s e).pc := by
    unfold m
    rw [Nat.add_right_comm n]
    exact service rate time old.link
  have later : allow c hi (warp s e).pc ≤ allow c hi w.pc := by
    rw [u.pc]
    exact (allowance _ _ _).1
  have money : n ≤ m := Nat.le_add_right n _
  have byNow := Nat.le_trans time (Nat.add_le_add money later)
  have good : Within (cap c hi w.pc m) w.signals := by
    rw [u.signals]
    have fin : Chain.finishAt p s e ≤ m + allow c hi w.pc := by
      apply Nat.le_trans (ends rate time old.link)
      unfold m; omega
    have duration : e.tick + (instr p s e).work ≤ m + allow c hi w.pc := by
      unfold m
      rw [atHome,Nat.add_right_comm n]
      exact Nat.add_le_add (Nat.le_trans time (Nat.add_le_add_left later n))
        (Limit.parts p s e).2.2.1
    exact raised (grow old.signals money (by rw [u.pc];omega)) fin duration (atLeast _ _ _ _)
  have delayed : e.tick + gap (instr p s e) ≤ m + allow c hi w.pc := by
    unfold m
    rw [atHome,Nat.add_right_comm n]
    exact Nat.add_le_add (Nat.le_trans time (Nat.add_le_add_left later n)) (Limit.parts p s e).2.1
  obtain ⟨r,z⟩ := returned u test old.path pc le good delayed byNow serveBy
  obtain ⟨a,b,f,_⟩ := sameData p s e d w
  obtain ⟨port,unit⟩ := resources u small time old
  have slack := Nat.add_le_add_left later m
  refine ⟨b.trans u.path ▸ old.path,f.trans u.free,?_,?_,?_,?_,?_,?_⟩
  · rw [u.lastIssue,a];exact byNow
  · rw [a];exact r
  · rw [a];exact z
  · rw [a];exact Nat.le_trans port slack
  · rw [a];exact fun j l => Nat.le_trans (unit j l) slack
  · rw [u.link,a]
    apply Nat.le_trans _ (Nat.mul_le_mul_right _ slack)
    unfold m
    rw [Nat.add_right_comm n]
    exact after_link rate old.link time

theorem localGroup {a : Paid} {g : Group} {w : Warp}
    (rate : 0 < p.chip.rate) (ok : valid p = true) (test : checked p c = true)
    (avail : funded p s c hi a) (h : admitted true p s e = true)
    (u : Update p s e d g w) (le : d ≤ hi) :
    cover p (progress p s e d) c hi (raises p s e a) e.sm g := by
  obtain ⟨kg,iw,kp,ij,_⟩ := authorized h
  have small : (instr p s e).pipe < 8 := (standard ok _ kp _ ij).2
  intro i v inRange he active
  rw [u.warps,Array.set!_eq_setIfInBounds,Array.setIfInBounds,dite_eq_left iw] at inRange he
  have ni : i < (chosen s e).warps.size := by simpa using inRange
  rw [getElem!_pos _ i inRange,Array.getElem_set] at he
  split at he
  next same =>
    subst i
    subst v
    exact chosenWarp rate test ij u small le (urgent ok avail h kg iw rfl ij)
      (avail _ kg _ _ iw rfl ij)
  next different =>
    have eq : (chosen s e).warps[i]! = v := by rw [getElem!_pos _ i ni]; exact he
    have prior := avail _ kg _ v ni eq active
    have time := urgent ok avail h kg ni eq active
    have ref := other (k:=e.sm) rate prior time u
    have loc := resources u small time prior
    exact ⟨ref.path,ref.free,ref.last,ref.ready,ref.signals,loc.1,loc.2,ref.link⟩

theorem step {a : Paid} (rate : 0 < p.chip.rate) (ok : valid p = true)
    (test : checked p c = true) (avail : funded p s c hi a)
    (h : admitted true p s e = true) (le : d ≤ hi) :
    funded p (progress p s e d) c hi (raises p s e a) ∧
    (∀ dst, leftOver p (progress p s e d).groups dst + billed p s e dst =
      leftOver p s.groups dst) ∧
    (progress p s e d).groups.size = s.groups.size ∧
    (progress p s e d).lastIssue+1 ≤ raises p s e a (own e)+hi ∧
    (progress p s e d).drain ≤ max s.drain (raises p s e a (own e)+hi) := by
  obtain ⟨kg,iw,kp,ij,_⟩ := authorized h
  obtain ⟨g,w,u⟩ := obtain_update ok h d
  have current := avail _ kg _ _ iw rfl ij
  have time := urgent ok avail h kg iw rfl ij
  refine ⟨?_,?_,?_,?_,?_⟩
  · intro k hkg
    rw [u.groups,Array.set!_eq_setIfInBounds,Array.setIfInBounds,dite_eq_left kg] at hkg ⊢
    have size : k < s.groups.size := by simpa using hkg
    rw [getElem!_pos _ k hkg,Array.getElem_set]
    split
    next eq =>
      subst k
      exact localGroup rate ok test avail h u le
    next diff =>
      rw [← getElem!_pos s.groups k size]
      intro i v present eq active
      exact other (k:=k) rate (avail k size i v present eq active)
        (urgent ok avail h size present eq active) u
  · rw [u.groups]
    obtain ⟨f,j,_⟩ := sameData p s e d w
    exact consumed kg iw ij u.warps u.copies (j.trans u.path) (f.trans u.pc)
  · simp [u.groups]
  · unfold raises
    rw [u.lastIssue,atHome,Nat.add_right_comm (a (own e))]
    have slack := allowance c hi (warp s e).pc
    exact Nat.add_le_add (Nat.le_trans time
      (Nat.add_le_add_left (Nat.le_trans slack.1 slack.2) _)) (Limit.parts p s e).1
  · rw [u.drain]
    apply drainBy test kp ij le
    · unfold raises
      rw [Nat.add_right_comm (a (own e))]
      exact service rate time current.link
    · unfold raises
      rw [Nat.add_right_comm (a (own e))]
      exact ends rate time current.link

theorem wave {a : Paid} {top : Nat}
    (ok : valid p = true) (rate : 0 < p.chip.rate) (test : checked p c = true)
    (money : funded p s c hi a) (enough : capped p s.groups a top)
    (prior : cost s ≤ top+hi) (h : Trace true p lo hi s last) : cost last ≤ top+hi := by
  induction h generalizing a with
  | nil => exact prior
  | @cons s e d f accept _ le _ ih =>
    obtain ⟨move,paid,size,issued,finish⟩ := step rate ok test money accept le
    have cap : capped p (progress p s e d).groups (raises p s e a) top := by
      intro dst inside good
      rw [size] at inside
      have b := enough dst inside good
      have y := paid dst
      unfold raises
      omega
    apply ih move cap
    have homeOK : (own e).group < (progress p s e d).groups.size := by
      rw [size]
      exact (authorized accept).1
    have highest := cap (own e) homeOK (Nat.mod_lt e.warp (by decide : 0<4))
    unfold cost at prior ⊢
    omega

theorem blank {gs : Array Group} (h : Bill.begin p gs = true) :
    funded p {groups := gs} c hi (fun _ => 0) := by
  intro k loc i w z eq a
  have old := Bill.initial h _ loc _ _ z eq a
  have advance := Nat.zero_le (0 + allow c hi w.pc)
  exact ⟨old.path,old.free,Nat.le_trans old.last advance,Nat.le_trans old.ready advance,
    fun j => Nat.le_trans (old.signals j) (Nat.zero_le _),Nat.le_trans old.port advance,
    fun j x => Nat.le_trans (old.fabric j x) advance,
    Nat.le_trans old.link (Nat.mul_le_mul_right _ advance)⟩

theorem result {gs : Array Group} {t m : Nat} (ok : valid p = true)
    (rate : 0 < p.chip.rate) (fresh : Bill.begin p gs = true)
    (round : checked p c = true) (pos : 1 ≤ t) (size : Bill.test p gs t = true)
    (h : completes true p gs lo hi m) : m ≤ t+hi := by
  obtain ⟨s,xs,_,rfl⟩ := h
  apply wave ok rate round (blank fresh) _ _ xs
  · simp only [Bill.test,List.all_eq_true,List.mem_range,decide_eq_true_eq] at size
    intro dst hg x
    rw [Nat.zero_add]
    exact size _ hg _ x
  · exact Nat.le_trans pos (Nat.le_add_right _ _)

#print axioms result
end Fabric.Response.OneRound
