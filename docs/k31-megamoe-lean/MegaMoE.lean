import Std

/-!
# K3.1 MegaMoE 的最优性边界
Lean 4.37.1，唯一依赖为 Std。运行方式为 lean MegaMoE.lean。

本文件手工抽象了 SM103 上的双 CTA 调度与远端激活读取。
证明对象是整数模型和路由数据语义。CUDA 源码到模型的对应关系由人检查。
不假设任何访存延迟、链路吞吐、实际缓存命中率或 GPU 调度时长。

## 1. 按专家独立调度时的行数下界
cd 为向上整除，align 将行数向上补齐到 16 的倍数。
b 为每个 M 分块的最大行数，n 为当前专家的有效行数。
-/
namespace K31
def cd (n d : Nat) : Nat := (n + d - 1) / d
def align (n : Nat) : Nat := cd n 16 * 16
theorem cd_le {n d k : Nat} (hd : 0 < d) : cd n d ≤ k ↔ n ≤ k*d := by
  unfold cd
  rw [Nat.div_le_iff_le_mul hd]
  omega
theorem cd_covers {n d : Nat} (hd : 0 < d) : n ≤ cd n d * d :=
  (cd_le hd).mp (Nat.le_refl _)
theorem positive {n d : Nat} (hn : 0 < n) (hd : 0 < d) : 0 < cd n d := by
  have h := cd_covers (n := n) hd
  apply Nat.pos_of_ne_zero
  intro he
  rw [he, Nat.zero_mul] at h
  omega

-- 先确定分块数，再取 16 对齐的均衡步长。末块按剩余有效行数单独对齐。
def stride (n b : Nat) := max (align (cd n (max (cd n b) 1))) 16
def headRows (n b : Nat) := (cd n b - 1) * stride n b
def issued (n b : Nat) := if n = 0 then 0 else
  headRows n b + align (min (n - headRows n b) (stride n b))

-- 前 k−1 块严格覆盖少于 n 行，剩下的有效行必定能放入末块。
theorem split {n b : Nat} (hn : 0 < n) (hb : 0 < b) (ha : 16 ∣ b) :
    16 ∣ stride n b ∧ stride n b ≤ b ∧
    headRows n b < n ∧ n ≤ headRows n b + stride n b := by
  have hc := positive hn hb
  have h1 := positive hn hc
  have h2 : 16 ≤ align (cd n (cd n b)) := by
    unfold align
    have h := positive h1 (by decide : 0 < 16)
    omega
  have hs : stride n b = align (cd n (cd n b)) := by
    unfold stride
    rw [Nat.max_eq_left hc, Nat.max_eq_left h2]
  have h3 : cd n (cd n b) ≤ b := (cd_le hc).mpr (by
    rw [Nat.mul_comm b]
    exact cd_covers hb)
  have h4 : stride n b ≤ b := by
    rw [hs]
    unfold align cd
    have hm := Nat.mod_eq_zero_of_dvd ha
    unfold cd at h3
    omega
  have h5 : headRows n b < n := by
    have ht : cd n b - 1 < cd n b := by omega
    have hk : (cd n b - 1)*b < n := by
      apply Nat.lt_of_not_ge
      intro he
      have h := (cd_le hb).mpr he
      omega
    exact Nat.lt_of_le_of_lt (Nat.mul_le_mul_left _ h4) hk
  refine ⟨by rw [hs]; exact Nat.dvd_mul_left 16 _, h4, h5, ?_⟩
  unfold headRows
  rw [← Nat.succ_mul, show (cd n b - 1).succ = cd n b by omega, Nat.mul_comm]
  apply (cd_le hc).mp
  rw [hs]
  exact cd_covers (by decide : 0 < 16)

