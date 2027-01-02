import UnitStep
/-! Exact interpolation without adding an artificial idle delay. Saturate
the reads in grant order, starting each grant with both floors zero. The
hit floor stops growing at 294, the miss floor at 434. This is a witness
construction inside an idealized machine. It predicts no hardware choice. -/
set_option maxRecDepth 16384
namespace ServiceOrder.Vary.One
open OrderTransfer ReadRank

def code (s : Bool) (n : Nat) : Wave := fun i _ =>
  dev s (min (n-i*434) 294) (min (n-i*434) 434)

theorem zero (s : Bool) : code s 0 = fun _ _ => lower s := by
  funext i j
  simp only [code,Nat.zero_sub,Nat.zero_min]
  rfl

theorem next (s : Bool) (n : Nat) : drop (code s n) = code s (n-434) := by
  funext i j
  simp only [code,drop,Nat.succ_mul,Nat.sub_sub,Nat.add_comm (i*434) 434]

theorem end_wave (s : Bool) (o : Oracle) (c : Nat) (x : Clock) (n : Nat)
    (gs : List Grant) (room : gs.length * 434 ≤ n) :
    visit (code s n) asap c o x gs = ServiceOrder.wave (upper s) asap c o x gs := by
  induction gs generalizing x o n with
  | nil => rfl
  | cons g gs ih =>
    simp only [List.length_cons] at room
    have a : code s n 0 = fun _ => upper s := by
      funext j
      simp only [code,Nat.zero_mul,Nat.sub_zero,Nat.min_eq_right (show 294 ≤ n by omega),
        Nat.min_eq_right (show 434 ≤ n by omega)]
      rfl
    have h : gs.length * 434 ≤ n-434 := by omega
    simp only [visit,ServiceOrder.wave,a,next,one_eq,ih _ _ _ h]

theorem erase_first (v : Wave) (o : Oracle) (c : Nat) (x : Clock) (g : Grant) (gs : List Grant) :
    (visit v asap c o x (g::gs)).duration =
    (visit (drop v) asap c (walk o g.ops)
      (one (v 0) o c x g (atTime asap x g)).1 gs).duration := by rfl

def mid (s : Bool) (c : Nat) (o : Oracle) (x : Clock) (g : Grant) (gs : List Grant) (n : Nat) :=
  (ServiceOrder.wave (lower s) asap c (walk o g.ops)
      (issue (dev s (min n 294) n) o c x g (atTime asap x g)).1 gs).duration

theorem short (s : Bool) (c : Nat) (o : Oracle) (x : Clock) (g : Grant) (gs : List Grant)
    (m : Nat) (h : m ≤ 434) :
    (visit (code s m) asap c o x (g::gs)).duration = mid s c o x g gs m := by
  have a : code s m 0 = fun _ => dev s (min m 294) m := by
    funext j
    simp only [code,Nat.zero_mul,Nat.sub_zero,Nat.min_eq_left h]
  have z : m-434 = 0 := Nat.sub_eq_zero_of_le h
  rw [erase_first,a,next,z,zero,one_eq,visit_eq,mid]

def up (s : Bool) (o : Oracle) (c : Nat) (x : Clock) (g : Grant) :=
  (issue (upper s) o c x g (atTime asap x g)).1

theorem long (s : Bool) (c : Nat) (o : Oracle) (x : Clock) (g : Grant) (gs : List Grant)
    (n : Nat) (h : 434 ≤ n) :
    (visit (code s n) asap c o x (g::gs)).duration =
    (visit (code s (n-434)) asap c (walk o g.ops) (up s o c x g) gs).duration := by
  have a : code s n 0 = fun _ => upper s := by
    funext j
    simp only [code,Nat.zero_mul,Nat.sub_zero,Nat.min_eq_right h,
      Nat.min_eq_right (show 294 ≤ n by omega)]
    rfl
  rw [erase_first,a,next,one_eq,up]

