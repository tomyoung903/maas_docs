import Receive
/-!
  A sender emits two private packets followed by two broadcasts.
  The observer can merge senders in either order at every grant.
  This counts sender-labelled orders. We do not assume the physical
  scheduler can reach every merge.
-/
namespace Receive
open Use
set_option maxRecDepth 16384
set_option maxHeartbeats 4000000

theorem private_run (p : Pair) (xs : List Use)
    (h : ∀ j ∈ xs, ∃ w, j = left w ∨ j = right w) :
    serve p xs = (p.1+(requested xs).1,p.2+(requested xs).2.1) := by
  induction xs generalizing p with
  | nil => simp [serve,requested]
  | cons a xs ih =>
    have ht := fun j hj => h j (List.mem_cons_of_mem a hj)
    obtain ⟨w,rfl|rfl⟩ := h a (by simp)
    · change serve (slot p (left w)) xs = _
      rw [ih _ ht]
      simp [slot,requested,Nat.add_assoc,Nat.add_comm,Nat.add_left_comm]
    · change serve (slot p (right w)) xs = _
      rw [ih _ ht]
      simp [slot,requested,Nat.add_assoc,Nat.add_comm,Nat.add_left_comm]

/-- Once one sender starts multicasting, no later packet is private
    to that sender. A single remaining destination is on every transfer.
    The formula also applies to arbitrarily many packets of unequal size. -/
theorem first_shared (t v : Nat) (pre post : List Use)
    (h : ∀ j ∈ pre, ∃ w, j = left w ∨ j = right w)
    (h' : (requested post).1 = 0 ∨ (requested post).2.1 = 0) :
    finish (serve (t,t) (pre ++ (both v :: post))) =
    t + max (requested pre).1 (requested pre).2.1 + v +
      (requested post).1 + (requested post).2.1 + (requested post).2.2 := by
  have app : serve (t,t) (pre ++ (both v :: post)) =
      serve (slot (serve (t,t) pre) (both v)) post := by
    simp only [serve,List.foldl_append,List.foldl_cons]
  rw [app,private_run _ _ h]
  let u := max (t+(requested pre).1) (t+(requested pre).2.1)+v
  have hh := bounds (u,u) post
  change finish (serve (u,u) post) = _
  simp only [finish,u] at *
  omega

def words : Nat → List (List Bool)
  | 0 => [[]]
  | n+1 => (words n).map (false :: ·) ++ (words n).map (true :: ·)
def merges (n : Nat) := (words (2*n)).filter fun x => x.count true == n

theorem words_complete (n : Nat) (s : List Bool) : s ∈ words n ↔ s.length = n := by
  induction n generalizing s with
  | zero => simp [words]
  | succ n ih =>
    cases s with
    | nil => simp [words]
    | cons b s => cases b <;> simp [words,ih]

theorem all_interleavings (n : Nat) (s : List Bool) :
    s ∈ merges n ↔ s.length = 2*n ∧ s.count true = n := by
  simp [merges,words_complete]

def packets (u v : Nat) : List Bool → Nat → Nat → List Use
  | [],_,_ => []
  | false::bs,x,y => (if x < 2 then left u else both v)::packets u v bs (x+1) y
  | true::bs,x,y => (if y < 2 then right u else both v)::packets u v bs x (y+1)
def duration (s : List Bool) := finish (serve (0,0) (packets 64 16 s 0 0))
def bin (t : Nat) := ((merges 4).filter (fun s => duration s == t)).length

theorem distribution :
    (merges 4).Nodup ∧ (merges 4).length = 70 ∧
    bin 192 = 36 ∧ bin 256 = 24 ∧ bin 320 = 10 := by decide +kernel

def privateCount (s : List Bool) :=
  ((packets 64 16 s 0 0).takeWhile (fun j => match j with | both _ => false | _ => true)).length

theorem order_law (s : List Bool) (hl : s.length = 8) (hc : s.count true = 4) :
    2 ≤ privateCount s ∧ privateCount s ≤ 4 ∧
    duration s + privateCount s * 64 = 448 := by
  have batch : (merges 4).all (fun m =>
      decide (2 ≤ privateCount m ∧ privateCount m ≤ 4 ∧ duration m + privateCount m * 64 = 448)) = true := by
    decide +kernel
  have hm : s ∈ merges 4 := (all_interleavings 4 s).2 ⟨hl,hc⟩
  exact of_decide_eq_true ((List.all_eq_true.mp batch) s hm)
#print axioms private_run
#print axioms first_shared
#print axioms all_interleavings
#print axioms distribution
#print axioms order_law
end Receive
