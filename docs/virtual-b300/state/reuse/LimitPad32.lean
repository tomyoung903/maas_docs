import WarmLimit
namespace SectorLife.WarmClock.Pad32
set_option maxHeartbeats 8000000
set_option maxRecDepth 8000

-- 560 rows. Each entry gives required tags and the two observation endpoints.
def group0 : Group := [⟨71844,7361,7520⟩,⟨202916,7360,7552⟩,⟨333988,7360,7553⟩,⟨399524,7391,7648⟩,⟨465060,7392,8831⟩,⟨530596,8064,9503⟩,⟨596132,8192,9952⟩,⟨661668,8672,10240⟩,⟨792740,9408,11488⟩,⟨923812,10144,11392⟩,⟨1251492,11008,11520⟩,⟨2693284,11680,12128⟩,⟨71844,7360,7552⟩,⟨71844,7360,7521⟩,⟨333988,7392,7552⟩,⟨596132,8096,9280⟩,⟨465060,7392,8672⟩,⟨465060,7391,8832⟩,⟨858276,9984,11008⟩,⟨661668,8705,9824⟩,⟨596132,8448,9888⟩,⟨1120420,10944,11681⟩,⟨858276,10049,11361⟩]
-- 832 rows. Each entry gives required tags and the two observation endpoints.
def group1 : Group := [⟨106676,8096,8224⟩,⟨237748,8096,8288⟩,⟨368820,8096,8320⟩,⟨434356,8096,8703⟩,⟨499892,8096,9888⟩,⟨565428,8160,8769⟩,⟨630964,8639,10688⟩,⟨696500,9408,10752⟩,⟨827572,10464,11584⟩,⟨958644,10912,11776⟩,⟨1286324,11552,12032⟩,⟨2728116,12160,12576⟩,⟨106676,8064,8256⟩,⟨106676,8064,8256⟩,⟨368820,8096,8255⟩,⟨630964,8704,10496⟩,⟨499892,8064,9312⟩,⟨499892,8128,9760⟩,⟨893108,10880,11904⟩,⟨696500,9727,10944⟩,⟨630964,9344,10560⟩,⟨1155252,11488,12160⟩,⟨893108,10879,11648⟩]
-- 1216 rows. Each entry gives required tags and the two observation endpoints.
def group2 : Group := [⟨155852,10080,10337⟩,⟨286924,10112,10400⟩,⟨417996,10080,10432⟩,⟨483532,10144,10432⟩,⟨549068,10112,10433⟩,⟨614604,10368,11648⟩,⟨680140,10561,12352⟩,⟨745676,10880,12385⟩,⟨876748,12032,12992⟩,⟨1007820,12832,13441⟩,⟨1335500,12640,13280⟩,⟨2777292,12736,13408⟩,⟨155852,10112,10369⟩,⟨155852,10112,10304⟩,⟨417996,10081,10464⟩,⟨680140,10560,11872⟩,⟨549068,10112,10688⟩,⟨549068,10176,10976⟩,⟨942284,12480,13184⟩,⟨745676,11328,11968⟩,⟨680140,11072,12128⟩,⟨1204428,12608,13344⟩,⟨942284,12576,13088⟩]
-- 1712 rows. Each entry gives required tags and the two observation endpoints.
def group3 : Group := [⟨219372,12576,12960⟩,⟨350444,12576,12992⟩,⟨481516,12608,12928⟩,⟨547052,12640,13120⟩,⟨612588,12640,13504⟩,⟨678124,12864,13248⟩,⟨743660,12736,14464⟩,⟨809196,13056,15168⟩,⟨940268,14400,15136⟩,⟨1071340,14464,14817⟩,⟨1399020,14432,14752⟩,⟨2840812,14752,15104⟩,⟨219372,12641,12960⟩,⟨219372,12640,13024⟩,⟨481516,12544,13120⟩,⟨743660,13024,14177⟩,⟨612588,12736,13568⟩,⟨612588,12640,13824⟩,⟨1005804,14368,14944⟩,⟨809196,13728,14592⟩,⟨743660,13120,14240⟩,⟨1267948,14336,15136⟩,⟨1005804,14400,14784⟩]
-- 2256 rows. Each entry gives required tags and the two observation endpoints.
def group4 : Group := [⟨289038,15328,15713⟩,⟨420110,15296,15680⟩,⟨551182,15648,16544⟩,⟨616718,16193,16960⟩,⟨682254,16160,16928⟩,⟨747790,16192,16865⟩,⟨813326,16288,17920⟩,⟨878862,16543,17536⟩,⟨1009934,16960,17984⟩,⟨1141006,17216,17856⟩,⟨1468686,17088,17792⟩,⟨2910478,17248,17952⟩,⟨289038,15360,15712⟩,⟨289038,15297,15745⟩,⟨551182,15520,16256⟩,⟨813326,16384,17023⟩,⟨682254,16192,17312⟩,⟨682254,16032,16768⟩,⟨1075470,17024,17856⟩,⟨878862,16832,17184⟩,⟨813326,16352,17440⟩,⟨1337614,17312,17825⟩,⟨1075470,17184,17856⟩]
-- 2688 rows. Each entry gives required tags and the two observation endpoints.
def group5 : Group := [⟨344360,19105,20160⟩,⟨475432,19232,20032⟩,⟨606504,19552,20352⟩,⟨672040,19969,21408⟩,⟨737576,20448,21888⟩,⟨803112,21248,22848⟩,⟨868648,21952,23296⟩,⟨934184,22400,24160⟩,⟨1065256,23265,24352⟩,⟨1196328,23201,24448⟩,⟨1524008,23201,24640⟩,⟨2965800,23712,25313⟩,⟨344360,19136,19776⟩,⟨344360,19201,19712⟩,⟨606504,19456,20416⟩,⟨868648,22080,23136⟩,⟨737576,20512,22048⟩,⟨737576,20480,22112⟩,⟨1130792,22944,24608⟩,⟨934184,22624,24064⟩,⟨868648,22144,23104⟩,⟨1392936,23552,24480⟩,⟨1130792,23008,24287⟩]
-- 3296 rows. Each entry gives required tags and the two observation endpoints.
def group6 : Group := [⟨422222,20800,21344⟩,⟨553294,21056,21632⟩,⟨684366,22016,23040⟩,⟨749902,22976,23776⟩,⟨815438,23200,24256⟩,⟨880974,23968,25504⟩,⟨946510,24480,25280⟩,⟨1012046,24672,25856⟩,⟨1143118,24640,25696⟩,⟨1274190,24864,25824⟩,⟨1601870,25184,25921⟩,⟨3043662,25632,26688⟩,⟨422222,20927,21376⟩,⟨422222,20928,21600⟩,⟨684366,21920,23424⟩,⟨946510,24320,25440⟩,⟨815438,23456,24224⟩,⟨815438,23392,24032⟩,⟨1208654,24864,25824⟩,⟨1012046,24512,25568⟩,⟨946510,24192,25472⟩,⟨1470798,25121,26112⟩,⟨1208654,24703,25696⟩]
-- 3888 rows. Each entry gives required tags and the two observation endpoints.
def group7 : Group := [⟨498036,24161,24736⟩,⟨629108,24448,25344⟩,⟨760180,24800,26304⟩,⟨825716,25761,26688⟩,⟨891252,26560,27232⟩,⟨956788,26879,27648⟩,⟨1022324,27232,27808⟩,⟨1087860,27201,27936⟩,⟨1218932,27328,28001⟩,⟨1350004,27168,28256⟩,⟨1677684,27424,28096⟩,⟨3119476,27648,28513⟩,⟨498036,24224,24832⟩,⟨498036,24064,24960⟩,⟨760180,25056,25728⟩,⟨1022324,27296,28032⟩,⟨891252,26368,27168⟩,⟨891252,26368,27296⟩,⟨1284468,27169,27872⟩,⟨1087860,26848,27808⟩,⟨1022324,26880,27552⟩,⟨1546612,27392,28128⟩,⟨1284468,27168,28064⟩]
-- 4320 rows. Each entry gives required tags and the two observation endpoints.
def group8 : Group := [⟨553358,26496,27615⟩,⟨684430,27712,28288⟩,⟨815502,27680,28224⟩,⟨881038,28096,28608⟩,⟨946574,28544,29313⟩,⟨1012110,28737,29504⟩,⟨1077646,29119,30272⟩,⟨1143182,29185,30080⟩,⟨1274254,29312,29825⟩,⟨1405326,29216,29856⟩,⟨1733006,29312,30272⟩,⟨3174798,29568,30432⟩,⟨553358,26688,27520⟩,⟨553358,26624,27392⟩,⟨815502,27648,28513⟩,⟨1077646,29120,29952⟩,⟨946574,28737,29248⟩,⟨946574,28447,28992⟩,⟨1339790,29120,30176⟩,⟨1143182,28705,29856⟩,⟨1077646,28704,29536⟩,⟨1601934,29536,30272⟩,⟨1339790,29120,29953⟩]
-- 5136 rows. Each entry gives required tags and the two observation endpoints.
def group9 : Group := [⟨657858,30944,32000⟩,⟨788930,32736,33600⟩,⟨920002,34432,35264⟩,⟨985538,35200,35809⟩,⟨1051074,35265,36256⟩,⟨1116610,35200,36032⟩,⟨1182146,35296,35937⟩,⟨1247682,35488,36032⟩,⟨1378754,35424,36288⟩,⟨1509826,35521,36544⟩,⟨1837506,35840,36416⟩,⟨3279298,35809,36961⟩,⟨657858,31168,32128⟩,⟨657858,31040,31936⟩,⟨920002,34304,35200⟩,⟨1182146,35232,36288⟩,⟨1051074,35073,35840⟩,⟨1051074,34976,35969⟩,⟨1444290,35487,36544⟩,⟨1247682,35201,35936⟩,⟨1182146,35136,35871⟩,⟨1706434,35936,37185⟩,⟨1444290,35296,36160⟩]
-- 5776 rows. Each entry gives required tags and the two observation endpoints.
def group10 : Group := [⟨739818,35072,35840⟩,⟨870890,36577,37249⟩,⟨1001962,37472,38080⟩,⟨1067498,37568,38496⟩,⟨1133034,37568,38400⟩,⟨1198570,37952,38624⟩,⟨1264106,38048,38848⟩,⟨1329642,37920,38624⟩,⟨1460714,38048,38912⟩,⟨1591786,38272,39072⟩,⟨1919466,38336,38817⟩,⟨3361258,38176,39232⟩,⟨739818,34752,35872⟩,⟨739818,35168,35968⟩,⟨1001962,37152,37792⟩,⟨1264106,37888,38784⟩,⟨1133034,37504,38368⟩,⟨1133034,37440,38176⟩,⟨1526250,38016,39201⟩,⟨1329642,37696,38368⟩,⟨1264106,37345,38529⟩,⟨1788394,38240,39168⟩,⟨1526250,38047,38592⟩]
-- 6048 rows. Each entry gives required tags and the two observation endpoints.
def group11 : Group := [⟨774650,36768,37408⟩,⟨905722,38209,38720⟩,⟨1036794,38657,39487⟩,⟨1102330,38656,40288⟩,⟨1167866,38881,39488⟩,⟨1233402,38880,39713⟩,⟨1298938,38912,39808⟩,⟨1364474,39007,39648⟩,⟨1495546,39200,39904⟩,⟨1626618,39200,40032⟩,⟨1954298,39457,40128⟩,⟨3396090,39457,40320⟩,⟨774650,36705,37568⟩,⟨774650,36704,37376⟩,⟨1036794,38368,39329⟩,⟨1298938,39008,39713⟩,⟨1167866,38560,39104⟩,⟨1167866,38561,39169⟩,⟨1561082,38912,39745⟩,⟨1364474,38752,39329⟩,⟨1298938,38624,39361⟩,⟨1823226,39360,40288⟩,⟨1561082,38880,39712⟩]
def samples : Panel := [group0,group1,group2,group3,group4,group5,group6,group7,group8,group9,group10,group11]
theorem finalTag : limited samples 3396090 = true := by decide +kernel

