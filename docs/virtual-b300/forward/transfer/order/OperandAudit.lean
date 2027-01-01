import OrderAudit
import Producers0
import Producers1
import Producers2
import Producers3
import Producers4
import Producers5
import Producers6
import Producers7
import Producers8
import Producers9

/-! The source of each timing record is the original PIPE catalogue.
All parent links here come from the program archive. The external data
builder and a separate replay compare those encodings. -/
namespace RankStudy.Operands
open SmallGrid SmallGrid.Warp
set_option maxHeartbeats 86000000
set_option maxRecDepth 74000

structure Checked where
  index : Nat
  src : Record
  fn : Curve
  deps : List Link
  lookup : compiled index = some src
  clock : Duration src fn
  parents : deps.all (safe src.q) = true

def entries : List Checked := [
  ⟨0,src0,fn0,links0,rfl,clock0,checked0⟩,
  ⟨1,src1,fn1,links1,rfl,clock1,checked1⟩,
  ⟨2,src2,fn2,links2,rfl,clock2,checked2⟩,
  ⟨3,src3,fn3,links3,rfl,clock3,checked3⟩,
  ⟨4,src4,fn4,links4,rfl,clock4,checked4⟩,
  ⟨5,src5,fn5,links5,rfl,clock5,checked5⟩,
  ⟨8,src8,fn8,links8,rfl,clock8,checked8⟩,
  ⟨9,src9,fn9,links9,rfl,clock9,checked9⟩,
  ⟨10,src10,fn10,links10,rfl,clock10,checked10⟩,
  ⟨11,src11,fn11,links11,rfl,clock11,checked11⟩,
  ⟨12,src12,fn12,links12,rfl,clock12,checked12⟩,
  ⟨13,src13,fn13,links13,rfl,clock13,checked13⟩,
  ⟨14,src14,fn14,links14,rfl,clock14,checked14⟩,
  ⟨15,src15,fn15,links15,rfl,clock15,checked15⟩,
  ⟨16,src16,fn16,links16,rfl,clock16,checked16⟩,
  ⟨17,src17,fn17,links17,rfl,clock17,checked17⟩,
  ⟨18,src18,fn18,links18,rfl,clock18,checked18⟩,
  ⟨19,src19,fn19,links19,rfl,clock19,checked19⟩,
  ⟨20,src20,fn20,links20,rfl,clock20,checked20⟩,
  ⟨21,src21,fn21,links21,rfl,clock21,checked21⟩,
  ⟨22,src22,fn22,links22,rfl,clock22,checked22⟩,
  ⟨23,src23,fn23,links23,rfl,clock23,checked23⟩,
  ⟨24,src24,fn24,links24,rfl,clock24,checked24⟩,
  ⟨25,src25,fn25,links25,rfl,clock25,checked25⟩,
  ⟨26,src26,fn26,links26,rfl,clock26,checked26⟩,
  ⟨27,src27,fn27,links27,rfl,clock27,checked27⟩,
  ⟨28,src28,fn28,links28,rfl,clock28,checked28⟩,
  ⟨29,src29,fn29,links29,rfl,clock29,checked29⟩,
  ⟨30,src30,fn30,links30,rfl,clock30,checked30⟩,
  ⟨31,src31,fn31,links31,rfl,clock31,checked31⟩,
  ⟨32,src32,fn32,links32,rfl,clock32,checked32⟩,
  ⟨33,src33,fn33,links33,rfl,clock33,checked33⟩,
  ⟨34,src34,fn34,links34,rfl,clock34,checked34⟩,
  ⟨35,src35,fn35,links35,rfl,clock35,checked35⟩,
  ⟨36,src36,fn36,links36,rfl,clock36,checked36⟩,
  ⟨37,src37,fn37,links37,rfl,clock37,checked37⟩,
  ⟨38,src38,fn38,links38,rfl,clock38,checked38⟩,
  ⟨39,src39,fn39,links39,rfl,clock39,checked39⟩,
  ⟨40,src40,fn40,links40,rfl,clock40,checked40⟩,
  ⟨42,src42,fn42,links42,rfl,clock42,checked42⟩,
  ⟨44,src44,fn44,links44,rfl,clock44,checked44⟩,
  ⟨45,src45,fn45,links45,rfl,clock45,checked45⟩,
  ⟨46,src46,fn46,links46,rfl,clock46,checked46⟩,
  ⟨47,src47,fn47,links47,rfl,clock47,checked47⟩,
  ⟨48,src48,fn48,links48,rfl,clock48,checked48⟩,
  ⟨49,src49,fn49,links49,rfl,clock49,checked49⟩,
  ⟨50,src50,fn50,links50,rfl,clock50,checked50⟩,
  ⟨51,src51,fn51,links51,rfl,clock51,checked51⟩,
  ⟨52,src52,fn52,links52,rfl,clock52,checked52⟩,
  ⟨53,src53,fn53,links53,rfl,clock53,checked53⟩,
  ⟨54,src54,fn54,links54,rfl,clock54,checked54⟩,
  ⟨55,src55,fn55,links55,rfl,clock55,checked55⟩,
  ⟨56,src56,fn56,links56,rfl,clock56,checked56⟩,
  ⟨57,src57,fn57,links57,rfl,clock57,checked57⟩,
  ⟨58,src58,fn58,links58,rfl,clock58,checked58⟩,
  ⟨59,src59,fn59,links59,rfl,clock59,checked59⟩,
  ⟨60,src60,fn60,links60,rfl,clock60,checked60⟩,
  ⟨61,src61,fn61,links61,rfl,clock61,checked61⟩,
  ⟨62,src62,fn62,links62,rfl,clock62,checked62⟩,
  ⟨63,src63,fn63,links63,rfl,clock63,checked63⟩,
  ⟨64,src64,fn64,links64,rfl,clock64,checked64⟩,
  ⟨65,src65,fn65,links65,rfl,clock65,checked65⟩,
  ⟨66,src66,fn66,links66,rfl,clock66,checked66⟩,
  ⟨67,src67,fn67,links67,rfl,clock67,checked67⟩,
  ⟨68,src68,fn68,links68,rfl,clock68,checked68⟩,
  ⟨69,src69,fn69,links69,rfl,clock69,checked69⟩,
  ⟨70,src70,fn70,links70,rfl,clock70,checked70⟩,
  ⟨71,src71,fn71,links71,rfl,clock71,checked71⟩,
  ⟨72,src72,fn72,links72,rfl,clock72,checked72⟩,
  ⟨73,src73,fn73,links73,rfl,clock73,checked73⟩,
  ⟨74,src74,fn74,links74,rfl,clock74,checked74⟩,
  ⟨75,src75,fn75,links75,rfl,clock75,checked75⟩,
  ⟨76,src76,fn76,links76,rfl,clock76,checked76⟩,
  ⟨77,src77,fn77,links77,rfl,clock77,checked77⟩,
  ⟨78,src78,fn78,links78,rfl,clock78,checked78⟩,
  ⟨79,src79,fn79,links79,rfl,clock79,checked79⟩,
  ⟨80,src80,fn80,links80,rfl,clock80,checked80⟩,
  ⟨81,src81,fn81,links81,rfl,clock81,checked81⟩,
  ⟨82,src82,fn82,links82,rfl,clock82,checked82⟩,
  ⟨83,src83,fn83,links83,rfl,clock83,checked83⟩,
  ⟨84,src84,fn84,links84,rfl,clock84,checked84⟩,
  ⟨85,src85,fn85,links85,rfl,clock85,checked85⟩,
  ⟨86,src86,fn86,links86,rfl,clock86,checked86⟩,
  ⟨87,src87,fn87,links87,rfl,clock87,checked87⟩,
  ⟨88,src88,fn88,links88,rfl,clock88,checked88⟩,
  ⟨89,src89,fn89,links89,rfl,clock89,checked89⟩,
  ⟨90,src90,fn90,links90,rfl,clock90,checked90⟩,
  ⟨91,src91,fn91,links91,rfl,clock91,checked91⟩,
  ⟨92,src92,fn92,links92,rfl,clock92,checked92⟩,
  ⟨93,src93,fn93,links93,rfl,clock93,checked93⟩,
  ⟨94,src94,fn94,links94,rfl,clock94,checked94⟩,
  ⟨95,src95,fn95,links95,rfl,clock95,checked95⟩,
  ⟨96,src96,fn96,links96,rfl,clock96,checked96⟩,
  ⟨97,src97,fn97,links97,rfl,clock97,checked97⟩,
  ⟨98,src98,fn98,links98,rfl,clock98,checked98⟩,
  ⟨99,src99,fn99,links99,rfl,clock99,checked99⟩,
  ⟨100,src100,fn100,links100,rfl,clock100,checked100⟩,
  ⟨101,src101,fn101,links101,rfl,clock101,checked101⟩,
  ⟨102,src102,fn102,links102,rfl,clock102,checked102⟩,
  ⟨103,src103,fn103,links103,rfl,clock103,checked103⟩]