theorem rowCost {n b : Nat} (hb : 0 < b) (ha : 16 ∣ b) :
    issued n b = align n := by
  by_cases h : n = 0
  · subst n; rfl
  obtain ⟨hd,_,ht,hl⟩ := split (Nat.pos_of_ne_zero h) hb ha
  have hp : 16 ∣ headRows n b := Nat.dvd_mul_left_of_dvd hd _
  have hm := Nat.mod_eq_zero_of_dvd hp
  unfold issued
  rw [ite_eq_right h, Nat.min_eq_left (by omega : n - headRows n b ≤ stride n b)]
  unfold align cd
  omega

-- 与任意同一专家、同一粒度、覆盖全部 n 行的替代分块方案比较。
theorem rowOptimal {n b : Nat} (hb : 0 < b) (ha : 16 ∣ b)
    (other : List Nat) (grain : ∀ r ∈ other, 16 ∣ r) (cover : n ≤ other.sum) :
    issued n b ≤ other.sum := by
  have h : 16 ∣ other.sum := by
    clear cover
    induction other with
    | nil => exact Nat.dvd_zero 16
    | cons y ys ih =>
      rw [List.sum_cons]
      exact Nat.dvd_add (grain y (by simp)) (ih (by intro x hx; exact grain x (by simp [hx])))
  rw [rowCost hb ha]
  have hmod := Nat.mod_eq_zero_of_dvd h
  unfold align cd
  omega
#print axioms rowCost
#print axioms rowOptimal
end K31

/-! ## 2. 远端激活读取
每条路由保留来源、token、专家、槽位和权重的比特表示。
数据去重的键只包含来源、token 和目标 GPU。一次分发内源数据不可变。
同一键对应的一份激活和缩放因子可以供目标 GPU 的多个本地专家复用。
本模型不允许跨目标的广播合并，也没有对本地副本的容量、生命周期或同步时间建模。
-/
namespace K31
structure R where
  src : Nat
  token : Nat
  expert : Nat
  slot : Nat
  gateBits : Nat
deriving DecidableEq, Repr
abbrev Key := Nat × Nat × Nat
def key (r : R) : Key := (r.src, r.token, r.expert / 112)
def remote (r : R) := r.src != r.expert / 112
def requests (rs : List R) : List Key := (rs.filter remote).map key
def unique : List Key → List Key
  | [] => []
  | x::xs => let tail := unique xs; if x ∈ tail then tail else x::tail

theorem unique_mem (x : Key) (xs : List Key) : x ∈ unique xs ↔ x ∈ xs := by
  induction xs with
  | nil => simp [unique]
  | cons a xs ih =>
    rw [unique]
    dsimp only
    split
    · rename_i h
      simp only [List.mem_cons, ← ih]
      exact ⟨Or.inr, fun h' => h'.elim (fun he => he.symm ▸ h) id⟩
    · simp only [List.mem_cons, ih]

theorem unique_nodup (xs : List Key) : (unique xs).Nodup := by
  induction xs with
  | nil => simp [unique]
  | cons a xs ih =>
    rw [unique]
    dsimp only
    split
    · exact ih
    · rename_i h
      exact List.nodup_cons.mpr ⟨h,ih⟩

-- 每个键代表一份传给单个远端目标的载荷。本地读取不计入远端请求。
def delivered {α : Type} (plan : List Key) (mem : Nat → Nat → α) (r : R) : Option α :=
  if remote r then
    if key r ∈ plan then some (mem r.src r.token) else none
  else some (mem r.src r.token)
-- Bool 足以检验是否缺失某条路由的输入。preserve 对任意载荷和逐路由函数成立。
def adequate (rs : List R) (plan : List Key) : Prop :=
  ∀ (mem : Nat → Nat → Bool), ∀ r ∈ rs, delivered plan mem r = some (mem r.src r.token)