theorem witness0 : passes 530595 0 1 samples [7392,8128,10144,12641,15360,19232,20928,24224,0,0,0,0] = true := by decide +kernel
theorem region0 (c e d : Nat) (right : c ≤ 530595) :
    possible samples c e d ↔ 0*d ≤ e*1 := by
  constructor
  · intro _; omega
  · exact fun u => sufficient witness0 right (by decide) u

theorem witness1 : passes 596131 17 487 samples [8064,8160,10176,12641,15648,19232,21056,24224,26688,0,0,0] = true := by decide +kernel
theorem region1 (c e d : Nat) (left : 530596 ≤ c) (right : c ≤ 596131) :
    possible samples c e d ↔ 17*d ≤ e*487 := by
  constructor
  · intro f
    have h : (d-e)*8064 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨530596,8064,9503⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness1 right (by decide) u

theorem witness2 : passes 630963 29 499 samples [8448,8160,10368,12736,16193,19552,21056,24448,26688,0,0,0] = true := by decide +kernel
theorem region2 (c e d : Nat) (left : 596132 ≤ c) (right : c ≤ 630963) :
    possible samples c e d ↔ 29*d ≤ e*499 := by
  constructor
  · intro f
    have h : (d-e)*8448 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨596132,8448,9888⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness2 right (by decide) u

