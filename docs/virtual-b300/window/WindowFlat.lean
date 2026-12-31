import WindowTwo
/-!
The one-width result is a theorem about the same per-request machine.
A second computation over chronological groups gives exactly the same
elapsed times, even at the integer capacities between effective widths.
-/
namespace Distributed.Widths.Flat
open VectorCompose VectorTail VectorOpt
set_option maxRecDepth 65536
set_option maxHeartbeats 20000000
variable {k : Nat} {xs : Batch}

def timesAt (k : Nat) := (row k).getD 0
def point : Nat → Nat
  | 1 => 8818
  | 2 => 4702
  | 3 => 3527
  | 4 => 2868
  | 5 => 2819
  | 6 => 2649
  | 7 => 2522
  | 8 => 2584
  | 9 => 2621
  | 10 => 2486
  | 11 => 2494
  | 12 => 2529
  | 13 => 2533
  | 14 => 2602
  | 15 => 2589
  | 16 => 2603
  | 17 => 2359
  | 18 => 2372
  | 19 => 2375
  | 20 => 2369
  | 21 => 2370
  | 22 => 2451
  | 23 => 2413
  | 24 => 2481
  | 25 => 2400
  | 26 => 2394
  | 27 => 2400
  | 28 => 2404
  | _ => 0

def intervals : Nat → List Nat
  | 1 => [8281,8800,8818]
  | 2 => [4183,4665,4702,4720]
  | 3 => [2990,3413,3527]
  | 4 => [2386,2714,2868,2886]
  | 5 => [2282,2585,2690,2764,2782,2801,2819]
  | 6 => [2241,2485,2612,2649,2667,2723,2760]
  | 7 => [2225,2432,2522,2541,2578,2614,2651,2670,2725,2762]
  | 8 => [2250,2424,2584,2603,2676,2750]
  | 9 => [2213,2402,2455,2492,2547,2584,2602,2621,2639,2676,2750]
  | 10 => [2262,2479,2486,2504,2578,2670]
  | 11 => [2252,2478,2494,2512,2549,2623,2697]
  | 12 => [2269,2510,2529,2548,2603,2751]
  | 13 => [2254,2441,2533,2551,2570,2607,2680]
  | 14 => [2305,2485,2602,2621,2694]
  | 15 => [2273,2390,2497,2589,2607,2644,2810]
  | 16 => [2269,2350,2382,2456,2603,2622,2695]
  | 17 => [2265,2311,2356,2359,2378,2433,2544,2618,2691]
  | 18 => [2296,2325,2372,2390,2446,2556,2667]
  | 19 => [2317,2373,2375,2393,2467,2596,2706]
  | 20 => [2330,2369,2388,2443,2517,2701]
  | 21 => [2331,2370,2389,2425,2444,2481,2536,2720]
  | 22 => [2338,2377,2414,2432,2451,2469,2488,2562,2746]
  | 23 => [2355,2394,2413,2431,2468,2486,2560,2726]
  | 24 => [2368,2407,2426,2481,2499,2555,2702]
  | 25 => [2361,2400,2419,2474,2548,2677]
  | 26 => [2355,2394,2413,2468,2505,2542,2615,2874]
  | 27 => [2361,2400,2419,2474,2548,2640]
  | 28 => [2365,2404,2423,2478,2552,2625,2884]
  | _ => []
def total (k t : Nat) :=
  12*keep (store t) (events (row24 (min 24 k))) + 136*rate k t

def same (k : Nat) :=
  List.replicate 12 (row24 (min 24 k)) ++ List.replicate 136 (row28 k)
theorem okGrid (l : 1 ≤ k) (u : k ≤ 28) : grid (same k) := by
  refine ⟨_,_,rfl,by simp,by simp,?_,?_⟩
  · intro p m
    rw [(List.mem_replicate.mp m).2]
    exact known24 (by omega) (by omega)
  · intro p m
    rw [(List.mem_replicate.mp m).2]
    exact known28 l u

abbrev bill (k : Nat) :=
  row k = some (timesAt k) ∧
  0 < 136 * rate k (point k) ∧
  (timesAt k-1)*den < point k*den + clock.l + 136*rate k (point k)*clock.h ∧
  (row24 (min 24 k)).2.1 ≤ timesAt k ∧ (row28 k).2.1 ≤ timesAt k ∧
  checkCuts (timesAt k) (total k) 0 (intervals k) = true ∧
  2769 ≤ timesAt k ∧ (timesAt k = 2769 ↔ k = 9)

