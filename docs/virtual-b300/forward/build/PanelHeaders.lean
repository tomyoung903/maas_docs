import VectorHeader
namespace VectorHeader.Panel
set_option maxHeartbeats 3000000
-- Header-set commitment 3d666c1a32414b260dd3f44e122ffb8889b74f500657a7949476399c191b2ee5
def h0 : Header := ⟨[.clobber 1, .block 2, .count 260, .mul 2 2, .diff 4 260 2, .clobber 260, .clobber 261], 4⟩
def h1 : Header := ⟨[.clobber 1, .block 0, .count 260, .mul 0 0, .diff 2 260 0, .clobber 260, .clobber 261], 2⟩
def h2 : Header := ⟨[.clobber 1, .block 2, .count 260, .mul 2 2, .diff 0 260 2, .clobber 260, .clobber 261], 0⟩
def h3 : Header := ⟨[.clobber 1, .block 2, .count 260, .clobber 262, .clobber 263, .mul 2 2, .diff 3 260 2, .clobber 260], 3⟩
def h4 : Header := ⟨[.clobber 1, .block 0, .count 260, .mul 0 0, .diff 16 260 0, .clobber 260, .clobber 261], 16⟩
def h5 : Header := ⟨[.clobber 1, .block 3, .count 260, .clobber 7, .mul 3 3, .diff 5 260 3, .clobber 260, .clobber 261], 5⟩
def h6 : Header := ⟨[.clobber 1, .block 0, .count 260, .mul 0 0, .diff 8 260 0, .clobber 260, .clobber 261], 8⟩
def h7 : Header := ⟨[.clobber 1, .block 0, .count 260, .mul 0 0, .diff 6 260 0, .clobber 260, .clobber 261], 6⟩
def h8 : Header := ⟨[.clobber 1, .block 2, .count 3, .clobber 260, .clobber 261, .fused 3 3 2], 3⟩
def h9 : Header := ⟨[.clobber 1, .block 2, .count 260, .mul 2 2, .diff 3 260 2, .clobber 260, .clobber 261], 3⟩
def h10 : Header := ⟨[.clobber 1, .block 7, .count 260, .mul 7 7, .diff 5 260 7, .clobber 260, .clobber 261], 5⟩
def h11 : Header := ⟨[.clobber 1, .block 5, .count 260, .mul 5 5, .diff 3 260 5, .clobber 260, .clobber 261], 3⟩
def h12 : Header := ⟨[.clobber 1, .block 0, .count 260, .clobber 17, .mul 0 0, .diff 16 260 0, .clobber 260, .clobber 261], 16⟩
def h13 : Header := ⟨[.clobber 1, .block 9, .count 260, .mul 9 9, .diff 7 260 9, .clobber 260, .clobber 261], 7⟩
def h14 : Header := ⟨[.clobber 1, .block 0, .count 260, .clobber 19, .mul 0 0, .diff 16 260 0, .clobber 260, .clobber 261], 16⟩
def h15 : Header := ⟨[.clobber 1, .block 9, .count 260, .mul 9 9, .diff 3 260 9, .clobber 260, .clobber 261], 3⟩
def h16 : Header := ⟨[.clobber 1, .block 7, .count 260, .mul 7 7, .diff 3 260 7, .clobber 260, .clobber 261], 3⟩
def h17 : Header := ⟨[.clobber 1, .block 3, .count 260, .mul 3 3, .diff 4 260 3, .clobber 260, .clobber 261], 4⟩
def h18 : Header := ⟨[.clobber 1, .block 3, .count 260, .mul 3 3, .diff 5 260 3, .clobber 260, .clobber 261], 5⟩
def h19 : Header := ⟨[.clobber 1, .block 0, .count 260, .clobber 262, .clobber 263, .mul 0 0, .diff 16 260 0, .clobber 260], 16⟩
def h20 : Header := ⟨[.clobber 1, .block 2, .count 3, .clobber 260, .clobber 261, .mul 26 2, .diff 0 3 26], 0⟩
def h21 : Header := ⟨[.clobber 1, .block 2, .count 260, .clobber 25, .clobber 262, .clobber 263, .clobber 8, .mul 2 2, .diff 0 260 2, .clobber 260], 0⟩
def h22 : Header := ⟨[.clobber 1, .block 20, .count 260, .mul 20 20, .diff 9 260 20, .clobber 260, .clobber 261], 9⟩
def h23 : Header := ⟨[.clobber 1, .block 0, .count 260, .clobber 262, .clobber 11, .mul 0 0, .diff 10 260 0, .clobber 260, .clobber 261], 10⟩
def h24 : Header := ⟨[.clobber 1, .block 0, .count 260, .mul 0 0, .diff 10 260 0, .clobber 260, .clobber 261], 10⟩
def h25 : Header := ⟨[.clobber 1, .block 2, .count 260, .clobber 29, .clobber 262, .clobber 263, .mul 2 2, .diff 0 260 2, .clobber 260], 0⟩
def h26 : Header := ⟨[.clobber 1, .block 5, .count 260, .clobber 9, .clobber 8, .mul 5 5, .diff 7 260 5, .clobber 260, .clobber 261], 7⟩
def h27 : Header := ⟨[.clobber 1, .block 2, .count 260, .clobber 8, .clobber 262, .clobber 263, .mul 2 2, .diff 3 260 2, .clobber 260], 3⟩
def h28 : Header := ⟨[.clobber 1, .block 15, .count 260, .clobber 17, .clobber 18, .mul 15 15, .diff 16 260 15, .clobber 260, .clobber 261], 16⟩
def h29 : Header := ⟨[.clobber 1, .block 20, .count 260, .clobber 262, .clobber 263, .mul 20 20, .diff 9 260 20, .clobber 260], 9⟩
def h30 : Header := ⟨[.clobber 1, .block 0, .count 260, .clobber 3, .mul 0 0, .diff 2 260 0, .clobber 260, .clobber 261], 2⟩
def h31 : Header := ⟨[.clobber 1, .block 2, .count 3, .clobber 264, .clobber 265, .clobber 260, .clobber 261, .fused 3 3 2], 3⟩
def h32 : Header := ⟨[.clobber 1, .block 8, .count 260, .mul 8 8, .diff 2 260 8, .clobber 260, .clobber 261], 2⟩
def screened : List Header := [h0, h1, h2, h1, h3, h4, h1, h4, h2, h1, h5, h6, h2, h1, h7, h1, h1, h4, h1, h8, h4, h9, h1, h7, h1, h1, h8, h10, h5, h1, h1, h1, h1, h11, h12, h1, h4, h13, h14, h1, h15, h1, h16, h1, h1, h1, h3, h1, h14, h2, h17, h12, h1, h10, h1, h7, h1, h18, h1, h1, h10, h1, h1, h17, h19, h1, h6, h1, h1, h1, h1, h6, h15, h20, h1, h1, h15, h18, h21, h1, h10, h22, h1, h1, h23, h1, h19, h13, h22, h1, h4, h1, h1, h1, h1, h1, h1, h1, h18, h14, h1, h24, h4, h1, h1, h1, h1, h7, h25, h13, h1, h1, h23, h1, h26, h27, h1, h20, h7, h8, h18, h1, h1, h18, h10, h1, h1, h1, h28, h4, h1, h1, h1, h29, h30, h1, h1, h6, h1, h6, h31, h1, h6, h18, h1, h1, h32, h9, h15, h1, h14, h1, h22, h9, h18, h6]
theorem screenedCount : screened.length = 156 := by decide +kernel
theorem screenedCorrect : ∀ h ∈ screened, full h := batch (by decide +kernel)
#print axioms screenedCorrect
def unseen : List Header := [h2, h3, h4, h1, h2, h6, h7, h1, h1, h8, h4, h1, h7, h1, h1, h8, h1, h1, h1, h12, h1, h15, h1, h3, h1, h2, h17, h12, h10, h1, h1, h10, h1, h17, h6, h1, h1, h6, h15, h20, h1, h18, h22, h1, h1, h19, h13, h22, h4, h1, h1, h1, h1, h1, h24, h4, h1, h1, h7, h1, h1, h27, h1, h20, h18, h1, h1, h28, h4, h1, h29, h30, h1, h1, h1, h18, h32, h9, h22, h9, h6]
theorem unseenCount : unseen.length = 81 := by decide +kernel
theorem unseenCorrect : ∀ h ∈ unseen, full h := batch (by decide +kernel)
#print axioms unseenCorrect
end VectorHeader.Panel
