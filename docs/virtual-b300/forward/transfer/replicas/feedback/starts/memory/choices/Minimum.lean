import Average
import Robust
import Lower
namespace Observations.Trials
set_option maxHeartbeats 150000000
set_option maxRecDepth 20000

-- One-based fmax calls 1,2,10 correspond to indices 12,13,21.
def meanLoss0 : Loss := ⟨[12],6,10,⟨0,0,⟨1569,1225,1225,110236380,115168080⟩⟩⟩
def meanLoss1 : Loss := ⟨[13],13,14,⟨0,0,⟨50435,50723,50435,-142040690,-7686035⟩⟩⟩
def meanLoss2 : Loss := ⟨[21],13,14,⟨0,0,⟨3540,3611,3540,-30125480,-14595055⟩⟩⟩
def meanLosses := [meanLoss0,meanLoss1,meanLoss2]
def seedLoss0 : Loss := ⟨[12],2,13,⟨2,1,⟨6641,5290,5290,397578720,438812810⟩⟩⟩
def seedLoss1 : Loss := ⟨[16,18,19,20,22,23],12,15,⟨3,1,⟨8010,8017,8010,-18743680,-38701180⟩⟩⟩
def seedLoss2 : Loss := ⟨[15,19,22],12,15,⟨3,1,⟨11294,11265,11265,-11253240,-23813760⟩⟩⟩
def seedLoss3 : Loss := ⟨[14,15,16,17,20,23],12,15,⟨3,4,⟨1,1,1,-3740,-3660⟩⟩⟩
def seedLoss4 : Loss := ⟨[13,17,20,22],12,13,⟨2,4,⟨1,1,1,2210,9040⟩⟩⟩
def seedLoss5 : Loss := ⟨[13,17,19,20],12,13,⟨2,4,⟨760,799,760,-12132730,-7555940⟩⟩⟩
def seedLoss6 : Loss := ⟨[13,16,17,19,22,23],7,15,⟨3,1,⟨13642,10755,10755,798922720,602474300⟩⟩⟩
def seedLoss7 : Loss := ⟨[13,14],10,12,⟨1,4,⟨19624,19185,19185,-8204620,-126202500⟩⟩⟩
def seedLosses := [seedLoss0,seedLoss1,seedLoss2,seedLoss3,seedLoss4,seedLoss5,seedLoss6,seedLoss7]

theorem averagePass : meanLosses.all (validLoss book mean average) = true := by decide +kernel
theorem seedPass : seedLosses.all (validLoss book seeds robust) = true := by decide +kernel
theorem omitOnly : ∀ d ∈ seedLosses, d.gone ⊆ relevant := by decide +kernel
theorem threeFail : insufficient seedLosses = true := by decide +kernel
theorem tripleRange : triple ⊆ allCalls := by decide
theorem quartetRange : quartet ⊆ allCalls := by decide

theorem averageNeeded {m : Picks} (within : m ⊆ allCalls) (h : Retains book mean m) :
    triple ⊆ m := by
  have a : Hits m meanLosses := hitAll averageSound tripleRange
    (fun _ z => z) (fun _ z => z) averagePass within h
  have h1 := a meanLoss0 (by simp [meanLosses])
  have h2 := a meanLoss1 (by simp [meanLosses])
  have h3 := a meanLoss2 (by simp [meanLosses])
  simp [meanLoss0] at h1
  simp [meanLoss1] at h2
  simp [meanLoss2] at h3
  intro i mem
  simp [triple] at mem
  rcases mem with rfl|rfl|rfl <;> assumption

theorem averageComplete : Retains book mean triple :=
  sufficesFor averageSound tripleRange (fun _ z => z) (fun _ z => z)

theorem exactMean {m : Picks} (within : m ⊆ allCalls) :
    Retains book mean m ↔ triple ⊆ m :=
  ⟨averageNeeded within,extend averageComplete⟩

theorem minimumThree : triple.length = 3 ∧ Retains book mean triple ∧
    ∀ m, m ⊆ allCalls → Retains book mean m → 3 ≤ m.length := by
  refine ⟨rfl,averageComplete,?_⟩
  intro m within ok
  exact (show triple.Nodup from by decide).length_le_of_subset (averageNeeded within ok)

theorem robustNeeded {m c : Picks} (low : seeds ⊆ c) (high : c ⊆ both)
    (within : m ⊆ allCalls) (h : Retains book c m) :
    4 ≤ (m.filter eligible).length :=
  atLeastFour omitOnly threeFail
    (hitAll robustSound quartetRange low high seedPass within h)

theorem minimumFour {c : Picks} (low : seeds ⊆ c) (high : c ⊆ both) :
    quartet.length = 4 ∧ Retains book c quartet ∧
    ∀ m, m ⊆ allCalls → Retains book c m → 4 ≤ m.length := by
  refine ⟨rfl,sufficesFor robustSound quartetRange low high,?_⟩
  intro m within ok
  exact Nat.le_trans (robustNeeded low high within ok) (List.length_filter_le _ _)

theorem minimumFive {c : Picks} (low : seeds ⊆ c) (high : c ⊆ both) :
    five.length = 5 ∧ Retains book mean five ∧ Retains book c five ∧
    ∀ m, m ⊆ allCalls → Retains book mean m → Retains book c m → 5 ≤ m.length := by
  refine ⟨rfl,extend averageComplete (by decide),
    extend (minimumFour low high).2.1 (by decide),?_⟩
  intro m within h1 h2
  have hit := averageNeeded within h1 (by decide : 21 ∈ triple)
  have many := robustNeeded low high within h2
  have lost := lostOne hit
  omega

theorem certifiedCounts :
    tally average = 209 ∧ tally robust = 207 ∧
    ∀ p q, p < q → q < 24 →
      (splitPair (average p q) = true ↔ ¬ Overlap book mean p q allCalls) ∧
      (∀ c, seeds ⊆ c → c ⊆ both →
        (splitPair (robust p q) = true ↔ ¬ Overlap book c p q allCalls)) := by
  refine ⟨averageTotal,robustTotal,?_⟩
  intro p q lt lim
  constructor
  · exact (result (c:=mean) averageSound tripleRange (fun _ z => z) (fun _ z => z) lt lim).1
  · intro c lo hi
    exact (result robustSound quartetRange lo hi lt lim).1

#print axioms exactMean
#print axioms minimumThree
#print axioms minimumFour
#print axioms minimumFive
#print axioms certifiedCounts
end Observations.Trials
