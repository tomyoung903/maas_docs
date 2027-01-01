import WarmLimit
namespace SectorLife.WarmClock.Range
set_option maxHeartbeats 8000000
set_option maxRecDepth 8000

-- 560 rows. Each entry gives required tags and the two observation endpoints.
def group0 : Group := [⟨71844,7393,7488⟩,⟨202916,7392,7520⟩,⟨333988,7392,7521⟩,⟨399524,7423,7616⟩,⟨465060,7424,8799⟩,⟨530596,8096,9471⟩,⟨596132,8224,9920⟩,⟨661668,8704,10208⟩,⟨792740,9440,11456⟩,⟨923812,10176,11360⟩,⟨1251492,11040,11488⟩,⟨2693284,11712,12096⟩,⟨71844,7392,7520⟩,⟨71844,7392,7489⟩,⟨333988,7424,7520⟩,⟨596132,8128,9248⟩,⟨465060,7424,8640⟩,⟨465060,7423,8800⟩,⟨858276,10016,10976⟩,⟨661668,8737,9792⟩,⟨596132,8480,9856⟩,⟨1120420,10976,11649⟩,⟨858276,10081,11329⟩]
-- 832 rows. Each entry gives required tags and the two observation endpoints.
def group1 : Group := [⟨106676,8128,8192⟩,⟨237748,8128,8256⟩,⟨368820,8128,8288⟩,⟨434356,8128,8671⟩,⟨499892,8128,9856⟩,⟨565428,8192,8737⟩,⟨630964,8671,10656⟩,⟨696500,9440,10720⟩,⟨827572,10496,11552⟩,⟨958644,10944,11744⟩,⟨1286324,11584,12000⟩,⟨2728116,12192,12544⟩,⟨106676,8096,8224⟩,⟨106676,8096,8224⟩,⟨368820,8128,8223⟩,⟨630964,8736,10464⟩,⟨499892,8096,9280⟩,⟨499892,8160,9728⟩,⟨893108,10912,11872⟩,⟨696500,9759,10912⟩,⟨630964,9376,10528⟩,⟨1155252,11520,12128⟩,⟨893108,10911,11616⟩]
-- 1216 rows. Each entry gives required tags and the two observation endpoints.
def group2 : Group := [⟨155852,10112,10305⟩,⟨286924,10144,10368⟩,⟨417996,10112,10400⟩,⟨483532,10176,10400⟩,⟨549068,10144,10401⟩,⟨614604,10400,11616⟩,⟨680140,10593,12320⟩,⟨745676,10912,12353⟩,⟨876748,12064,12960⟩,⟨1007820,12864,13409⟩,⟨1335500,12672,13248⟩,⟨2777292,12768,13376⟩,⟨155852,10144,10337⟩,⟨155852,10144,10272⟩,⟨417996,10113,10432⟩,⟨680140,10592,11840⟩,⟨549068,10144,10656⟩,⟨549068,10208,10944⟩,⟨942284,12512,13152⟩,⟨745676,11360,11936⟩,⟨680140,11104,12096⟩,⟨1204428,12640,13312⟩,⟨942284,12608,13056⟩]
-- 1712 rows. Each entry gives required tags and the two observation endpoints.
def group3 : Group := [⟨219372,12608,12928⟩,⟨350444,12608,12960⟩,⟨481516,12640,12896⟩,⟨547052,12672,13088⟩,⟨612588,12672,13472⟩,⟨678124,12896,13216⟩,⟨743660,12768,14432⟩,⟨809196,13088,15136⟩,⟨940268,14432,15104⟩,⟨1071340,14496,14785⟩,⟨1399020,14464,14720⟩,⟨2840812,14784,15072⟩,⟨219372,12673,12928⟩,⟨219372,12672,12992⟩,⟨481516,12576,13088⟩,⟨743660,13056,14145⟩,⟨612588,12768,13536⟩,⟨612588,12672,13792⟩,⟨1005804,14400,14912⟩,⟨809196,13760,14560⟩,⟨743660,13152,14208⟩,⟨1267948,14368,15104⟩,⟨1005804,14432,14752⟩]
-- 2256 rows. Each entry gives required tags and the two observation endpoints.
def group4 : Group := [⟨289038,15360,15681⟩,⟨420110,15328,15648⟩,⟨551182,15680,16512⟩,⟨616718,16225,16928⟩,⟨682254,16192,16896⟩,⟨747790,16224,16833⟩,⟨813326,16320,17888⟩,⟨878862,16575,17504⟩,⟨1009934,16992,17952⟩,⟨1141006,17248,17824⟩,⟨1468686,17120,17760⟩,⟨2910478,17280,17920⟩,⟨289038,15392,15680⟩,⟨289038,15329,15713⟩,⟨551182,15552,16224⟩,⟨813326,16416,16991⟩,⟨682254,16224,17280⟩,⟨682254,16064,16736⟩,⟨1075470,17056,17824⟩,⟨878862,16864,17152⟩,⟨813326,16384,17408⟩,⟨1337614,17344,17793⟩,⟨1075470,17216,17824⟩]
-- 2688 rows. Each entry gives required tags and the two observation endpoints.
def group5 : Group := [⟨344360,19137,20128⟩,⟨475432,19264,20000⟩,⟨606504,19584,20320⟩,⟨672040,20001,21376⟩,⟨737576,20480,21856⟩,⟨803112,21280,22816⟩,⟨868648,21984,23264⟩,⟨934184,22432,24128⟩,⟨1065256,23297,24320⟩,⟨1196328,23233,24416⟩,⟨1524008,23233,24608⟩,⟨2965800,23744,25281⟩,⟨344360,19168,19744⟩,⟨344360,19233,19680⟩,⟨606504,19488,20384⟩,⟨868648,22112,23104⟩,⟨737576,20544,22016⟩,⟨737576,20512,22080⟩,⟨1130792,22976,24576⟩,⟨934184,22656,24032⟩,⟨868648,22176,23072⟩,⟨1392936,23584,24448⟩,⟨1130792,23040,24255⟩]
-- 3296 rows. Each entry gives required tags and the two observation endpoints.
def group6 : Group := [⟨422222,20832,21312⟩,⟨553294,21088,21600⟩,⟨684366,22048,23008⟩,⟨749902,23008,23744⟩,⟨815438,23232,24224⟩,⟨880974,24000,25472⟩,⟨946510,24512,25248⟩,⟨1012046,24704,25824⟩,⟨1143118,24672,25664⟩,⟨1274190,24896,25792⟩,⟨1601870,25216,25889⟩,⟨3043662,25664,26656⟩,⟨422222,20959,21344⟩,⟨422222,20960,21568⟩,⟨684366,21952,23392⟩,⟨946510,24352,25408⟩,⟨815438,23488,24192⟩,⟨815438,23424,24000⟩,⟨1208654,24896,25792⟩,⟨1012046,24544,25536⟩,⟨946510,24224,25440⟩,⟨1470798,25153,26080⟩,⟨1208654,24735,25664⟩]
-- 3888 rows. Each entry gives required tags and the two observation endpoints.
def group7 : Group := [⟨498036,24193,24704⟩,⟨629108,24480,25312⟩,⟨760180,24832,26272⟩,⟨825716,25793,26656⟩,⟨891252,26592,27200⟩,⟨956788,26911,27616⟩,⟨1022324,27264,27776⟩,⟨1087860,27233,27904⟩,⟨1218932,27360,27969⟩,⟨1350004,27200,28224⟩,⟨1677684,27456,28064⟩,⟨3119476,27680,28481⟩,⟨498036,24256,24800⟩,⟨498036,24096,24928⟩,⟨760180,25088,25696⟩,⟨1022324,27328,28000⟩,⟨891252,26400,27136⟩,⟨891252,26400,27264⟩,⟨1284468,27201,27840⟩,⟨1087860,26880,27776⟩,⟨1022324,26912,27520⟩,⟨1546612,27424,28096⟩,⟨1284468,27200,28032⟩]
-- 4320 rows. Each entry gives required tags and the two observation endpoints.
def group8 : Group := [⟨553358,26528,27583⟩,⟨684430,27744,28256⟩,⟨815502,27712,28192⟩,⟨881038,28128,28576⟩,⟨946574,28576,29281⟩,⟨1012110,28769,29472⟩,⟨1077646,29151,30240⟩,⟨1143182,29217,30048⟩,⟨1274254,29344,29793⟩,⟨1405326,29248,29824⟩,⟨1733006,29344,30240⟩,⟨3174798,29600,30400⟩,⟨553358,26720,27488⟩,⟨553358,26656,27360⟩,⟨815502,27680,28481⟩,⟨1077646,29152,29920⟩,⟨946574,28769,29216⟩,⟨946574,28479,28960⟩,⟨1339790,29152,30144⟩,⟨1143182,28737,29824⟩,⟨1077646,28736,29504⟩,⟨1601934,29568,30240⟩,⟨1339790,29152,29921⟩]
-- 5136 rows. Each entry gives required tags and the two observation endpoints.
def group9 : Group := [⟨657858,30976,31968⟩,⟨788930,32768,33568⟩,⟨920002,34464,35232⟩,⟨985538,35232,35777⟩,⟨1051074,35297,36224⟩,⟨1116610,35232,36000⟩,⟨1182146,35328,35905⟩,⟨1247682,35520,36000⟩,⟨1378754,35456,36256⟩,⟨1509826,35553,36512⟩,⟨1837506,35872,36384⟩,⟨3279298,35841,36929⟩,⟨657858,31200,32096⟩,⟨657858,31072,31904⟩,⟨920002,34336,35168⟩,⟨1182146,35264,36256⟩,⟨1051074,35105,35808⟩,⟨1051074,35008,35937⟩,⟨1444290,35519,36512⟩,⟨1247682,35233,35904⟩,⟨1182146,35168,35839⟩,⟨1706434,35968,37153⟩,⟨1444290,35328,36128⟩]
-- 5776 rows. Each entry gives required tags and the two observation endpoints.
def group10 : Group := [⟨739818,35104,35808⟩,⟨870890,36609,37217⟩,⟨1001962,37504,38048⟩,⟨1067498,37600,38464⟩,⟨1133034,37600,38368⟩,⟨1198570,37984,38592⟩,⟨1264106,38080,38816⟩,⟨1329642,37952,38592⟩,⟨1460714,38080,38880⟩,⟨1591786,38304,39040⟩,⟨1919466,38368,38785⟩,⟨3361258,38208,39200⟩,⟨739818,34784,35840⟩,⟨739818,35200,35936⟩,⟨1001962,37184,37760⟩,⟨1264106,37920,38752⟩,⟨1133034,37536,38336⟩,⟨1133034,37472,38144⟩,⟨1526250,38048,39169⟩,⟨1329642,37728,38336⟩,⟨1264106,37377,38497⟩,⟨1788394,38272,39136⟩,⟨1526250,38079,38560⟩]
-- 6048 rows. Each entry gives required tags and the two observation endpoints.
def group11 : Group := [⟨774650,36800,37376⟩,⟨905722,38241,38688⟩,⟨1036794,38689,39455⟩,⟨1102330,38688,40256⟩,⟨1167866,38913,39456⟩,⟨1233402,38912,39681⟩,⟨1298938,38944,39776⟩,⟨1364474,39039,39616⟩,⟨1495546,39232,39872⟩,⟨1626618,39232,40000⟩,⟨1954298,39489,40096⟩,⟨3396090,39489,40288⟩,⟨774650,36737,37536⟩,⟨774650,36736,37344⟩,⟨1036794,38400,39297⟩,⟨1298938,39040,39681⟩,⟨1167866,38592,39072⟩,⟨1167866,38593,39137⟩,⟨1561082,38944,39713⟩,⟨1364474,38784,39297⟩,⟨1298938,38656,39329⟩,⟨1823226,39392,40256⟩,⟨1561082,38912,39680⟩]
def samples : Panel := [group0,group1,group2,group3,group4,group5,group6,group7,group8,group9,group10,group11]
theorem finalTag : limited samples 3396090 = true := by decide +kernel