theorem lift {f : Nat → Nat} {l r x y : Nat}
    (el : f l = x) (er : f r = y) (k : x ≤ y + 1) : f l ≤ f r + 1 := by
  rwa [el,er]

def width (s : Bool) (o : Oracle) (c : Nat) (x : Clock) (gs : List Grant) (n : Nat) :=
    (visit (code s n) asap c o x gs).duration

theorem first_part (s : Bool) (o : Oracle) (c : Nat) (x : Clock)
    (g : Grant) (gs : List Grant) (n : Nat) (h : n < 434) :
    width s o c x (g::gs) (n+1) ≤ width s o c x (g::gs) n + 1 :=
  lift (f:=width s o c x (g::gs)) (short s c o x g gs (n+1) h)
    (short s c o x g gs n (Nat.le_of_lt h)) (rise s c o x g gs n)

theorem second_part (s : Bool) (o : Oracle) (c : Nat) (x : Clock)
    (g : Grant) (gs : List Grant) (m : Nat)
    (r : ∀ i, width s (walk o g.ops) c (up s o c x g) gs (i+1) ≤
             width s (walk o g.ops) c (up s o c x g) gs i + 1) :
    width s o c x (g::gs) (434+m+1) ≤ width s o c x (g::gs) (434+m) + 1 := by
  have u (n : Nat) : width s o c x (g::gs) (434+n) =
      width s (walk o g.ops) c (up s o c x g) gs n := by
    have z := long s c o x g gs (434+n) (Nat.le_add_right _ _)
    rw [Nat.add_sub_cancel_left] at z
    exact z
  exact lift (f:=width s o c x (g::gs)) (u (m+1)) (u m) (r m)

theorem split_n (P : Nat → Prop) (a : ∀ n, n < 434 → P n)
    (b : ∀ m, P (434+m)) (n : Nat) : P n := by
  by_cases t : n < 434
  · exact a n t
  · obtain ⟨m,rfl⟩ := Nat.exists_eq_add_of_le (Nat.le_of_not_gt t)
    exact b m

theorem width_step (s : Bool) (c : Nat) (gs : List Grant) :
    ∀ o x n, width s o c x gs (n+1) ≤ width s o c x gs n + 1 := by
  induction gs with
  | nil =>
    intro o x n
    have h (i : Nat) : width s o c x [] i = x.finish := by rfl
    exact lift (f:=width s o c x []) (h (n+1)) (h n) (Nat.le_add_right x.finish 1)
  | cons g gs ih =>
    intro o x
    exact split_n (fun k => width s o c x (g::gs) (k+1) ≤ width s o c x (g::gs) k + 1)
      (first_part s o c x g gs)
      (fun m => second_part s o c x g gs m (ih (walk o g.ops) (up s o c x g)))

theorem unit_wave (s : Bool) (o : Oracle) (c : Nat) (x : Clock) (n : Nat)
    (gs : List Grant) :
    (visit (code s (n+1)) asap c o x gs).duration ≤
    (visit (code s n) asap c o x gs).duration + 1 :=
  width_step s c gs o x n

def ramp (s : Bool) (n : Nat) : List (List Grant) → Program
  | [] => fixed (lower s)
  | gs::ws => fun i => match i with
    | 0 => code s n
    | k+1 => ramp s (n-gs.length*434) ws k

theorem valid (s : Bool) (n : Nat) (ws : List (List Grant)) : InBand s (ramp s n ws) := by
  induction ws generalizing n with
  | nil => exact allows_lower s
  | cons gs ws ih =>
    intro i j k
    cases i with
    | zero => exact ⟨_,_,Nat.min_le_right (n-j*434) 294,Nat.min_le_right (n-j*434) 434,rfl⟩
    | succ i => exact ih (n-gs.length*434) i j k

def budget (ws : List (List Grant)) := ws.flatten.length * 434
def run (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) (n : Nat) :=
    total (ramp s n ws) asap c o ws