theorem witness3 : passes 661667 35 549 samples [8448,9344,10368,12736,16193,19552,21056,24448,26688,31168,0,0] = true := by decide +kernel
theorem region3 (c e d : Nat) (left : 630964 ≤ c) (right : c ≤ 661667) :
    possible samples c e d ↔ 35*d ≤ e*549 := by
  constructor
  · intro f
    have h : (d-e)*9344 ≤ (d+e)*8224 :=
      necessary (g:=group1) (slow:=⟨630964,9344,10560⟩) (fast:=⟨106676,8096,8224⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness3 right (by decide) u

theorem witness4 : passes 696499 237 3245 samples [8705,9344,11072,12864,16193,19969,22016,24448,27712,31168,0,0] = true := by decide +kernel
theorem region4 (c e d : Nat) (left : 661668 ≤ c) (right : c ≤ 696499) :
    possible samples c e d ↔ 237*d ≤ e*3245 := by
  constructor
  · intro f
    have h : (d-e)*8705 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨661668,8705,9824⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness4 right (by decide) u

theorem witness5 : passes 792739 1503 17951 samples [8705,9727,11328,13120,16193,20512,22976,25056,27712,32736,35168,36768] = true := by decide +kernel
theorem region5 (c e d : Nat) (left : 696500 ≤ c) (right : c ≤ 792739) :
    possible samples c e d ↔ 1503*d ≤ e*17951 := by
  constructor
  · intro f
    have h : (d-e)*9727 ≤ (d+e)*8224 :=
      necessary (g:=group1) (slow:=⟨696500,9727,10944⟩) (fast:=⟨106676,8096,8224⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness5 right (by decide) u

theorem witness6 : passes 827571 59 529 samples [9408,9727,11328,13728,16384,21248,23456,25761,27712,32736,35168,36768] = true := by decide +kernel
theorem region6 (c e d : Nat) (left : 792740 ≤ c) (right : c ≤ 827571) :
    possible samples c e d ↔ 59*d ≤ e*529 := by
  constructor
  · intro f
    have h : (d-e)*9408 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨792740,9408,11488⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness6 right (by decide) u

theorem witness7 : passes 858275 35 292 samples [9408,10464,11328,13728,16384,21248,23456,25761,27712,32736,35168,36768] = true := by decide +kernel
theorem region7 (c e d : Nat) (left : 827572 ≤ c) (right : c ≤ 858275) :
    possible samples c e d ↔ 35*d ≤ e*292 := by
  constructor
  · intro f
    have h : (d-e)*10464 ≤ (d+e)*8224 :=
      necessary (g:=group1) (slow:=⟨827572,10464,11584⟩) (fast:=⟨106676,8096,8224⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness7 right (by decide) u

theorem witness8 : passes 923811 2529 17569 samples [10049,10880,12032,13728,16832,22144,23968,26560,28096,34432,36577,38209] = true := by decide +kernel
theorem region8 (c e d : Nat) (left : 858276 ≤ c) (right : c ≤ 923811) :
    possible samples c e d ↔ 2529*d ≤ e*17569 := by
  constructor
  · intro f
    have h : (d-e)*10049 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨858276,10049,11361⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness8 right (by decide) u

theorem witness9 : passes 1120419 41 276 samples [10144,10912,12832,14464,17184,23265,24672,27296,29120,35265,37568,38657] = true := by decide +kernel
theorem region9 (c e d : Nat) (left : 923812 ≤ c) (right : c ≤ 1120419) :
    possible samples c e d ↔ 41*d ≤ e*276 := by
  constructor
  · intro f
    have h : (d-e)*10144 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨923812,10144,11392⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness9 right (by decide) u

theorem witness10 : passes 1251491 107 577 samples [10944,11488,12832,14464,17216,23265,24864,27328,29185,35488,37952,38881] = true := by decide +kernel
theorem region10 (c e d : Nat) (left : 1120420 ≤ c) (right : c ≤ 1251491) :
    possible samples c e d ↔ 107*d ≤ e*577 := by
  constructor
  · intro f
    have h : (d-e)*10944 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨1120420,10944,11681⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness10 right (by decide) u

theorem witness11 : passes 2693283 109 579 samples [11008,11552,12832,14464,17312,23552,25184,27424,29536,35936,38336,39457] = true := by decide +kernel
theorem region11 (c e d : Nat) (left : 1251492 ≤ c) (right : c ≤ 2693283) :
    possible samples c e d ↔ 109*d ≤ e*579 := by
  constructor
  · intro f
    have h : (d-e)*11008 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨1251492,11008,11520⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness11 right (by decide) u

theorem witness12 : passes 3396090 13 60 samples [11680,12160,12832,14752,17312,23712,25632,27648,29568,35936,38336,39457] = true := by decide +kernel
theorem region12 (c e d : Nat) (left : 2693284 ≤ c) :
    possible samples c e d ↔ 13*d ≤ e*60 := by
  constructor
  · intro f
    have h : (d-e)*11680 ≤ (d+e)*7520 :=
      necessary (g:=group0) (slow:=⟨2693284,11680,12128⟩) (fast:=⟨71844,7361,7520⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => above finalTag (sufficient witness12 (Nat.le_refl _) (by decide) u) c

def permitted (c e d : Nat) : Prop :=
  if c < 530596 then 0*d ≤ e*1 else
  if c < 596132 then 17*d ≤ e*487 else
  if c < 630964 then 29*d ≤ e*499 else
  if c < 661668 then 35*d ≤ e*549 else
  if c < 696500 then 237*d ≤ e*3245 else
  if c < 792740 then 1503*d ≤ e*17951 else
  if c < 827572 then 59*d ≤ e*529 else
  if c < 858276 then 35*d ≤ e*292 else
  if c < 923812 then 2529*d ≤ e*17569 else
  if c < 1120420 then 41*d ≤ e*276 else
  if c < 1251492 then 107*d ≤ e*577 else
  if c < 2693284 then 109*d ≤ e*579 else
  13*d ≤ e*60
theorem sharp (c e d : Nat) : possible samples c e d ↔ permitted c e d := by
  unfold permitted
  by_cases h0 : c < 530596
  · rw [ite_eq_left h0]; exact region0 c e d (by omega)
  rw [ite_eq_right h0]
  by_cases h1 : c < 596132
  · rw [ite_eq_left h1]; exact region1 c e d (by omega) (by omega)
  rw [ite_eq_right h1]
  by_cases h2 : c < 630964
  · rw [ite_eq_left h2]; exact region2 c e d (by omega) (by omega)
  rw [ite_eq_right h2]
  by_cases h3 : c < 661668
  · rw [ite_eq_left h3]; exact region3 c e d (by omega) (by omega)
  rw [ite_eq_right h3]
  by_cases h4 : c < 696500
  · rw [ite_eq_left h4]; exact region4 c e d (by omega) (by omega)
  rw [ite_eq_right h4]
  by_cases h5 : c < 792740
  · rw [ite_eq_left h5]; exact region5 c e d (by omega) (by omega)
  rw [ite_eq_right h5]
  by_cases h6 : c < 827572
  · rw [ite_eq_left h6]; exact region6 c e d (by omega) (by omega)
  rw [ite_eq_right h6]
  by_cases h7 : c < 858276
  · rw [ite_eq_left h7]; exact region7 c e d (by omega) (by omega)
  rw [ite_eq_right h7]
  by_cases h8 : c < 923812
  · rw [ite_eq_left h8]; exact region8 c e d (by omega) (by omega)
  rw [ite_eq_right h8]
  by_cases h9 : c < 1120420
  · rw [ite_eq_left h9]; exact region9 c e d (by omega) (by omega)
  rw [ite_eq_right h9]
  by_cases h10 : c < 1251492
  · rw [ite_eq_left h10]; exact region10 c e d (by omega) (by omega)
  rw [ite_eq_right h10]
  by_cases h11 : c < 2693284
  · rw [ite_eq_left h11]; exact region11 c e d (by omega) (by omega)
  rw [ite_eq_right h11]
  exact region12 c e d (by omega)
theorem atThree (c : Nat) : possible samples c 3 100 ↔ c < 530596 := by
  rw [sharp];unfold permitted
  by_cases h0 : c < 530596
  · rw [ite_eq_left h0];omega
  rw [ite_eq_right h0]
  by_cases h1 : c < 596132
  · rw [ite_eq_left h1];omega
  rw [ite_eq_right h1]
  by_cases h2 : c < 630964
  · rw [ite_eq_left h2];omega
  rw [ite_eq_right h2]
  by_cases h3 : c < 661668
  · rw [ite_eq_left h3];omega
  rw [ite_eq_right h3]
  by_cases h4 : c < 696500
  · rw [ite_eq_left h4];omega
  rw [ite_eq_right h4]
  by_cases h5 : c < 792740
  · rw [ite_eq_left h5];omega
  rw [ite_eq_right h5]
  by_cases h6 : c < 827572
  · rw [ite_eq_left h6];omega
  rw [ite_eq_right h6]
  by_cases h7 : c < 858276
  · rw [ite_eq_left h7];omega
  rw [ite_eq_right h7]
  by_cases h8 : c < 923812
  · rw [ite_eq_left h8];omega
  rw [ite_eq_right h8]
  by_cases h9 : c < 1120420
  · rw [ite_eq_left h9];omega
  rw [ite_eq_right h9]
  by_cases h10 : c < 1251492
  · rw [ite_eq_left h10];omega
  rw [ite_eq_right h10]
  by_cases h11 : c < 2693284
  · rw [ite_eq_left h11];omega
  rw [ite_eq_right h11]
  omega
theorem slots1036288 (e d : Nat) : possible samples 1036288 e d ↔ 41*d ≤ e*276 := by
  rw [sharp];rfl
theorem slots690858 (e d : Nat) : possible samples 690858 e d ↔ 237*d ≤ e*3245 := by
  rw [sharp];rfl
#print axioms sharp
#print axioms atThree
#print axioms slots1036288
end SectorLife.WarmClock.Pad32
