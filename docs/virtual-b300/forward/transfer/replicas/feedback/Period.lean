import Forget
namespace StackLaw.Copies.Period
open Visibility
set_option maxHeartbeats 1600000
variable {σ α : Type}

/-!
A cycle certificate compares states or sufficient summaries. A cycle
in an output counter cannot be substituted for the state hypothesis.
-/
def state (step : σ → σ) (start : σ) : Nat → σ
  | 0 => start
  | n+1 => step (state step start n)

theorem stable (step : σ → σ) (start : σ) (readout : σ → α) (R : σ → σ → Prop)
    (sound : ∀ a b, R a b → readout a = readout b ∧ R (step a) (step b))
    (n period : Nat)
    (repeatState : R (state step start n) (state step start (n+period))) (t : Nat) :
    readout (state step start (n+t)) = readout (state step start (n+(t+period))) := by
  have shift : R (state step start (n+t)) (state step start (n+(t+period))) := by
    induction t with
    | zero => simpa using repeatState
    | succ t ih =>
      rw [Nat.succ_add,Nat.add_succ,Nat.add_succ,state,state]
      exact (sound _ _ ih).2
  exact (sound _ _ shift).1

theorem index (answers : Nat → α) (p : Nat) (_positive : 0 < p)
    (copy : ∀ n, answers n = answers (n+p)) (t : Nat) :
    answers t = answers (t % p) := by
  have shift (m j : Nat) : answers (m+j*p) = answers m := by
    induction j with
    | zero => simp
    | succ j ih =>
      rw [Nat.succ_mul,←Nat.add_assoc,←copy,ih]
  have id : t%p + t/p*p = t := by rw [Nat.mul_comm (t/p),Nat.mod_add_div]
  calc
    answers t = answers (t%p + t/p*p) := congrArg answers id.symm
    _ = answers (t%p) := shift _ _


theorem certificate (step : σ → σ) (start : σ) (readout : σ → α)
    (n p : Nat) (positive : 0 < p) (eq : state step start n = state step start (n+p))
    (t : Nat) : readout (state step start (n+t)) = readout (state step start (n+t%p)) := by
  have lift : ∀ x y, x = y → readout x = readout y ∧ step x = step y :=
    fun _ _ e => ⟨congrArg _ e,congrArg _ e⟩
  exact index (fun j => readout (state step start (n+j))) p positive
    (stable step start readout Eq lift n p eq) t

variable {ι : Type} [DecidableEq ι]
theorem sufficient (c : ι → Nat) (home s : Ranks ι) (q : Tree ι α)
    (ok : guarded home q)
    (n p : Nat) (positive : 0 < p)
    (repeatState : sameOn c home (state (fun a => (walk c a q).2) s n)
                                 (state (fun a => (walk c a q).2) s (n+p))) (t : Nat) :
    let output := fun j => (walk c (state (fun a => (walk c a q).2) s (n+j)) q).1
    output t = output (t%p) := by
  let step := fun a => (walk c a q).2
  let emit := fun a => (walk c a q).1
  have lift : ∀ a b, sameOn c home a b → emit a = emit b ∧ sameOn c home (step a) (step b) :=
    fun a b h => replay c home a b h q ok
  exact index (fun j => emit (state step s (n+j))) p positive
    (stable step s emit _ lift n p repeatState) t

-- Integer sum for any whole number of cycles beyond the prefix.
def total (v : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n+1 => total v n + v n

theorem add (v : Nat → Nat) (n m : Nat) :
    total v (n+m) = total v n + total (fun x => v (n+x)) m := by
  induction m with
  | zero => simp [total]
  | succ m ih =>
    change total v (n+m) + v (n+m) = total v n + (total (fun x => v (n+x)) m + v (n+m))
    rw [ih,Nat.add_assoc]

theorem sumOfCycles (v : Nat → Nat) (period : Nat) (copy : ∀ j, v j = v (j+period))
    (cycles : Nat) : total v (period*cycles) = cycles * total v period := by
  induction cycles with
  | zero => simp [total]
  | succ m ih =>
    have eq : (fun x => v (period+x)) = v :=
      funext fun x => by rw [Nat.add_comm,(copy x).symm]
    rw [Nat.mul_succ,Nat.add_comm,add,eq,ih,Nat.succ_mul,Nat.add_comm]

#print axioms certificate
#print axioms sufficient
#print axioms sumOfCycles
end StackLaw.Copies.Period