theorem split_run (s : Bool) (c : Nat) (o : Oracle) (gs : List Grant)
    (ws : List (List Grant)) (n : Nat) :
    run s c o (gs::ws) n = (visit (code s n) asap c o blank gs).duration +
      run s c (carry o gs) ws (n-gs.length*434) := by rfl

theorem start (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) :
    run s c o ws 0 = ServiceOrder.time (lower s) asap c o ws := by
  induction ws generalizing o with
  | nil => rfl
  | cons gs ws ih =>
    rw [split_run,zero,visit_eq,Nat.zero_sub,ih,ServiceOrder.time]

theorem finish (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) (n : Nat)
    (room : budget ws ≤ n) :
    run s c o ws n = ServiceOrder.time (upper s) asap c o ws := by
  induction ws generalizing o n with
  | nil => rfl
  | cons gs ws ih =>
    have b : budget (gs::ws) = gs.length * 434 + budget ws := by
      simp [budget,Nat.add_mul]
    rw [b] at room
    have z : budget ws ≤ n-gs.length*434 := by omega
    rw [split_run,end_wave _ _ _ _ _ _ (by omega),ih (carry o gs) _ z,ServiceOrder.time]

theorem unit_run (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) (n : Nat) :
    run s c o ws (n+1) ≤ run s c o ws n + 1 := by
  induction ws generalizing o n with
  | nil => exact Nat.zero_le _
  | cons gs ws ih =>
    rw [split_run,split_run]
    by_cases h : n < gs.length*434
    · rw [show n+1-gs.length*434 = 0 by omega,show n-gs.length*434 = 0 by omega]
      have l := unit_wave s o c blank n gs
      omega
    · rw [end_wave _ _ _ _ _ _ (by omega),end_wave _ _ _ _ _ _ (by omega),
          show n+1-gs.length*434 = n-gs.length*434+1 by omega]
      have l := ih (carry o gs) (n-gs.length*434)
      omega

theorem cross (f : Nat → Nat) (u : ∀ i, f (i+1) ≤ f i + 1)
    (n t : Nat) (l : f 0 ≤ t) (h : t ≤ f n) : ∃ k ≤ n, f k = t := by
  induction n with
  | zero => exact ⟨0, Nat.le_refl _, Nat.le_antisymm l h⟩
  | succ n ih =>
    by_cases g : t ≤ f n
    · obtain ⟨k,q,e⟩ := ih g
      exact ⟨k,by omega,e⟩
    · have r := u n
      exact ⟨n+1,Nat.le_refl _,by omega⟩

theorem intermediate (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) (t : Nat) :
    (ServiceOrder.time (lower s) asap c o ws ≤ t ∧
     t ≤ ServiceOrder.time (upper s) asap c o ws) ↔
    ∃ k ≤ budget ws, run s c o ws k = t := by
  constructor
  · rintro ⟨l,h⟩
    apply cross _ (unit_run s c o ws)
    · rwa [start]
    · rwa [finish _ _ _ _ _ (Nat.le_refl _)]
  · rintro ⟨k,_,rfl⟩
    exact bounds (valid _ _ _) c o ws asap

theorem reachable (s : Bool) (c : Nat) (o : Oracle) (ws : List (List Grant)) (t : Nat) :
    (∃ P, InBand s P ∧ total P asap c o ws = t) ↔
    ServiceOrder.time (lower s) asap c o ws ≤ t ∧ t ≤ ServiceOrder.time (upper s) asap c o ws := by
  constructor
  · rintro ⟨P,h,rfl⟩
    exact bounds h c o ws asap
  · intro h
    obtain ⟨k,_,e⟩ := (intermediate s c o ws t).mp h
    exact ⟨_,valid s k ws,e⟩
end ServiceOrder.Vary.One
#print axioms ServiceOrder.Vary.One.valid
#print axioms ServiceOrder.Vary.One.unit_run
#print axioms ServiceOrder.Vary.One.intermediate
#print axioms ServiceOrder.Vary.One.reachable