def constraints := entries.flatMap Checked.deps

theorem casesCovered :
    entries.map Checked.index = (List.range 104).filter
      (fun j => decide (j ≠ 6 ∧ j ≠ 7 ∧ j ≠ 41 ∧ j ≠ 43)) ∧
    entries.length = 100 := by decide +kernel

theorem linkCounts : constraints.length = 5181 ∧
    constraints.countP (fun x => x.reader == 0) = 4751 ∧
    constraints.countP (fun x => x.reader != 0 && x.writer == x.producer) = 424 ∧
    constraints.countP (fun x => x.reader != 0 && x.writer != x.producer) = 6 := by
  decide +kernel

theorem certifiedClock (c : Checked) {n p : Nat} (d : Delays) (sz : ticksOK n) (hp : p ≤ 140) :
    compiled c.index = some c.src ∧
    ∃ r, Runs c.src d n p r ∧
      (∀ route, ∃ w : Invocation r n, (∀ k, k<n → w.block k = warps c.src d p) ∧
        w.reads = placed (scheduleA c.src n) route) ∧
      (∀ w : Invocation r n, (∀ k, k<n → w.block k = warps c.src d p) →
        w.clock = time d c.fn + p + shortClock c.src.shape n) ∧
      (∀ a ∈ r.rows.items, ∀ z ∈ c.deps, ∀ u, valid u →
        done r.q (stream a u) z.producer ≤ opens r.q (stream a u) z.consumer) := by
  obtain ⟨r,h,i,j⟩ := c.clock d n p sz hp
  exact ⟨c.lookup,r,h,i,j,fun _ ha _ hz _ v =>
    dependency h ha v (List.all_eq_true.mp c.parents _ hz)⟩

#print axioms certifiedClock
#print axioms casesCovered
#print axioms linkCounts
end RankStudy.Operands