theorem witness0 : passes 530595 0 1 samples [7424,8160,10176,12673,15392,19264,20960,24256,0,0,0,0] = true := by decide +kernel
theorem region0 (c e d : Nat) (right : c ≤ 530595) :
    possible samples c e d ↔ 0*d ≤ e*1 := by
  constructor
  · intro _; omega
  · exact fun u => sufficient witness0 right (by decide) u

theorem witness1 : passes 596131 19 487 samples [8096,8192,10208,12673,15680,19264,21088,24256,26720,0,0,0] = true := by decide +kernel
theorem region1 (c e d : Nat) (left : 530596 ≤ c) (right : c ≤ 596131) :
    possible samples c e d ↔ 19*d ≤ e*487 := by
  constructor
  · intro f
    have h : (d-e)*8096 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨530596,8096,9471⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness1 right (by decide) u

theorem witness2 : passes 630963 31 499 samples [8480,8192,10400,12768,16225,19584,21088,24480,26720,0,0,0] = true := by decide +kernel
theorem region2 (c e d : Nat) (left : 596132 ≤ c) (right : c ≤ 630963) :
    possible samples c e d ↔ 31*d ≤ e*499 := by
  constructor
  · intro f
    have h : (d-e)*8480 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨596132,8480,9856⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness2 right (by decide) u