theorem staged_ok {α : Type} (rs : List R) (mem : Nat → Nat → α)
    (r : R) (hr : r ∈ rs) :
    delivered (unique (requests rs)) mem r = some (mem r.src r.token) := by
  unfold delivered
  split
  · rename_i h
    have h' : key r ∈ unique (requests rs) := (unique_mem _ _).mpr
      (List.mem_map.mpr ⟨r,List.mem_filter.mpr ⟨hr,h⟩,rfl⟩)
    simp [h']
  · rfl

theorem preserve {α β : Type} (rs : List R) (mem : Nat → Nat → α)
    (use : R → Option α → β) :
    rs.map (fun r => use r (delivered (unique (requests rs)) mem r)) =
    rs.map (fun r => use r (some (mem r.src r.token))) := by
  exact List.map_congr_left (by intro r hr; rw [staged_ok rs mem r hr])

theorem optimalPulls (rs : List R) :
    adequate rs (unique (requests rs)) ∧
    ∀ plan, adequate rs plan → (unique (requests rs)).length ≤ plan.length := by
  refine ⟨fun m r h => staged_ok rs m r h, ?_⟩
  intro plan h
  apply List.Nodup.length_le_of_subset (unique_nodup _)
  intro k hk
  obtain ⟨r,hr,eq⟩ := List.mem_map.mp ((unique_mem _ _).mp hk)
  obtain ⟨hr1,hr2⟩ := List.mem_filter.mp hr
  subst k
  have u := h (fun _ _ => false) r hr1
  by_cases hv : key r ∈ plan
  · exact hv
  · simp [delivered, hr2, hv] at u

-- t 为整个 8 卡批次的全局 token 行号。权重位只在这个计数例子中固定为 0。
-- 命题只要求核函数接受的索引合法，不要求某组特定模型参数能生成这套路由。
def route (t j : Nat) : R :=
  ⟨t / 80, t, 112*(j / 2) + 2*(t / 92) + j % 2, j, 0⟩
def row (t : Nat) := (List.range 16).map (route t)
theorem owners (t j : Nat) (ht : t < 640) (hj : j < 16) :
    (route t j).expert < 896 ∧ (route t j).expert / 112 = j / 2 ∧ (route t j).src < 8 := by
  simp only [route]
  omega
theorem different (t i j : Nat) (ht : t < 640) (hi : i < 16) (hj : j < 16)
    (hne : i ≠ j) : (route t i).expert ≠ (route t j).expert := by
  have h1 := (owners t i ht hi).2.1
  have h2 := (owners t j ht hj).2.1
  simp only [route] at *
  omega

theorem witness : (row 0).length = 16 ∧
    ((row 0).map R.expert).Nodup ∧
    (requests (row 0)).length = 14 ∧
    (unique (requests (row 0))).length = 7 ∧
    (requests (row 0)).length * 3696 = 51744 ∧
    (unique (requests (row 0))).length * 3696 = 25872 := by decide

#print axioms witness
#print axioms optimalPulls
#print axioms preserve
#print axioms owners
#print axioms different
end K31

/-! ## 3. 构造反例，固定模型形状和路由后更改分块容量 -/
namespace K31
theorem exact_owner_group (t i g j : Nat) (ht : t < 640) (hi : i < 16)
    (hg : g < 7) (hj : j < 16) :
    (route t i).expert = (route (92*g) j).expert ↔
    (i = j ∧ 92*g ≤ t ∧ t < 92*(g+1)) := by
  have h1 := (owners t i ht hi).2.1
  have h2 := (owners (92*g) j (by omega) hj).2.1
  simp only [route] at *
  omega
def load (g : Nat) := min 640 (92*(g+1)) - (92*g)
theorem bucket (g : Nat) (hg : g < 7) :
    load g = (if g = 6 then 88 else 92) := by
  unfold load
  split <;> omega

-- 仅对应 SM103、至少 148 个 SM、EP8、MXFP8×MXFP4、每卡输入 ≤256 行的分支。
-- 将阈值乘 100 后用整数比较。反例中的 80 行远离浮点阈值。
def tileChoice (rows : Nat) :=
  let n := rows*8*16*100
  if n < 35*896 then 16 else if n < 220*896 then 32
  else if n < 1495*896 then 80 else if n < 3700*896 then 96 else 128
def sumExperts (f : Nat → Nat) := 16*(6 * f 92 + f 88)
def tiles (b : Nat) := sumExperts (fun n => cd n b)
def mats (b : Nat) := sumExperts (fun n => issued n b)
def clusters := (3072*2/128/2) + (3584/128/2)
theorem counter :
    6*92+88 = 640 ∧ sumExperts id = 640 * 16 ∧
    tileChoice 80 = 80 ∧ tileChoice 106 = 96 ∧
    stride 92 80 = 48 ∧ stride 88 80 = 48 ∧
    issued 92 80 = 96 ∧ issued 92 96 = 96 ∧
    mats 80 = 10752 ∧ mats 96 = 10752 ∧
    tiles 80 = 224 ∧ tiles 96 = 112 ∧
    tiles 80 * clusters = 8512 ∧ tiles 96 * clusters = 4256 := by decide
theorem minimal (b : Nat) (hb : 0 < b) : tiles 96 ≤ tiles b := by
  have h := positive (by decide : 0 < 92) hb
  have h' := positive (by decide : 0 < 88) hb
  have hc : tiles 96 = 112 := by decide
  rw [hc]
  change 112 ≤ 16 * (6 * cd 92 b + cd 88 b)
  omega
theorem fewer : ¬ (∀ b : Nat, 0 < b → 16 ∣ b → tiles (tileChoice 80) ≤ tiles b) := by
  intro h
  exact (by decide : ¬ tiles (tileChoice 80) ≤ tiles 96) (h 96 (by decide) (by decide))

-- 假设相同的每任务基础开销，比较两种方案其余开销的差额。不是硬件计时模型。
theorem crossing (p80 p96 shared cost : Nat) :
    shared + 4256 * cost + p96 < shared + 8512 * cost + p80 ↔ p96 < p80 + 4256 * cost := by omega

-- 仅验证 replay.py 的固定合成样本计数所对应的差值、字节数和百分比区间。
-- Python 负责生成样本，Lean 不核验随机数生成器、样本来源或真实网络流量。
theorem synthetic :
    824423 - 364545 = 459878 ∧
    459878 * (3584+112) = 1699709088 ∧
    5578 * 824423 ≤ 10000 * 459878 ∧ 10000 * 459878 < 5579 * 824423 := by decide

#print axioms exact_owner_group
#print axioms bucket
#print axioms counter
#print axioms minimal
#print axioms fewer
#print axioms synthetic
#print axioms crossing
end K31

/-! ## 4. 每块的矩阵指令发射次数及逐块有效行数
两次投影每个 M 分块有 24 和 14 个 CTA 对任务。一次 MMA 沿 K 方向推进 32 个元素。
以下计数只涵盖两次投影的主体，不表示反汇编指令总数或耗时。
-/
namespace K31
def opPerTile : Nat := (2*3072 / 256)*(3584 / 32) + (3584 / 256)*(3072 / 32)
def ops (b : Nat) := tiles b * opPerTile
theorem lower (b : Nat) (hb : b > 0) : ops 96 ≤ ops b :=
  Nat.mul_le_mul_right _ (minimal b hb)
theorem issues :
    opPerTile = 4032 ∧ ops 80 = 903168 ∧ ops 96 = 451584 ∧
    ops 80 = 2 * ops 96 ∧ mats 80 = mats 96 := by decide

theorem executedRows (n b i : Nat) (hn : n > 0) (hb : b > 0) (h : 16 ∣ b)
    (hi : i < cd n b) :
    min (n - i * stride n b) (stride n b) =
      if i = cd n b - 1 then n - headRows n b else stride n b := by
  obtain ⟨_,_,ht,hl⟩ := split hn hb h
  split
  · rename_i he
    rw [he]
    exact Nat.min_eq_left (by unfold headRows at hl; omega)
  · rename_i he
    have hle : i + 1 ≤ cd n b - 1 := by omega
    have hmul := Nat.mul_le_mul_right (stride n b) hle
    rw [Nat.add_mul, Nat.one_mul] at hmul
    unfold headRows at ht
    exact Nat.min_eq_right (by omega)
#print axioms executedRows
#print axioms lower
#print axioms issues
end K31

/-! ## 5. 从路由公式到负载直方图
每组与每个槽位对应一个专家。每组实际覆盖连续区间 [92g, min(640,92(g+1)))。
exact_owner_group 排除了其他组或槽位对同一专家的额外贡献。 -/
namespace K31
theorem covers_group (t j : Nat) (ht : t < 640) (hj : j < 16) :
    ∃ g < 7, (route t j).expert = (route (92*g) j).expert := by
  have h : t/92 < 7 := by omega
  refine ⟨t/92, h, (exact_owner_group t j (t/92) j ht hj h hj).mpr ?_⟩
  omega

theorem distinct_groups (g h i j : Nat) (hg : g < 7) (hh : h < 7)
    (hi : i < 16) (hj : j < 16)
    (eq : (route (92*g) i).expert = (route (92*h) j).expert) :
    g = h ∧ i = j := by
  have u := (exact_owner_group (92*g) i h j (by omega) hi hh hj).mp eq
  omega

theorem summarize (f : Nat → Nat) :
    16 * ((List.range 7).map (fun g => f (load g))).sum = sumExperts f := by
  have sizes : (List.range 7).map load = [92,92,92,92,92,92,88] := by decide
  change 16 * ((List.range 7).map (f ∘ load)).sum = _
  rw [← List.map_map, sizes]
  simp only [List.map_cons, List.map_nil, List.sum_cons, List.sum_nil, sumExperts]
  omega

theorem two_per_owner (t d : Nat) (ht : t < 640) (_hd : d < 8) :
    ∀ j < 16, (route t j).expert / 112 = d ↔ j = 2*d ∨ j = 2*d + 1 := by
  intro j hj
  rw [(owners t j ht hj).2.1]
  omega

theorem threshold (n : Nat) (lo : 80 < n) (hi : n ≤ 96) :
    cd n 80 = 2 ∧ cd n 96 = 1 ∧ issued n 80 = 96 ∧ issued n 96 = 96 := by
  rw [rowCost (b:=80) (by decide) (by decide), rowCost (b:=96) (by decide) (by decide)]
  unfold align cd
  omega

#print axioms covers_group
#print axioms distinct_groups
#print axioms summarize
#print axioms two_per_owner
#print axioms threshold
end K31

/-! ## 6. 可执行的 96 行分块器
每位专家单独调用，顺序保留路由。满块取 96 行，尾块按 16 对齐。
合法对手可用任意顺序和任意宽度组合，只要求覆盖需求，每块为 16 的倍数且不超过 96 行。
这里证明分块数、矩阵行数和远端逻辑载荷数。并行运行时间不在目标函数内。
-/
namespace K31
def pack96 {α : Type} (xs : List α) : List (List α) :=
  if _h : xs.length = 0 then [] else xs.take 96 :: pack96 (xs.drop 96)
termination_by xs.length
decreasing_by simp; omega

def widths {α : Type} (blocks : List (List α)) : List Nat :=
  blocks.map (fun b => align b.length)

theorem packing {α : Type} (xs : List α) :
    (pack96 xs).flatten = xs ∧
    (∀ b ∈ pack96 xs, 0 < b.length ∧ b.length ≤ align b.length ∧
       16 ∣ align b.length ∧ align b.length ≤ 96) ∧
    (pack96 xs).length = cd xs.length 96 ∧
    (widths (pack96 xs)).sum = align xs.length := by
  induction xs using pack96.induct with
  | case1 xs h =>
    have hz : xs = [] := List.length_eq_zero_iff.mp h
    subst xs
    simp [pack96, widths, align, cd]
  | case2 xs h ih =>
    obtain ⟨hf, hvalid, hc, hw⟩ := ih
    rw [pack96, dite_eq_right h]
    refine ⟨by rw [List.flatten_cons, hf, List.take_append_drop], ?_, ?_, ?_⟩
    · intro b hb
      rcases List.mem_cons.mp hb with rfl | hin
      · rw [List.length_take]
        refine ⟨by omega, ?_, Nat.dvd_mul_left 16 _, ?_⟩ <;> unfold align cd <;> omega
      · exact hvalid b hin
    · rw [List.length_cons, hc, List.length_drop]
      unfold cd
      omega
    · change align (xs.take 96).length + (widths (pack96 (xs.drop 96))).sum = _
      rw [hw, List.length_take, List.length_drop]
      unfold align cd
      omega

theorem capped (ws : List Nat) (h : ∀ w ∈ ws, w ≤ 96) : ws.sum ≤ ws.length * 96 := by
  induction ws with
  | nil => simp
  | cons w ws ih =>
    have a := h w (by simp)
    have b := ih (by intro x hx; exact h x (by simp [hx]))
    simp only [List.length_cons, List.sum_cons]
    omega

-- 对所有合法输入，与任意能覆盖输入的 96 行以内分块比较，无需穷举候选调度。
theorem optimal96 {α : Type} (xs : List α) (ws : List Nat)
    (grain : ∀ w ∈ ws, 16 ∣ w) (cap : ∀ w ∈ ws, w ≤ 96) (cover : xs.length ≤ ws.sum) :
    (pack96 xs).length ≤ ws.length ∧ (widths (pack96 xs)).sum ≤ ws.sum := by
  obtain ⟨_,_,hc,hw⟩ := packing xs
  rw [hc, hw, ← rowCost (n:=xs.length) (b:=96) (by decide) (by decide)]
  exact ⟨(cd_le (by decide : 0 < 96)).mpr (Nat.le_trans cover (capped ws cap)),
         rowOptimal (by decide) (by decide) ws grain cover⟩

-- 若一个专家最多有 96 行，即使去掉对手的容量限制，也无法再少用一块。
theorem smallOptimal {α : Type} (xs : List α) (hs : xs.length ≤ 96)
    (ws : List Nat) (cover : xs.length ≤ ws.sum) : (pack96 xs).length ≤ ws.length := by
  rw [(packing xs).2.2.1]
  cases ws with
  | nil => simp at cover; simp [cover, cd]
  | cons w ws => rw [List.length_cons]; unfold cd; omega
#print axioms packing
#print axioms optimal96
#print axioms smallOptimal
end K31

/-! ## 7. 可执行的载荷缓存与逐路由计算
每个键物化一次，一次分发内键值表只读。按专家稳定分桶后分块。
同一条路由使用同一输入、专家和门控位，最后以调用方给出的顺序做归约。
-/
namespace K31
def pulls (rs : List R) := unique (requests rs)
def cache {α : Type} (rs : List R) (mem : Nat → Nat → α) :=
  (pulls rs).map (fun k => (k, mem k.1 k.2.1))

theorem lookupCache {α : Type} (ks : List Key) (mem : Nat → Nat → α)
    (k : Key) (h : k ∈ ks) :
    ((ks.map (fun u => (u, mem u.1 u.2.1))).lookup k) = some (mem k.1 k.2.1) := by
  induction ks with
  | nil => simp at h
  | cons a ks ih =>
    by_cases eq : k = a
    · subst a; simp
    · have hh := ih ((List.mem_cons.mp h).resolve_left eq)
      have he : (k == a) = false := by simp [eq]
      simp [List.lookup, he, hh]

def fetch {α : Type} (mem : Nat → Nat → α) (buf : List (Key × α)) (r : R) :=
  if remote r then buf.lookup (key r) else some (mem r.src r.token)

theorem fetched {α : Type} (rs : List R) (mem : Nat → Nat → α) (r : R) (h : r ∈ rs) :
    fetch mem (cache rs mem) r = some (mem r.src r.token) := by
  unfold fetch
  split
  · rename_i hr
    have hk : key r ∈ pulls rs :=
      (unique_mem _ _).mpr (List.mem_map.mpr ⟨r,List.mem_filter.mpr ⟨h,hr⟩,rfl⟩)
    exact lookupCache (pulls rs) mem (key r) hk
  · rfl

theorem cacheOptimal {α : Type} (rs : List R) (mem : Nat → Nat → α)
    (p : List Key) (hp : adequate rs p) :
    (cache rs mem).length ≤ p.length ∧
    (∀ r ∈ rs, fetch mem (cache rs mem) r = some (mem r.src r.token)) := by
  unfold cache
  rw [List.length_map]
  exact ⟨(optimalPulls rs).2 p hp, fetched rs mem⟩

def bucketFor (e : Nat) (rs : List R) := rs.filter (fun r => r.expert == e)
def runExpert {α β : Type} (e : Nat) (rs : List R) (mem : Nat → Nat → α)
    (use : R → Option α → β) :=
  let buf := cache rs mem
  let blocks := pack96 (bucketFor e rs)
  (blocks.map (fun b => b.map (fun r => use r (fetch mem buf r)))).flatten

theorem expertCorrect {α β : Type} (e : Nat) (rs : List R) (mem : Nat → Nat → α)
    (use : R → Option α → β) :
    runExpert e rs mem use =
    (bucketFor e rs).map (fun r => use r (some (mem r.src r.token))) := by
  unfold runExpert
  dsimp only
  rw [← List.map_flatten, (packing _).1]
  exact List.map_congr_left (by
    intro r hr
    rw [fetched rs mem r (List.mem_filter.mp hr).1])

-- 整层只建一次键值表。combine 可以按原槽位顺序合并投影结果。
def execute {α β γ : Type} (es : List Nat) (rs : List R) (mem : Nat → Nat → α)
    (use : R → Option α → β) (combine : List (List β) → γ) : γ :=
  let buf := cache rs mem
  combine (es.map (fun e =>
    ((pack96 (bucketFor e rs)).map (fun b =>
      b.map (fun r => use r (fetch mem buf r)))).flatten))

theorem executeCorrect {α β γ : Type} (es : List Nat) (rs : List R) (mem : Nat → Nat → α)
    (use : R → Option α → β) (combine : List (List β) → γ) :
    execute es rs mem use combine =
    combine (es.map (fun e =>
      (bucketFor e rs).map (fun r => use r (some (mem r.src r.token))))) := by
  apply congrArg combine
  exact List.map_congr_left (by intro e _; exact expertCorrect e rs mem use)

-- 三个目标同时最优。ws 可随专家变化，p 为整个分发的候选远端传递列表。
theorem jointOptimal {α : Type} (rs : List R) (mem : Nat → Nat → α)
    (ws : Nat → List Nat) (p : List Key) (hp : adequate rs p)
    (grain : ∀ e, ∀ w ∈ ws e, 16 ∣ w) (cap : ∀ e, ∀ w ∈ ws e, w ≤ 96)
    (cover : ∀ e, (bucketFor e rs).length ≤ (ws e).sum) :
    (cache rs mem).length ≤ p.length ∧
    ∀ e, let blocks := pack96 (bucketFor e rs)
         blocks.length ≤ (ws e).length ∧ (widths blocks).sum ≤ (ws e).sum := by
  exact ⟨(cacheOptimal rs mem p hp).1, fun e =>
    optimal96 _ (ws e) (grain e) (cap e) (cover e)⟩

#print axioms lookupCache
#print axioms fetched
#print axioms cacheOptimal
#print axioms expertCorrect
#print axioms executeCorrect
#print axioms jointOptimal
end K31


/-! ## 8. 从抽象计划到参考内核使用的索引公式
下列命题核对分块切片、目标卡布尔条件和 16 字节载荷复制的地址覆盖。
它们没有形式化 warp 指令、编译器、跨设备内存模型或浮点函数。
-/
namespace K31
theorem tileSlice {α : Type} (xs : List α) (i : Nat) (h : i*96 < xs.length) :
    (pack96 xs)[i]? = some (((xs.drop (i*96)).take 96)) := by
  induction xs using pack96.induct generalizing i with
  | case1 xs hz => omega
  | case2 xs hn ih =>
    rw [pack96, dite_eq_right hn]
    cases i with
    | zero => simp
    | succ i =>
      rw [List.getElem?_cons_succ, ih i (by rw [List.length_drop]; omega), List.drop_drop]
      rw [show 96 + i*96 = (i+1)*96 by omega]

def stageFlag (s d : Nat) (experts : List Nat) :=
  (s != d) && experts.any (fun e => e / 112 == d)

def tokenRoutes (s t : Nat) (experts : List Nat) :=
  (experts.zipIdx).map (fun (e,j) => R.mk s t e j 0)

theorem stageExact (s t d : Nat) (experts : List Nat) :
    stageFlag s d experts = true ↔ (s,t,d) ∈ pulls (tokenRoutes s t experts) := by
  unfold stageFlag pulls requests tokenRoutes
  rw [unique_mem, List.mem_map]
  simp only [Bool.and_eq_true, bne_iff_ne, List.any_eq_true, beq_iff_eq,
    List.mem_filter, List.mem_map]
  constructor
  · rintro ⟨hs, e, he, hd⟩
    obtain ⟨j,hj,heq⟩ := List.mem_iff_getElem.mp he
    refine ⟨⟨s,t,e,j,0⟩, ⟨⟨(e,j), ?_,rfl⟩, ?_⟩, ?_⟩
    · exact List.mem_iff_getElem.mpr ⟨j, by simpa using hj, by simp [heq]⟩
    · simp [remote,hd,hs]
    · simp [key,hd]
  · rintro ⟨r,⟨⟨⟨e,j⟩,h,rfl⟩,hr⟩,hd⟩
    simp [key] at hd
    simp [remote,hd] at hr
    exact ⟨hr,e,by simpa using List.mem_map_of_mem (f:=Prod.fst) h,hd⟩

theorem stripe (p : Nat) (h : p < 231) :
    p%128 < 128 ∧ p%128 + 128*(p/128) = p ∧ 16*p+15 < 3696 ∧
    ∀ lane iter : Nat, lane < 128 → lane + 128*iter = p → lane = p%128 ∧ iter = p/128 := by
  refine ⟨by omega, by omega, by omega, ?_⟩
  intro lane iter hl he
  omega
#print axioms tileSlice
#print axioms stageExact
#print axioms stripe
end K31

open K31 in
def main : IO Unit := do
  let rs := (List.range 640).flatMap row
  let es := List.range 896
  let blocks := es.flatMap fun e => pack96 (bucketFor e rs)
  let n := ((List.range 640).map fun t => (cache (row t) Nat.add).length).sum
  IO.println s!"routes={rs.length} tiles={blocks.length} rows={(widths blocks).sum} pulls={n}"
  -- 小型确定性回归。权重和算子是占位函数，数值内核本身不在证明范围内。
  let sample := row 0 ++ row 80
  let mem := fun s t : Nat => 3*s + t + 1
  let use := fun (r : R) (v : Option Nat) => (r.slot+1) * (r.expert+1) * v.getD 0
  let out := execute es sample mem use (fun x => x.flatten.sum)
  let ref := (sample.map (fun r => use r (some (mem r.src r.token)))).sum
  unless out = ref ∧ rs.length = 10240 ∧ blocks.length = 112 ∧
      (widths blocks).sum = 10752 ∧ n = 4480 do
    throw (IO.userError "reference mismatch")
  IO.println s!"reference={ref} scheduled={out}"