theorem billTable : ∀ k : Fin 29, 1 ≤ k.val → bill k.val := by decide +kernel
theorem covered (l : 1 ≤ k) (u : k ≤ 28) : bill k :=
  billTable ⟨k,by omega⟩ l

theorem singleBound (l : 1 ≤ k) (u : k ≤ 28) (ps : Group)
    (g : grid (ps ++ List.replicate 136 (row28 k)))
    (c : calendar (work (ps ++ List.replicate 136 (row28 k))) xs) :
    timesAt k ≤ elapsed (ps ++ List.replicate 136 (row28 k)) xs := by
  obtain ⟨_,p,z,_⟩ := covered l u
  have w := ((exactCompletion g c _).mp (Nat.le_refl _)).2
  have num : 136*rate k (point k) ≤
      keep (store (point k)) (work (ps ++ List.replicate 136 (row28 k))) := by
    rw [tasks,appendKeep,repeated]
    exact Nat.le_add_left _ _
  have t := w (point k) (Nat.lt_of_lt_of_le p num)
  have q := Nat.lt_of_lt_of_le z (Nat.le_trans
    (Nat.add_le_add (Nat.le_refl _) (Nat.mul_le_mul_right clock.h num)) t)
  exact Nat.le_of_not_gt fun h =>
    (Nat.not_lt.mpr (Nat.mul_le_mul_right den (Nat.le_sub_one_of_lt h))) q

theorem consistent (l : 1 ≤ k) (u : k ≤ 28) (c : calendar (work (same k)) xs) :
    elapsed (same k) xs = timesAt k := by
  have g := okGrid l u
  obtain ⟨_,_,_,sl,bg,cuts,_⟩ := covered l u
  apply Nat.le_antisymm _ (singleBound l u _ g c)
  apply (exactCompletion g c (timesAt k)).mpr
  have f : ∀ t, keep (store t) (work (same k)) = total k t := by
    intro t
    rw [same,tasks,appendKeep,repeated,repeated]
    rfl
  refine ⟨?_,fun t p => cutsOK f 0 (intervals k) cuts t (Nat.zero_le _) p⟩
  rw [limits]
  intro x m
  simp only [same,List.mem_append,List.mem_replicate] at m
  rcases m with ⟨_,rfl⟩|⟨_,rfl⟩
  · exact sl
  · exact bg

theorem allSectors (q : Nat) (v : 16 ≤ q) (c : calendar (work (same (effective q))) xs) :
    elapsedAt q = some (elapsed (same (effective q)) xs) ∧
    2769 ≤ elapsed (same (effective q)) xs ∧
    (elapsed (same (effective q)) xs = 2769 ↔ 144 ≤ q ∧ q ≤ 159) := by
  have l : 1 ≤ effective q := by unfold effective;omega
  have u : effective q ≤ 28 := by unfold effective;omega
  rw [consistent l u c,exactAt VectorFull.covers]
  obtain ⟨n,_,_,_,_,_,p,r⟩ := covered l u
  rw [r]
  exact ⟨n,p,by unfold effective;omega⟩

theorem optimums :
    (∀ ps xs, grid ps → calendar (work ps) xs → 2750 ≤ elapsed ps xs) ∧
    (∀ a b xs, admitted a b → calendar (work (chip a b)) xs → binary b →
       2754 ≤ elapsed (chip a b) xs) ∧
    (∀ k ps xs, 1 ≤ k → k ≤ 28 → grid (ps ++ List.replicate 136 (row28 k)) →
       calendar (work (ps ++ List.replicate 136 (row28 k))) xs →
       2769 ≤ elapsed (ps ++ List.replicate 136 (row28 k)) xs) := by
  refine ⟨fun _ _ g c => bound g c,fun _ _ _ h c z => Pair.blocked z h c,?_⟩
  intro k ps xs l u g c
  obtain ⟨_,_,_,_,_,_,n,_⟩ := covered l u
  exact Nat.le_trans n (singleBound l u ps g c)

theorem attainableOne : grid (same 9) ∧
    ∃ xs, calendar (work (same 9)) xs ∧ elapsed (same 9) xs = 2769 := by
  obtain ⟨x,h⟩ := existsCalendar (work (same 9))
  exact ⟨okGrid (by decide) (by decide),x,h,consistent (by decide) (by decide) h⟩

#print axioms billTable
#print axioms allSectors
#print axioms optimums
#print axioms attainableOne
end Distributed.Widths.Flat