theorem witness3 : passes 661667 37 549 samples [8480,9376,10400,12768,16225,19584,21088,24480,26720,31200,0,0] = true := by decide +kernel
theorem region3 (c e d : Nat) (left : 630964 ≤ c) (right : c ≤ 661667) :
    possible samples c e d ↔ 37*d ≤ e*549 := by
  constructor
  · intro f
    have h : (d-e)*9376 ≤ (d+e)*8192 :=
      necessary (g:=group1) (slow:=⟨630964,9376,10528⟩) (fast:=⟨106676,8128,8192⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness3 right (by decide) u

theorem witness4 : passes 696499 1249 16225 samples [8737,9376,11104,12896,16225,20001,22048,24480,27744,31200,0,0] = true := by decide +kernel
theorem region4 (c e d : Nat) (left : 661668 ≤ c) (right : c ≤ 696499) :
    possible samples c e d ↔ 1249*d ≤ e*16225 := by
  constructor
  · intro f
    have h : (d-e)*8737 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨661668,8737,9792⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness4 right (by decide) u

theorem witness5 : passes 792739 1567 17951 samples [8737,9759,11360,13152,16225,20544,23008,25088,27744,32768,35200,36800] = true := by decide +kernel
theorem region5 (c e d : Nat) (left : 696500 ≤ c) (right : c ≤ 792739) :
    possible samples c e d ↔ 1567*d ≤ e*17951 := by
  constructor
  · intro f
    have h : (d-e)*9759 ≤ (d+e)*8192 :=
      necessary (g:=group1) (slow:=⟨696500,9759,10912⟩) (fast:=⟨106676,8128,8192⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness5 right (by decide) u

theorem witness6 : passes 827571 61 529 samples [9440,9759,11360,13760,16416,21280,23488,25793,27744,32768,35200,36800] = true := by decide +kernel
theorem region6 (c e d : Nat) (left : 792740 ≤ c) (right : c ≤ 827571) :
    possible samples c e d ↔ 61*d ≤ e*529 := by
  constructor
  · intro f
    have h : (d-e)*9440 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨792740,9440,11456⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness6 right (by decide) u

theorem witness7 : passes 858275 9 73 samples [9440,10496,11360,13760,16416,21280,23488,25793,27744,32768,35200,36800] = true := by decide +kernel
theorem region7 (c e d : Nat) (left : 827572 ≤ c) (right : c ≤ 858275) :
    possible samples c e d ↔ 9*d ≤ e*73 := by
  constructor
  · intro f
    have h : (d-e)*10496 ≤ (d+e)*8192 :=
      necessary (g:=group1) (slow:=⟨827572,10496,11552⟩) (fast:=⟨106676,8128,8192⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness7 right (by decide) u

theorem witness8 : passes 923811 2593 17569 samples [10081,10912,12064,13760,16864,22176,24000,26592,28128,34464,36609,38241] = true := by decide +kernel
theorem region8 (c e d : Nat) (left : 858276 ≤ c) (right : c ≤ 923811) :
    possible samples c e d ↔ 2593*d ≤ e*17569 := by
  constructor
  · intro f
    have h : (d-e)*10081 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨858276,10081,11329⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness8 right (by decide) u

theorem witness9 : passes 1120419 7 46 samples [10176,10944,12864,14496,17216,23297,24704,27328,29152,35297,37600,38689] = true := by decide +kernel
theorem region9 (c e d : Nat) (left : 923812 ≤ c) (right : c ≤ 1120419) :
    possible samples c e d ↔ 7*d ≤ e*46 := by
  constructor
  · intro f
    have h : (d-e)*10176 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨923812,10176,11360⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness9 right (by decide) u

theorem witness10 : passes 1251491 109 577 samples [10976,11520,12864,14496,17248,23297,24896,27360,29217,35520,37984,38913] = true := by decide +kernel
theorem region10 (c e d : Nat) (left : 1120420 ≤ c) (right : c ≤ 1251491) :
    possible samples c e d ↔ 109*d ≤ e*577 := by
  constructor
  · intro f
    have h : (d-e)*10976 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨1120420,10976,11649⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness10 right (by decide) u

theorem witness11 : passes 2693283 37 193 samples [11040,11584,12864,14496,17344,23584,25216,27456,29568,35968,38368,39489] = true := by decide +kernel
theorem region11 (c e d : Nat) (left : 1251492 ≤ c) (right : c ≤ 2693283) :
    possible samples c e d ↔ 37*d ≤ e*193 := by
  constructor
  · intro f
    have h : (d-e)*11040 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨1251492,11040,11488⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => sufficient witness11 right (by decide) u

theorem witness12 : passes 3396090 11 50 samples [11712,12192,12864,14784,17344,23744,25664,27680,29600,35968,38368,39489] = true := by decide +kernel
theorem region12 (c e d : Nat) (left : 2693284 ≤ c) :
    possible samples c e d ↔ 11*d ≤ e*50 := by
  constructor
  · intro f
    have h : (d-e)*11712 ≤ (d+e)*7488 :=
      necessary (g:=group0) (slow:=⟨2693284,11712,12096⟩) (fast:=⟨71844,7393,7488⟩) f
        (by simp [samples]) (by decide +kernel) (by decide +kernel)
        (Nat.le_trans (by decide) left) (Nat.le_trans (by decide) left)
    rw [Nat.sub_mul,Nat.add_mul] at h
    omega
  · exact fun u => above finalTag (sufficient witness12 (Nat.le_refl _) (by decide) u) c

def permitted (c e d : Nat) : Prop :=
  if c < 530596 then 0*d ≤ e*1 else
  if c < 596132 then 19*d ≤ e*487 else
  if c < 630964 then 31*d ≤ e*499 else
  if c < 661668 then 37*d ≤ e*549 else
  if c < 696500 then 1249*d ≤ e*16225 else
  if c < 792740 then 1567*d ≤ e*17951 else
  if c < 827572 then 61*d ≤ e*529 else
  if c < 858276 then 9*d ≤ e*73 else
  if c < 923812 then 2593*d ≤ e*17569 else
  if c < 1120420 then 7*d ≤ e*46 else
  if c < 1251492 then 109*d ≤ e*577 else
  if c < 2693284 then 37*d ≤ e*193 else
  11*d ≤ e*50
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
theorem slots1036288 (e d : Nat) : possible samples 1036288 e d ↔ 7*d ≤ e*46 := by
  rw [sharp];rfl
theorem slots690858 (e d : Nat) : possible samples 690858 e d ↔ 1249*d ≤ e*16225 := by
  rw [sharp];rfl
#print axioms sharp
#print axioms atThree
#print axioms slots1036288
end SectorLife.WarmClock.Range
