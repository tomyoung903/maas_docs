import WarmLimit
namespace SectorLife.WarmClock.Median
set_option maxHeartbeats 8000000
set_option maxRecDepth 8000

-- 560 rows. Each entry gives required tags and the two observation endpoints.
def group0 : Group := [⟨71844,7425,7425⟩,⟨202916,7424,7424⟩,⟨333988,7456,7456⟩,⟨399524,7489,7489⟩,⟨465060,7488,7488⟩,⟨530596,8448,8448⟩,⟨596132,8448,8448⟩,⟨661668,9184,9184⟩,⟨792740,9921,9921⟩,⟨923812,10880,10880⟩,⟨1251492,11264,11264⟩,⟨2693284,11936,11936⟩,⟨71844,7456,7456⟩,⟨71844,7456,7456⟩,⟨333988,7456,7456⟩,⟨596132,8544,8544⟩,⟨465060,7489,7489⟩,⟨465060,7488,7488⟩,⟨858276,10080,10080⟩,⟨661668,9408,9408⟩,⟨596132,8800,8800⟩,⟨1120420,11328,11328⟩,⟨858276,10720,10720⟩]
-- 832 rows. Each entry gives required tags and the two observation endpoints.
def group1 : Group := [⟨106676,8160,8160⟩,⟨237748,8160,8160⟩,⟨368820,8192,8192⟩,⟨434356,8192,8192⟩,⟨499892,8224,8224⟩,⟨565428,8416,8416⟩,⟨630964,9440,9440⟩,⟨696500,9888,9888⟩,⟨827572,10720,10720⟩,⟨958644,11231,11231⟩,⟨1286324,11808,11808⟩,⟨2728116,12384,12384⟩,⟨106676,8160,8160⟩,⟨106676,8160,8160⟩,⟨368820,8191,8191⟩,⟨630964,9088,9088⟩,⟨499892,8288,8288⟩,⟨499892,8544,8544⟩,⟨893108,11136,11136⟩,⟨696500,9984,9984⟩,⟨630964,9728,9728⟩,⟨1155252,11744,11744⟩,⟨893108,11296,11296⟩]
-- 1216 rows. Each entry gives required tags and the two observation endpoints.
def group2 : Group := [⟨155852,10208,10208⟩,⟨286924,10176,10176⟩,⟨417996,10208,10208⟩,⟨483532,10272,10272⟩,⟨549068,10272,10272⟩,⟨614604,10912,10912⟩,⟨680140,11328,11328⟩,⟨745676,11329,11329⟩,⟨876748,12609,12609⟩,⟨1007820,12928,12928⟩,⟨1335500,12960,12960⟩,⟨2777292,13024,13024⟩,⟨155852,10208,10208⟩,⟨155852,10208,10208⟩,⟨417996,10240,10240⟩,⟨680140,10944,10944⟩,⟨549068,10304,10304⟩,⟨549068,10431,10431⟩,⟨942284,12896,12896⟩,⟨745676,11585,11585⟩,⟨680140,11296,11296⟩,⟨1204428,12864,12864⟩,⟨942284,12768,12768⟩]
-- 1712 rows. Each entry gives required tags and the two observation endpoints.
def group3 : Group := [⟨219372,12672,12672⟩,⟨350444,12736,12736⟩,⟨481516,12736,12736⟩,⟨547052,12832,12832⟩,⟨612588,12864,12864⟩,⟨678124,13088,13088⟩,⟨743660,13312,13312⟩,⟨809196,13824,13824⟩,⟨940268,14592,14592⟩,⟨1071340,14624,14624⟩,⟨1399020,14624,14624⟩,⟨2840812,14880,14880⟩,⟨219372,12801,12801⟩,⟨219372,12768,12768⟩,⟨481516,12704,12704⟩,⟨743660,13280,13280⟩,⟨612588,12992,12992⟩,⟨612588,13121,13121⟩,⟨1005804,14529,14529⟩,⟨809196,14016,14016⟩,⟨743660,13632,13632⟩,⟨1267948,14656,14656⟩,⟨1005804,14561,14561⟩]
-- 2256 rows. Each entry gives required tags and the two observation endpoints.
def group4 : Group := [⟨289038,15488,15488⟩,⟨420110,15488,15488⟩,⟨551182,15904,15904⟩,⟨616718,16480,16480⟩,⟨682254,16608,16608⟩,⟨747790,16512,16512⟩,⟨813326,16543,16543⟩,⟨878862,17024,17024⟩,⟨1009934,17471,17471⟩,⟨1141006,17535,17535⟩,⟨1468686,17440,17440⟩,⟨2910478,17568,17568⟩,⟨289038,15584,15584⟩,⟨289038,15488,15488⟩,⟨551182,15967,15967⟩,⟨813326,16608,16608⟩,⟨682254,16672,16672⟩,⟨682254,16544,16544⟩,⟨1075470,17408,17408⟩,⟨878862,16928,16928⟩,⟨813326,16832,16832⟩,⟨1337614,17568,17568⟩,⟨1075470,17440,17440⟩]
-- 2688 rows. Each entry gives required tags and the two observation endpoints.
def group5 : Group := [⟨344360,19392,19392⟩,⟨475432,19552,19552⟩,⟨606504,19808,19808⟩,⟨672040,20736,20736⟩,⟨737576,21056,21056⟩,⟨803112,22015,22015⟩,⟨868648,22753,22753⟩,⟨934184,23360,23360⟩,⟨1065256,23680,23680⟩,⟨1196328,23680,23680⟩,⟨1524008,23712,23712⟩,⟨2965800,24257,24257⟩,⟨344360,19360,19360⟩,⟨344360,19424,19424⟩,⟨606504,19967,19967⟩,⟨868648,22560,22560⟩,⟨737576,21120,21120⟩,⟨737576,21184,21184⟩,⟨1130792,23840,23840⟩,⟨934184,23264,23264⟩,⟨868648,22688,22688⟩,⟨1392936,23873,23873⟩,⟨1130792,23488,23488⟩]
-- 3296 rows. Each entry gives required tags and the two observation endpoints.
def group6 : Group := [⟨422222,21152,21152⟩,⟨553294,21344,21344⟩,⟨684366,22592,22592⟩,⟨749902,23265,23265⟩,⟨815438,24063,24063⟩,⟨880974,24448,24448⟩,⟨946510,24768,24768⟩,⟨1012046,25152,25152⟩,⟨1143118,25344,25344⟩,⟨1274190,25312,25312⟩,⟨1601870,25440,25440⟩,⟨3043662,26111,26111⟩,⟨422222,21152,21152⟩,⟨422222,21184,21184⟩,⟨684366,22496,22496⟩,⟨946510,24928,24928⟩,⟨815438,23712,23712⟩,⟨815438,23777,23777⟩,⟨1208654,25312,25312⟩,⟨1012046,24960,24960⟩,⟨946510,24832,24832⟩,⟨1470798,25440,25440⟩,⟨1208654,25152,25152⟩]
-- 3888 rows. Each entry gives required tags and the two observation endpoints.
def group7 : Group := [⟨498036,24320,24320⟩,⟨629108,24961,24961⟩,⟨760180,25504,25504⟩,⟨825716,26368,26368⟩,⟨891252,26848,26848⟩,⟨956788,27168,27168⟩,⟨1022324,27456,27456⟩,⟨1087860,27424,27424⟩,⟨1218932,27680,27680⟩,⟨1350004,27680,27680⟩,⟨1677684,27744,27744⟩,⟨3119476,27936,27936⟩,⟨498036,24512,24512⟩,⟨498036,24672,24672⟩,⟨760180,25312,25312⟩,⟨1022324,27521,27521⟩,⟨891252,26753,26753⟩,⟨891252,26656,26656⟩,⟨1284468,27488,27488⟩,⟨1087860,27169,27169⟩,⟨1022324,27136,27136⟩,⟨1546612,27776,27776⟩,⟨1284468,27425,27425⟩]
-- 4320 rows. Each entry gives required tags and the two observation endpoints.
def group8 : Group := [⟨553358,26912,26912⟩,⟨684430,27969,27969⟩,⟨815502,27999,27999⟩,⟨881038,28448,28448⟩,⟨946574,28864,28864⟩,⟨1012110,29120,29120⟩,⟨1077646,29440,29440⟩,⟨1143182,29536,29536⟩,⟨1274254,29472,29472⟩,⟨1405326,29408,29408⟩,⟨1733006,29632,29632⟩,⟨3174798,29761,29761⟩,⟨553358,26912,26912⟩,⟨553358,26912,26912⟩,⟨815502,27872,27872⟩,⟨1077646,29376,29376⟩,⟨946574,28864,28864⟩,⟨946574,28736,28736⟩,⟨1339790,29536,29536⟩,⟨1143182,29184,29184⟩,⟨1077646,29152,29152⟩,⟨1601934,29856,29856⟩,⟨1339790,29344,29344⟩]
-- 5136 rows. Each entry gives required tags and the two observation endpoints.
def group9 : Group := [⟨657858,31328,31328⟩,⟨788930,33056,33056⟩,⟨920002,34784,34784⟩,⟨985538,35456,35456⟩,⟨1051074,35680,35680⟩,⟨1116610,35680,35680⟩,⟨1182146,35585,35585⟩,⟨1247682,35808,35808⟩,⟨1378754,36032,36032⟩,⟨1509826,35904,35904⟩,⟨1837506,36128,36128⟩,⟨3279298,36224,36224⟩,⟨657858,31584,31584⟩,⟨657858,31488,31488⟩,⟨920002,34657,34657⟩,⟨1182146,35681,35681⟩,⟨1051074,35360,35360⟩,⟨1051074,35392,35392⟩,⟨1444290,35936,35936⟩,⟨1247682,35424,35424⟩,⟨1182146,35360,35360⟩,⟨1706434,36416,36416⟩,⟨1444290,35745,35745⟩]
-- 5776 rows. Each entry gives required tags and the two observation endpoints.
def group10 : Group := [⟨739818,35328,35328⟩,⟨870890,36864,36864⟩,⟨1001962,37600,37600⟩,⟨1067498,37856,37856⟩,⟨1133034,37889,37889⟩,⟨1198570,38432,38432⟩,⟨1264106,38272,38272⟩,⟨1329642,38240,38240⟩,⟨1460714,38368,38368⟩,⟨1591786,38496,38496⟩,⟨1919466,38560,38560⟩,⟨3361258,38849,38849⟩,⟨739818,35328,35328⟩,⟨739818,35488,35488⟩,⟨1001962,37504,37504⟩,⟨1264106,38176,38176⟩,⟨1133034,37792,37792⟩,⟨1133034,37856,37856⟩,⟨1526250,38432,38432⟩,⟨1329642,37952,37952⟩,⟨1264106,37952,37952⟩,⟨1788394,38560,38560⟩,⟨1526250,38272,38272⟩]
-- 6048 rows. Each entry gives required tags and the two observation endpoints.
def group11 : Group := [⟨774650,36961,36961⟩,⟨905722,38464,38464⟩,⟨1036794,39040,39040⟩,⟨1102330,39104,39104⟩,⟨1167866,39136,39136⟩,⟨1233402,39264,39264⟩,⟨1298938,39328,39328⟩,⟨1364474,39488,39488⟩,⟨1495546,39328,39328⟩,⟨1626618,39584,39584⟩,⟨1954298,39680,39680⟩,⟨3396090,39712,39712⟩,⟨774650,37153,37153⟩,⟨774650,36960,36960⟩,⟨1036794,38976,38976⟩,⟨1298938,39264,39264⟩,⟨1167866,38849,38849⟩,⟨1167866,38848,38848⟩,⟨1561082,39424,39424⟩,⟨1364474,38976,38976⟩,⟨1298938,38913,38913⟩,⟨1823226,39680,39680⟩,⟨1561082,39328,39328⟩]
def samples : Panel := [group0,group1,group2,group3,group4,group5,group6,group7,group8,group9,group10,group11]
theorem finalTag : limited samples 3396090 = true := by decide +kernel

theorem witness0 : passes 71843 0 1 samples [0,0,0,0,0,0,0,0,0,0,0,0] = true := by decide +kernel
theorem region0 (c e d : Nat) (right : c ≤ 71843) :
    possible samples c e d ↔ 0*d ≤ e*1 := by
  constructor
  · intro _; omega
  · exact fun u => sufficient witness0 right (by decide) u

theorem witness1 : passes 202915 31 14881 samples [7456,8160,10208,0,0,0,0,0,0,0,0,0] = true := by decide +kernel
theorem region1 (c e d : Nat) (left : 71844 ≤ c) (right : c ≤ 202915) :
    possible samples c e d ↔ 31*d ≤ e*14881 := by
  constructor
  · intro f
    have h : (d-e)*7456 ≤ (d+e)*7425 :=
      necessary (g:=group0) (slow:=⟨71844,7456,7456⟩) (fast:=⟨71844,7425,7425⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness1 right (by decide) u

theorem witness2 : passes 219371 1 465 samples [7456,8160,10208,0,0,0,0,0,0,0,0,0] = true := by decide +kernel
theorem region2 (c e d : Nat) (left : 202916 ≤ c) (right : c ≤ 219371) :
    possible samples c e d ↔ 1*d ≤ e*465 := by
  constructor
  · intro f
    have h : (d-e)*7456 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨71844,7456,7456⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness2 right (by decide) u

theorem witness3 : passes 498035 43 8491 samples [7489,8192,10272,12801,15584,19552,21184,0,0,0,0,0] = true := by decide +kernel
theorem region3 (c e d : Nat) (left : 219372 ≤ c) (right : c ≤ 498035) :
    possible samples c e d ↔ 43*d ≤ e*8491 := by
  constructor
  · intro f
    have h : (d-e)*12801 ≤ (d+e)*12672 :=
      necessary (g:=group3) (slow:=⟨219372,12801,12801⟩) (fast:=⟨219372,12672,12672⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness3 right (by decide) u

theorem witness4 : passes 499891 11 1531 samples [7489,8192,10272,12801,15584,19552,21184,24672,0,0,0,0] = true := by decide +kernel
theorem region4 (c e d : Nat) (left : 498036 ≤ c) (right : c ≤ 499891) :
    possible samples c e d ↔ 11*d ≤ e*1531 := by
  constructor
  · intro f
    have h : (d-e)*24672 ≤ (d+e)*24320 :=
      necessary (g:=group7) (slow:=⟨498036,24672,24672⟩) (fast:=⟨498036,24320,24320⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness4 right (by decide) u

theorem witness5 : passes 530595 2 87 samples [7489,8544,10272,12801,15584,19552,21184,24672,0,0,0,0] = true := by decide +kernel
theorem region5 (c e d : Nat) (left : 499892 ≤ c) (right : c ≤ 530595) :
    possible samples c e d ↔ 2*d ≤ e*87 := by
  constructor
  · intro f
    have h : (d-e)*8544 ≤ (d+e)*8160 :=
      necessary (g:=group1) (slow:=⟨499892,8544,8544⟩) (fast:=⟨106676,8160,8160⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness5 right (by decide) u

theorem witness6 : passes 596131 2 31 samples [8448,8544,10431,12832,15967,19552,21344,24672,26912,0,0,0] = true := by decide +kernel
theorem region6 (c e d : Nat) (left : 530596 ≤ c) (right : c ≤ 596131) :
    possible samples c e d ↔ 2*d ≤ e*31 := by
  constructor
  · intro f
    have h : (d-e)*8448 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨530596,8448,8448⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness6 right (by decide) u

theorem witness7 : passes 630963 43 507 samples [8800,8544,10912,13121,16480,19967,21344,24961,26912,0,0,0] = true := by decide +kernel
theorem region7 (c e d : Nat) (left : 596132 ≤ c) (right : c ≤ 630963) :
    possible samples c e d ↔ 43*d ≤ e*507 := by
  constructor
  · intro f
    have h : (d-e)*8800 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨596132,8800,8800⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness7 right (by decide) u

theorem witness8 : passes 661667 49 559 samples [8800,9728,10912,13121,16480,19967,21344,24961,26912,31584,0,0] = true := by decide +kernel
theorem region8 (c e d : Nat) (left : 630964 ≤ c) (right : c ≤ 661667) :
    possible samples c e d ↔ 49*d ≤ e*559 := by
  constructor
  · intro f
    have h : (d-e)*9728 ≤ (d+e)*8160 :=
      necessary (g:=group1) (slow:=⟨630964,9728,9728⟩) (fast:=⟨106676,8160,8160⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness8 right (by decide) u

theorem witness9 : passes 792739 31 263 samples [9408,9984,11585,13632,16672,21184,23265,25504,27969,33056,35488,37153] = true := by decide +kernel
theorem region9 (c e d : Nat) (left : 661668 ≤ c) (right : c ≤ 792739) :
    possible samples c e d ↔ 31*d ≤ e*263 := by
  constructor
  · intro f
    have h : (d-e)*9408 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨661668,9408,9408⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness9 right (by decide) u

theorem witness10 : passes 858275 2497 17345 samples [9921,10720,11585,14016,16832,22015,24063,26368,27999,33056,35488,37153] = true := by decide +kernel
theorem region10 (c e d : Nat) (left : 792740 ≤ c) (right : c ≤ 858275) :
    possible samples c e d ↔ 2497*d ≤ e*17345 := by
  constructor
  · intro f
    have h : (d-e)*9921 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨792740,9921,9921⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness10 right (by decide) u

theorem witness11 : passes 923811 103 567 samples [10720,11296,12609,14016,17024,22753,24448,26848,28448,34784,36864,38464] = true := by decide +kernel
theorem region11 (c e d : Nat) (left : 858276 ≤ c) (right : c ≤ 923811) :
    possible samples c e d ↔ 103*d ≤ e*567 := by
  constructor
  · intro f
    have h : (d-e)*10720 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨858276,10720,10720⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness11 right (by decide) u

theorem witness12 : passes 1120419 27 143 samples [10880,11296,12928,14624,17471,23680,25152,27521,29440,35680,37856,39104] = true := by decide +kernel
theorem region12 (c e d : Nat) (left : 923812 ≤ c) (right : c ≤ 1120419) :
    possible samples c e d ↔ 27*d ≤ e*143 := by
  constructor
  · intro f
    have h : (d-e)*10880 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨923812,10880,10880⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness12 right (by decide) u

theorem witness13 : passes 2693283 61 293 samples [11328,11808,12960,14656,17568,23873,25440,27776,29856,36416,38560,39680] = true := by decide +kernel
theorem region13 (c e d : Nat) (left : 1120420 ≤ c) (right : c ≤ 2693283) :
    possible samples c e d ↔ 61*d ≤ e*293 := by
  constructor
  · intro f
    have h : (d-e)*11328 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨1120420,11328,11328⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness13 right (by decide) u

theorem witness14 : passes 3396090 141 605 samples [11936,12384,13024,14880,17568,24257,26111,27936,29856,36416,38849,39712] = true := by decide +kernel
theorem region14 (c e d : Nat) (left : 2693284 ≤ c) :
    possible samples c e d ↔ 141*d ≤ e*605 := by
  constructor
  · intro f
    have h : (d-e)*11936 ≤ (d+e)*7424 :=
      necessary (g:=group0) (slow:=⟨2693284,11936,11936⟩) (fast:=⟨202916,7424,7424⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => above finalTag (sufficient witness14 (Nat.le_refl _) (by decide) u) c

def permitted (c e d : Nat) : Prop :=
  if c < 71844 then 0*d ≤ e*1 else
  if c < 202916 then 31*d ≤ e*14881 else
  if c < 219372 then 1*d ≤ e*465 else
  if c < 498036 then 43*d ≤ e*8491 else
  if c < 499892 then 11*d ≤ e*1531 else
  if c < 530596 then 2*d ≤ e*87 else
  if c < 596132 then 2*d ≤ e*31 else
  if c < 630964 then 43*d ≤ e*507 else
  if c < 661668 then 49*d ≤ e*559 else
  if c < 792740 then 31*d ≤ e*263 else
  if c < 858276 then 2497*d ≤ e*17345 else
  if c < 923812 then 103*d ≤ e*567 else
  if c < 1120420 then 27*d ≤ e*143 else
  if c < 2693284 then 61*d ≤ e*293 else
  141*d ≤ e*605
theorem sharp (c e d : Nat) : possible samples c e d ↔ permitted c e d := by
  unfold permitted
  by_cases h0 : c < 71844
  · rw [ite_eq_left h0]; exact region0 c e d (by omega)
  rw [ite_eq_right h0]
  by_cases h1 : c < 202916
  · rw [ite_eq_left h1]; exact region1 c e d (by omega) (by omega)
  rw [ite_eq_right h1]
  by_cases h2 : c < 219372
  · rw [ite_eq_left h2]; exact region2 c e d (by omega) (by omega)
  rw [ite_eq_right h2]
  by_cases h3 : c < 498036
  · rw [ite_eq_left h3]; exact region3 c e d (by omega) (by omega)
  rw [ite_eq_right h3]
  by_cases h4 : c < 499892
  · rw [ite_eq_left h4]; exact region4 c e d (by omega) (by omega)
  rw [ite_eq_right h4]
  by_cases h5 : c < 530596
  · rw [ite_eq_left h5]; exact region5 c e d (by omega) (by omega)
  rw [ite_eq_right h5]
  by_cases h6 : c < 596132
  · rw [ite_eq_left h6]; exact region6 c e d (by omega) (by omega)
  rw [ite_eq_right h6]
  by_cases h7 : c < 630964
  · rw [ite_eq_left h7]; exact region7 c e d (by omega) (by omega)
  rw [ite_eq_right h7]
  by_cases h8 : c < 661668
  · rw [ite_eq_left h8]; exact region8 c e d (by omega) (by omega)
  rw [ite_eq_right h8]
  by_cases h9 : c < 792740
  · rw [ite_eq_left h9]; exact region9 c e d (by omega) (by omega)
  rw [ite_eq_right h9]
  by_cases h10 : c < 858276
  · rw [ite_eq_left h10]; exact region10 c e d (by omega) (by omega)
  rw [ite_eq_right h10]
  by_cases h11 : c < 923812
  · rw [ite_eq_left h11]; exact region11 c e d (by omega) (by omega)
  rw [ite_eq_right h11]
  by_cases h12 : c < 1120420
  · rw [ite_eq_left h12]; exact region12 c e d (by omega) (by omega)
  rw [ite_eq_right h12]
  by_cases h13 : c < 2693284
  · rw [ite_eq_left h13]; exact region13 c e d (by omega) (by omega)
  rw [ite_eq_right h13]
  exact region14 c e d (by omega)
theorem atThree (c : Nat) : possible samples c 3 100 ↔ c < 530596 := by
  rw [sharp];unfold permitted
  by_cases h0 : c < 71844
  · rw [ite_eq_left h0];omega
  rw [ite_eq_right h0]
  by_cases h1 : c < 202916
  · rw [ite_eq_left h1];omega
  rw [ite_eq_right h1]
  by_cases h2 : c < 219372
  · rw [ite_eq_left h2];omega
  rw [ite_eq_right h2]
  by_cases h3 : c < 498036
  · rw [ite_eq_left h3];omega
  rw [ite_eq_right h3]
  by_cases h4 : c < 499892
  · rw [ite_eq_left h4];omega
  rw [ite_eq_right h4]
  by_cases h5 : c < 530596
  · rw [ite_eq_left h5];omega
  rw [ite_eq_right h5]
  by_cases h6 : c < 596132
  · rw [ite_eq_left h6];omega
  rw [ite_eq_right h6]
  by_cases h7 : c < 630964
  · rw [ite_eq_left h7];omega
  rw [ite_eq_right h7]
  by_cases h8 : c < 661668
  · rw [ite_eq_left h8];omega
  rw [ite_eq_right h8]
  by_cases h9 : c < 792740
  · rw [ite_eq_left h9];omega
  rw [ite_eq_right h9]
  by_cases h10 : c < 858276
  · rw [ite_eq_left h10];omega
  rw [ite_eq_right h10]
  by_cases h11 : c < 923812
  · rw [ite_eq_left h11];omega
  rw [ite_eq_right h11]
  by_cases h12 : c < 1120420
  · rw [ite_eq_left h12];omega
  rw [ite_eq_right h12]
  by_cases h13 : c < 2693284
  · rw [ite_eq_left h13];omega
  rw [ite_eq_right h13]
  omega
theorem slots1036288 (e d : Nat) : possible samples 1036288 e d ↔ 27*d ≤ e*143 := by
  rw [sharp];rfl
theorem slots690858 (e d : Nat) : possible samples 690858 e d ↔ 31*d ≤ e*263 := by
  rw [sharp];rfl
#print axioms sharp
#print axioms atThree
#print axioms slots1036288
end SectorLife.WarmClock.Median
