import Panel
open Panel
namespace TableStreamNs
set_option maxRecDepth 20000
set_option maxHeartbeats 100000000
set_option linter.unusedVariables false
def both (f : Bool → Bool) := f true && f false
theorem every {f : Bool → Bool} (e : both f = true) (b : Bool) : f b = true := by
  cases b
  · exact (Bool.and_eq_true_iff.mp e).2
  · exact (Bool.and_eq_true_iff.mp e).1
def f0 : Value := 0#6
def c0 (x : Chip) : Value := f0
def f1 (b6 : Bool) : Value := (if b6 then 1#6 else 0#6)
def c1 (x : Chip) : Value := f1 (x.getLsbD 6)
def f2 (b4 b6 : Bool) : Value := (if b6 then (if b4 then 2#6 else 1#6) else 0#6)
def c2 (x : Chip) : Value := f2 (x.getLsbD 4) (x.getLsbD 6)
def f3 (b4 b6 : Bool) : Value := (if b6 then (if b4 then 2#6 else 1#6) else (if b4 then 1#6 else 0#6))
def c3 (x : Chip) : Value := f3 (x.getLsbD 4) (x.getLsbD 6)
def f4 (b4 b6 : Bool) : Value := (if b6 then (if b4 then 3#6 else 2#6) else (if b4 then 1#6 else 0#6))
def c4 (x : Chip) : Value := f4 (x.getLsbD 4) (x.getLsbD 6)
def f5 (b5 b6 : Bool) : Value := (if b6 then (if b5 then 2#6 else 1#6) else 0#6)
def c5 (x : Chip) : Value := f5 (x.getLsbD 5) (x.getLsbD 6)
def f6 (b5 b6 b7 b9 : Bool) : Value := (if b9 then (if b7 then (if b6 then (if b5 then 7#6 else 6#6) else (if b5 then 1#6 else 0#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 1#6 else 0#6))) else (if b6 then (if b5 then 3#6 else 2#6) else (if b5 then 1#6 else 0#6)))
def c6 (x : Chip) : Value := f6 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 7) (x.getLsbD 9)
def f7 (b0 b5 b6 b9 b10 : Bool) : Value := (if b10 then (if b9 then (if b6 then (if b5 then (if b0 then 10#6 else 6#6) else 5#6) else (if b5 then (if b0 then 8#6 else 1#6) else 0#6)) else (if b6 then (if b5 then (if b0 then 9#6 else 3#6) else 2#6) else (if b5 then (if b0 then 8#6 else 1#6) else 0#6))) else (if b9 then (if b6 then (if b5 then (if b0 then 7#6 else 6#6) else 5#6) else (if b5 then 1#6 else 0#6)) else (if b6 then (if b5 then (if b0 then 4#6 else 3#6) else 2#6) else (if b5 then 1#6 else 0#6))))
def c7 (x : Chip) : Value := f7 (x.getLsbD 0) (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 9) (x.getLsbD 10)
def f8 (b0 b5 b6 b7 b9 b10 : Bool) : Value := (if b10 then (if b9 then (if b7 then (if b6 then (if b5 then (if b0 then 0#6 else 14#6) else (if b0 then 9#6 else 14#6)) else (if b5 then (if b0 then 9#6 else 8#6) else (if b0 then 7#6 else 6#6))) else (if b6 then (if b5 then (if b0 then 13#6 else 12#6) else (if b0 then 6#6 else 3#6)) else (if b5 then (if b0 then 9#6 else 8#6) else (if b0 then 7#6 else 6#6)))) else (if b6 then (if b5 then (if b0 then 5#6 else 11#6) else (if b0 then 5#6 else 10#6)) else (if b5 then (if b0 then 9#6 else 8#6) else (if b0 then 7#6 else 6#6)))) else (if b9 then (if b7 then (if b6 then 0#6 else (if b5 then 1#6 else 0#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 1#6 else 0#6))) else (if b6 then (if b5 then 3#6 else 2#6) else (if b5 then 1#6 else 0#6))))
def c8 (x : Chip) : Value := f8 (x.getLsbD 0) (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 7) (x.getLsbD 9) (x.getLsbD 10)
def f9 (b6 b11 : Bool) : Value := (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6))
def c9 (x : Chip) : Value := f9 (x.getLsbD 6) (x.getLsbD 11)
def f10 (b6 b11 b12 : Bool) : Value := (if b12 then 0#6 else (if b11 then (if b6 then 1#6 else 0#6) else 0#6))
def c10 (x : Chip) : Value := f10 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f11 (b6 b11 b12 : Bool) : Value := (if b12 then (if b11 then (if b6 then 2#6 else 0#6) else 0#6) else (if b11 then (if b6 then 1#6 else 0#6) else 0#6))
def c11 (x : Chip) : Value := f11 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f12 (b6 b11 b12 : Bool) : Value := (if b12 then (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6)) else (if b11 then 0#6 else (if b6 then 1#6 else 0#6)))
def c12 (x : Chip) : Value := f12 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f13 (b6 b11 b12 : Bool) : Value := (if b12 then (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6)) else (if b6 then 1#6 else 0#6))
def c13 (x : Chip) : Value := f13 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f14 (b6 b11 b12 : Bool) : Value := (if b12 then (if b11 then 0#6 else (if b6 then 1#6 else 0#6)) else (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6)))
def c14 (x : Chip) : Value := f14 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f15 (b6 b11 b12 : Bool) : Value := (if b12 then (if b6 then 1#6 else 0#6) else (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6)))
def c15 (x : Chip) : Value := f15 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f16 (b6 b11 b12 : Bool) : Value := (if b12 then (if b11 then (if b6 then 3#6 else 0#6) else (if b6 then 1#6 else 0#6)) else (if b11 then (if b6 then 2#6 else 0#6) else (if b6 then 1#6 else 0#6)))
def c16 (x : Chip) : Value := f16 (x.getLsbD 6) (x.getLsbD 11) (x.getLsbD 12)
def f17 (b6 b13 : Bool) : Value := (if b13 then 1#6 else (if b6 then 1#6 else 0#6))
def c17 (x : Chip) : Value := f17 (x.getLsbD 6) (x.getLsbD 13)
def f18 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 2#6 else 0#6) else 0#6) else (if b6 then (if b5 then 1#6 else 0#6) else 0#6))
def c18 (x : Chip) : Value := f18 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f19 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 2#6 else 1#6) else 0#6) else (if b6 then (if b5 then 0#6 else 1#6) else 0#6))
def c19 (x : Chip) : Value := f19 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f20 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 2#6 else 1#6) else 0#6) else (if b6 then 1#6 else 0#6))
def c20 (x : Chip) : Value := f20 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f21 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 1#6 else 2#6) else 0#6) else (if b6 then 1#6 else 0#6))
def c21 (x : Chip) : Value := f21 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f22 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 1#6)) else (if b6 then 1#6 else 0#6))
def c22 (x : Chip) : Value := f22 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f23 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then 0#6 else (if b5 then 0#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c23 (x : Chip) : Value := f23 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f24 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 0#6 else 1#6) else 0#6) else (if b6 then (if b5 then 2#6 else 1#6) else 0#6))
def c24 (x : Chip) : Value := f24 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f25 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then 1#6 else 0#6) else (if b6 then (if b5 then 2#6 else 1#6) else 0#6))
def c25 (x : Chip) : Value := f25 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f26 (b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then 3#6 else 1#6) else 0#6) else (if b6 then (if b5 then 2#6 else 1#6) else 0#6))
def c26 (x : Chip) : Value := f26 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f27 (b1 b2 b3 b4 b5 b6 b13 : Bool) : Value := (if b13 then (if b6 then (if b5 then (if b4 then (if b3 then (if b2 then (if b1 then 20#6 else 19#6) else 17#6) else (if b2 then (if b1 then 16#6 else 18#6) else 8#6)) else (if b2 then (if b1 then 14#6 else 13#6) else 12#6)) else (if b2 then (if b1 then 11#6 else 10#6) else 9#6)) else (if b5 then (if b4 then (if b2 then (if b1 then 16#6 else 18#6) else 8#6) else (if b2 then (if b1 then 5#6 else 4#6) else 3#6)) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6))) else (if b6 then (if b5 then (if b4 then (if b3 then (if b2 then (if b1 then 17#6 else 16#6) else 15#6) else (if b2 then (if b1 then 8#6 else 7#6) else 6#6)) else (if b2 then (if b1 then 14#6 else 13#6) else 12#6)) else (if b2 then (if b1 then 11#6 else 10#6) else 9#6)) else (if b5 then (if b4 then (if b2 then (if b1 then 8#6 else 7#6) else 6#6) else (if b2 then (if b1 then 5#6 else 4#6) else 3#6)) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6))))
def c27 (x : Chip) : Value := f27 (x.getLsbD 1) (x.getLsbD 2) (x.getLsbD 3) (x.getLsbD 4) (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 13)
def f28 (b1 b2 b3 b6 b8 b13 : Bool) : Value := (if b13 then (if b8 then (if b6 then (if b3 then (if b2 then (if b1 then 24#6 else 23#6) else 22#6) else (if b2 then (if b1 then 13#6 else 12#6) else 11#6)) else (if b3 then (if b2 then (if b1 then 18#6 else 17#6) else 4#6) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6))) else (if b6 then (if b3 then (if b2 then (if b1 then 21#6 else 20#6) else 19#6) else (if b2 then (if b1 then 7#6 else 6#6) else 5#6)) else (if b3 then (if b2 then (if b1 then 18#6 else 17#6) else 4#6) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6)))) else (if b8 then (if b6 then (if b3 then (if b2 then (if b1 then 16#6 else 15#6) else 14#6) else (if b2 then (if b1 then 13#6 else 12#6) else 11#6)) else (if b3 then (if b2 then (if b1 then 4#6 else 3#6) else 2#6) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6))) else (if b6 then (if b3 then (if b2 then (if b1 then 10#6 else 9#6) else 8#6) else (if b2 then (if b1 then 7#6 else 6#6) else 5#6)) else (if b3 then (if b2 then (if b1 then 4#6 else 3#6) else 2#6) else (if b2 then (if b1 then 2#6 else 1#6) else 0#6)))))
def c28 (x : Chip) : Value := f28 (x.getLsbD 1) (x.getLsbD 2) (x.getLsbD 3) (x.getLsbD 6) (x.getLsbD 8) (x.getLsbD 13)
def f29 (b0 b3 b5 b6 b9 b10 b13 : Bool) : Value := (if b13 then (if b10 then (if b9 then (if b6 then (if b5 then (if b3 then (if b0 then 19#6 else 18#6) else (if b0 then 9#6 else 8#6)) else (if b3 then 15#6 else 2#6)) else (if b3 then 13#6 else 0#6)) else (if b6 then (if b5 then (if b3 then (if b0 then 16#6 else 17#6) else (if b0 then 9#6 else 8#6)) else (if b3 then 12#6 else 2#6)) else (if b3 then 13#6 else 0#6))) else (if b9 then (if b6 then (if b5 then (if b3 then 16#6 else 4#6) else (if b3 then 15#6 else 2#6)) else (if b3 then 13#6 else 0#6)) else (if b6 then (if b5 then (if b3 then 14#6 else 4#6) else (if b3 then 12#6 else 2#6)) else (if b3 then 13#6 else 0#6)))) else (if b10 then (if b9 then (if b6 then (if b5 then (if b3 then (if b0 then 12#6 else 11#6) else (if b0 then 9#6 else 8#6)) else (if b3 then 6#6 else 2#6)) else (if b3 then 1#6 else 0#6)) else (if b6 then (if b5 then (if b3 then (if b0 then 7#6 else 10#6) else (if b0 then 9#6 else 8#6)) else (if b3 then 3#6 else 2#6)) else (if b3 then 1#6 else 0#6))) else (if b9 then (if b6 then (if b5 then (if b3 then 7#6 else 4#6) else (if b3 then 6#6 else 2#6)) else (if b3 then 1#6 else 0#6)) else (if b6 then (if b5 then (if b3 then 5#6 else 4#6) else (if b3 then 3#6 else 2#6)) else (if b3 then 1#6 else 0#6)))))
def c29 (x : Chip) : Value := f29 (x.getLsbD 0) (x.getLsbD 3) (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 9) (x.getLsbD 10) (x.getLsbD 13)
def f30 (b12 b13 : Bool) : Value := (if b13 then (if b12 then 2#6 else 1#6) else 0#6)
def c30 (x : Chip) : Value := f30 (x.getLsbD 12) (x.getLsbD 13)
def f31 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then 2#6 else (if b6 then 1#6 else 0#6)) else 0#6)
def c31 (x : Chip) : Value := f31 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f32 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then 1#6 else 0#6)) else 0#6)
def c32 (x : Chip) : Value := f32 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f33 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then 0#6 else 1#6)) else 0#6)
def c33 (x : Chip) : Value := f33 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f34 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else 1#6) else 0#6)
def c34 (x : Chip) : Value := f34 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f35 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else 3#6) else (if b6 then 2#6 else 1#6)) else 0#6)
def c35 (x : Chip) : Value := f35 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f36 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then 3#6 else (if b6 then 2#6 else 1#6)) else 0#6)
def c36 (x : Chip) : Value := f36 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f37 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 3#6) else (if b6 then 2#6 else 1#6)) else 0#6)
def c37 (x : Chip) : Value := f37 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f38 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else 0#6) else (if b6 then 1#6 else 0#6))
def c38 (x : Chip) : Value := f38 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f39 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then 1#6 else 0#6)) else (if b6 then 1#6 else 0#6))
def c39 (x : Chip) : Value := f39 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f40 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then 2#6 else 0#6)) else (if b6 then 1#6 else 0#6))
def c40 (x : Chip) : Value := f40 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f41 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 3#6) else (if b6 then 2#6 else 0#6)) else (if b6 then 1#6 else 0#6))
def c41 (x : Chip) : Value := f41 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f42 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then 0#6 else 1#6)) else (if b6 then 1#6 else 0#6))
def c42 (x : Chip) : Value := f42 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f43 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else 1#6) else (if b6 then 1#6 else 0#6))
def c43 (x : Chip) : Value := f43 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f44 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 1#6) else (if b6 then 2#6 else 1#6)) else (if b6 then 1#6 else 0#6))
def c44 (x : Chip) : Value := f44 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f45 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then 3#6 else (if b6 then 2#6 else 1#6)) else (if b6 then 1#6 else 0#6))
def c45 (x : Chip) : Value := f45 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f46 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 3#6) else (if b6 then 2#6 else 1#6)) else (if b6 then 1#6 else 0#6))
def c46 (x : Chip) : Value := f46 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f47 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else 3#6) else (if b6 then 0#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c47 (x : Chip) : Value := f47 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f48 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 1#6) else (if b6 then 1#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c48 (x : Chip) : Value := f48 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f49 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 3#6) else (if b6 then 1#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c49 (x : Chip) : Value := f49 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f50 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else 3#6) else 2#6) else (if b6 then 1#6 else 0#6))
def c50 (x : Chip) : Value := f50 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f51 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then 3#6 else 2#6) else (if b6 then 1#6 else 0#6))
def c51 (x : Chip) : Value := f51 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f52 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 3#6) else 2#6) else (if b6 then 1#6 else 0#6))
def c52 (x : Chip) : Value := f52 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f53 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 0#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c53 (x : Chip) : Value := f53 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f54 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 1#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c54 (x : Chip) : Value := f54 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f55 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else 2#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c55 (x : Chip) : Value := f55 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f56 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 0#6 else 4#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c56 (x : Chip) : Value := f56 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f57 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else 4#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c57 (x : Chip) : Value := f57 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f58 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 4#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c58 (x : Chip) : Value := f58 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f59 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then 4#6 else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c59 (x : Chip) : Value := f59 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f60 (b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 5#6 else 4#6) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c60 (x : Chip) : Value := f60 (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f61 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 2#6) else (if b5 then 4#6 else 1#6)) else (if b6 then (if b5 then 3#6 else 2#6) else (if b5 then 0#6 else 1#6))) else 0#6)
def c61 (x : Chip) : Value := f61 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f62 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 3#6 else 1#6)) else (if b6 then (if b5 then 2#6 else 1#6) else 1#6)) else 0#6)
def c62 (x : Chip) : Value := f62 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f63 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 1#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 1#6))) else 0#6)
def c63 (x : Chip) : Value := f63 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f64 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 1#6 else 0#6) else (if b5 then 3#6 else 0#6)) else (if b6 then 0#6 else (if b5 then 2#6 else 0#6))) else (if b6 then 1#6 else 0#6))
def c64 (x : Chip) : Value := f64 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f65 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 3#6 else 0#6)) else (if b6 then (if b5 then 2#6 else 1#6) else (if b5 then 2#6 else 0#6))) else (if b6 then 1#6 else 0#6))
def c65 (x : Chip) : Value := f65 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f66 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 5#6 else 0#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 0#6))) else (if b6 then 1#6 else 0#6))
def c66 (x : Chip) : Value := f66 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f67 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 0#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 0#6))) else (if b6 then 1#6 else 0#6))
def c67 (x : Chip) : Value := f67 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f68 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 2#6) else (if b5 then 4#6 else 1#6)) else (if b6 then (if b5 then 3#6 else 2#6) else 1#6)) else (if b6 then 1#6 else 0#6))
def c68 (x : Chip) : Value := f68 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f69 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 3#6 else 1#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 1#6))) else (if b6 then 1#6 else 0#6))
def c69 (x : Chip) : Value := f69 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f70 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 1#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 2#6 else 1#6))) else (if b6 then 1#6 else 0#6))
def c70 (x : Chip) : Value := f70 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f71 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else (if b5 then 1#6 else 2#6)) else (if b6 then 1#6 else (if b5 then 0#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c71 (x : Chip) : Value := f71 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f72 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else (if b5 then 3#6 else 2#6)) else (if b6 then 1#6 else (if b5 then 0#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c72 (x : Chip) : Value := f72 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f73 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 3#6 else 2#6)) else (if b6 then 1#6 else (if b5 then 0#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c73 (x : Chip) : Value := f73 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f74 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 1#6 else 3#6) else (if b5 then 0#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c74 (x : Chip) : Value := f74 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f75 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 3#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 0#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c75 (x : Chip) : Value := f75 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f76 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 3#6 else 1#6) else (if b5 then 1#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c76 (x : Chip) : Value := f76 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f77 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 2#6) else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 3#6 else 2#6) else (if b5 then 1#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c77 (x : Chip) : Value := f77 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f78 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 0#6 else 3#6) else (if b5 then 1#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c78 (x : Chip) : Value := f78 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f79 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else 2#6) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 1#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c79 (x : Chip) : Value := f79 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f80 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 1#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c80 (x : Chip) : Value := f80 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f81 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 1#6 else 2#6)) else (if b6 then (if b5 then 3#6 else 1#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c81 (x : Chip) : Value := f81 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f82 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 2#6) else (if b5 then 3#6 else 2#6)) else 2#6) else (if b6 then 1#6 else 0#6))
def c82 (x : Chip) : Value := f82 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f83 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 0#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c83 (x : Chip) : Value := f83 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f84 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 1#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c84 (x : Chip) : Value := f84 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f85 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 1#6 else 2#6)) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c85 (x : Chip) : Value := f85 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f86 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 3#6 else 2#6)) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c86 (x : Chip) : Value := f86 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f87 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 4#6 else 2#6)) else (if b6 then 3#6 else 2#6)) else (if b6 then 1#6 else 0#6))
def c87 (x : Chip) : Value := f87 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f88 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 3#6 else 2#6) else (if b6 then (if b5 then 4#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c88 (x : Chip) : Value := f88 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f89 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 3#6) else (if b5 then 3#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c89 (x : Chip) : Value := f89 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f90 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c90 (x : Chip) : Value := f90 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f91 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else 2#6)) else (if b6 then 1#6 else 0#6))
def c91 (x : Chip) : Value := f91 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f92 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 0#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 0#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c92 (x : Chip) : Value := f92 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f93 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 1#6 else (if b5 then 4#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c93 (x : Chip) : Value := f93 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f94 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 1#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 1#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c94 (x : Chip) : Value := f94 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f95 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 2#6) else (if b5 then 4#6 else 2#6)) else (if b6 then 2#6 else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c95 (x : Chip) : Value := f95 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f96 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 2#6 else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 2#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c96 (x : Chip) : Value := f96 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f97 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 3#6 else 2#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 2#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c97 (x : Chip) : Value := f97 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f98 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 2#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 2#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c98 (x : Chip) : Value := f98 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f99 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 0#6 else 2#6)) else (if b6 then (if b5 then 1#6 else 3#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c99 (x : Chip) : Value := f99 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f100 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 1#6 else 2#6)) else (if b6 then 3#6 else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c100 (x : Chip) : Value := f100 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f101 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 3#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 4#6 else 3#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c101 (x : Chip) : Value := f101 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f102 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 0#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c102 (x : Chip) : Value := f102 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f103 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 1#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c103 (x : Chip) : Value := f103 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f104 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 1#6 else 4#6) else (if b5 then 5#6 else 2#6)) else (if b6 then (if b5 then 2#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c104 (x : Chip) : Value := f104 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f105 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6)) else (if b6 then (if b5 then 3#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c105 (x : Chip) : Value := f105 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f106 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else (if b5 then 5#6 else 2#6)) else (if b6 then 4#6 else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c106 (x : Chip) : Value := f106 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f107 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else (if b5 then 0#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c107 (x : Chip) : Value := f107 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f108 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 1#6 else 4#6) else (if b5 then 1#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c108 (x : Chip) : Value := f108 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f109 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else 2#6) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c109 (x : Chip) : Value := f109 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f110 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 0#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c110 (x : Chip) : Value := f110 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f111 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 1#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c111 (x : Chip) : Value := f111 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f112 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 2#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c112 (x : Chip) : Value := f112 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f113 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then 4#6 else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c113 (x : Chip) : Value := f113 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f114 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c114 (x : Chip) : Value := f114 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f115 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 6#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c115 (x : Chip) : Value := f115 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f116 (b5 b6 b12 b13 : Bool) : Value := (if b13 then (if b12 then (if b6 then (if b5 then 7#6 else 4#6) else (if b5 then 6#6 else 2#6)) else (if b6 then (if b5 then 5#6 else 4#6) else (if b5 then 3#6 else 2#6))) else (if b6 then 1#6 else 0#6))
def c116 (x : Chip) : Value := f116 (x.getLsbD 5) (x.getLsbD 6) (x.getLsbD 12) (x.getLsbD 13)
def f117 (b6 b14 : Bool) : Value := (if b14 then (if b6 then 2#6 else 1#6) else (if b6 then 1#6 else 0#6))
def c117 (x : Chip) : Value := f117 (x.getLsbD 6) (x.getLsbD 14)
def f118 (b6 b14 : Bool) : Value := (if b14 then (if b6 then 1#6 else 2#6) else (if b6 then 1#6 else 0#6))
def c118 (x : Chip) : Value := f118 (x.getLsbD 6) (x.getLsbD 14)
def f119 (b6 b14 : Bool) : Value := (if b14 then (if b6 then 3#6 else 2#6) else (if b6 then 1#6 else 0#6))
def c119 (x : Chip) : Value := f119 (x.getLsbD 6) (x.getLsbD 14)
theorem use0 (x y : Chip) : c0 x = c0 y := rfl
def d1 (a0 : Value) : Value := (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)
theorem cube1 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => (f1 b6) == d1 (f7 b0 b5 b6 b9 b10)) = true := by decide +kernel
theorem fact1 (x : Chip) : c1 x = d1 (c7 x) :=
  beq_iff_eq.mp (every (every (every (every (every cube1 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10))
theorem use1 (x y : Chip) (e7 : c7 x = c7 y) : c1 x = c1 y := by
  rw [fact1 x, fact1 y, e7]
def d2 (a0 a1 : Value) : Value := (if a0 == 1#6 then (if (259#64).getLsbD a1.toNat then 0#6 else 1#6) else (if a0 == 2#6 then 2#6 else 0#6))
theorem cube2 : (both fun b0 => both fun b4 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => (f2 b4 b6) == d2 (f3 b4 b6) (f7 b0 b5 b6 b9 b10)) = true := by decide +kernel
theorem fact2 (x : Chip) : c2 x = d2 (c3 x) (c7 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every cube2 (x.getLsbD 0)) (x.getLsbD 4)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10))
theorem use2 (x y : Chip) (e3 : c3 x = c3 y) (e7 : c7 x = c7 y) : c2 x = c2 y := by
  rw [fact2 x, fact2 y, e3, e7]
def d4 (a0 a1 : Value) : Value := (if a0 == 1#6 then (if (259#64).getLsbD a1.toNat then 1#6 else 2#6) else (if a0 == 2#6 then 3#6 else 0#6))
theorem cube4 : (both fun b0 => both fun b4 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => (f4 b4 b6) == d4 (f3 b4 b6) (f7 b0 b5 b6 b9 b10)) = true := by decide +kernel
theorem fact4 (x : Chip) : c4 x = d4 (c3 x) (c7 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every cube4 (x.getLsbD 0)) (x.getLsbD 4)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10))
theorem use4 (x y : Chip) (e3 : c3 x = c3 y) (e7 : c7 x = c7 y) : c4 x = c4 y := by
  rw [fact4 x, fact4 y, e3, e7]
def d5 (a0 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else 2#6))
theorem cube5 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => (f5 b5 b6) == d5 (f7 b0 b5 b6 b9 b10)) = true := by decide +kernel
theorem fact5 (x : Chip) : c5 x = d5 (c7 x) :=
  beq_iff_eq.mp (every (every (every (every (every cube5 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10))
theorem use5 (x y : Chip) (e7 : c7 x = c7 y) : c5 x = c5 y := by
  rw [fact5 x, fact5 y, e7]
def d6 (a0 a1 : Value) : Value := (if a0 == 5#6 then (if (16897#64).getLsbD a1.toNat then 6#6 else 4#6) else (if a0 == 6#6 then (if (16385#64).getLsbD a1.toNat then 7#6 else 5#6) else (if a0 == 2#6 then 2#6 else (if a0 == 0#6 then 0#6 else (if (1152#64).getLsbD a0.toNat then (if a1 == 0#6 then 7#6 else 5#6) else (if (258#64).getLsbD a0.toNat then 1#6 else 3#6))))))
theorem cube6 : (both fun b0 => both fun b5 => both fun b6 => both fun b7 => both fun b9 => both fun b10 => (f6 b5 b6 b7 b9) == d6 (f7 b0 b5 b6 b9 b10) (f8 b0 b5 b6 b7 b9 b10)) = true := by decide +kernel
theorem fact6 (x : Chip) : c6 x = d6 (c7 x) (c8 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every cube6 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 7)) (x.getLsbD 9)) (x.getLsbD 10))
theorem use6 (x y : Chip) (e7 : c7 x = c7 y) (e8 : c8 x = c8 y) : c6 x = c6 y := by
  rw [fact6 x, fact6 y, e7, e8]
def d9 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 2#6)
theorem cube9 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f9 b6 b11) == d9 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact9 (x : Chip) : c9 x = d9 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube9 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use9 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c9 x = c9 y := by
  rw [fact9 x, fact9 y, e7, e11]
def d10 (a0 : Value) : Value := (if a0 == 1#6 then 1#6 else 0#6)
theorem cube10 : (both fun b6 => both fun b11 => both fun b12 => (f10 b6 b11 b12) == d10 (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact10 (x : Chip) : c10 x = d10 (c11 x) :=
  beq_iff_eq.mp (every (every (every cube10 (x.getLsbD 6)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use10 (x y : Chip) (e11 : c11 x = c11 y) : c10 x = c10 y := by
  rw [fact10 x, fact10 y, e11]
def d12 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 2#6 then 2#6 else 0#6))
theorem cube12 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f12 b6 b11 b12) == d12 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact12 (x : Chip) : c12 x = d12 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube12 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use12 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c12 x = c12 y := by
  rw [fact12 x, fact12 y, e7, e11]
def d13 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 2#6 then 2#6 else 1#6))
theorem cube13 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f13 b6 b11 b12) == d13 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact13 (x : Chip) : c13 x = d13 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube13 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use13 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c13 x = c13 y := by
  rw [fact13 x, fact13 y, e7, e11]
def d14 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 1#6 then 2#6 else 0#6))
theorem cube14 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f14 b6 b11 b12) == d14 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact14 (x : Chip) : c14 x = d14 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube14 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use14 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c14 x = c14 y := by
  rw [fact14 x, fact14 y, e7, e11]
def d15 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 1#6 then 2#6 else 1#6))
theorem cube15 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f15 b6 b11 b12) == d15 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact15 (x : Chip) : c15 x = d15 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube15 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use15 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c15 x = c15 y := by
  rw [fact15 x, fact15 y, e7, e11]
def d16 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 2#6 then 3#6 else 2#6))
theorem cube16 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b11 => both fun b12 => (f16 b6 b11 b12) == d16 (f7 b0 b5 b6 b9 b10) (f11 b6 b11 b12)) = true := by decide +kernel
theorem fact16 (x : Chip) : c16 x = d16 (c7 x) (c11 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube16 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 11)) (x.getLsbD 12))
theorem use16 (x y : Chip) (e7 : c7 x = c7 y) (e11 : c11 x = c11 y) : c16 x = c16 y := by
  rw [fact16 x, fact16 y, e7, e11]
def d17 (a0 a1 : Value) : Value := (if (259#64).getLsbD a0.toNat then (if a1 == 0#6 then 0#6 else 1#6) else 1#6)
theorem cube17 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f17 b6 b13) == d17 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact17 (x : Chip) : c17 x = d17 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube17 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use17 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c17 x = c17 y := by
  rw [fact17 x, fact17 y, e7, e30]
def d18 (a0 a1 : Value) : Value := (if (295#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 1#6 else 2#6))
theorem cube18 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f18 b5 b6 b13) == d18 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact18 (x : Chip) : c18 x = d18 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube18 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use18 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c18 x = c18 y := by
  rw [fact18 x, fact18 y, e7, e30]
def d19 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 0#6 else 2#6)))
theorem cube19 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f19 b5 b6 b13) == d19 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact19 (x : Chip) : c19 x = d19 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube19 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use19 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c19 x = c19 y := by
  rw [fact19 x, fact19 y, e7, e30]
def d20 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 1#6 else 2#6)))
theorem cube20 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f20 b5 b6 b13) == d20 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact20 (x : Chip) : c20 x = d20 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube20 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use20 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c20 x = c20 y := by
  rw [fact20 x, fact20 y, e7, e30]
def d21 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 2#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6))
theorem cube21 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f21 b5 b6 b13) == d21 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact21 (x : Chip) : c21 x = d21 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube21 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use21 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c21 x = c21 y := by
  rw [fact21 x, fact21 y, e7, e30]
def d22 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 1#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 0#6 then 0#6 else 2#6) else (if a1 == 0#6 then 1#6 else 4#6))))
theorem cube22 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f22 b5 b6 b13) == d22 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact22 (x : Chip) : c22 x = d22 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube22 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use22 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c22 x = c22 y := by
  rw [fact22 x, fact22 y, e7, e30]
def d23 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 1#6 else 0#6)))
theorem cube23 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f23 b5 b6 b13) == d23 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact23 (x : Chip) : c23 x = d23 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube23 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use23 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c23 x = c23 y := by
  rw [fact23 x, fact23 y, e7, e30]
def d24 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 2#6 else 0#6)))
theorem cube24 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f24 b5 b6 b13) == d24 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact24 (x : Chip) : c24 x = d24 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube24 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use24 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c24 x = c24 y := by
  rw [fact24 x, fact24 y, e7, e30]
def d25 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 2#6 else 1#6)))
theorem cube25 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f25 b5 b6 b13) == d25 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact25 (x : Chip) : c25 x = d25 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube25 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use25 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c25 x = c25 y := by
  rw [fact25 x, fact25 y, e7, e30]
def d26 (a0 a1 : Value) : Value := (if (36#64).getLsbD a0.toNat then 1#6 else (if (259#64).getLsbD a0.toNat then 0#6 else (if a1 == 0#6 then 2#6 else 3#6)))
theorem cube26 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f26 b5 b6 b13) == d26 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact26 (x : Chip) : c26 x = d26 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube26 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use26 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c26 x = c26 y := by
  rw [fact26 x, fact26 y, e7, e30]
def d29 (a0 a1 a2 a3 a4 : Value) : Value := (if a0 == 6#6 then (if (33030144#64).getLsbD a3.toNat then (if (20480#64).getLsbD a1.toNat then 18#6 else 16#6) else (if (116480#64).getLsbD a3.toNat then (if (20480#64).getLsbD a1.toNat then 11#6 else 7#6) else (if (20480#64).getLsbD a1.toNat then 8#6 else 4#6))) else (if a0 == 0#6 then (if a3 == 4#6 then (if a2 == 0#6 then 13#6 else 1#6) else (if a3 == 2#6 then (if a2 == 0#6 then 1#6 else 0#6) else (if a3 == 3#6 then 1#6 else (if (393216#64).getLsbD a3.toNat then 13#6 else 0#6)))) else (if a0 == 3#6 then (if (33030144#64).getLsbD a3.toNat then (if a1 == 11#6 then 17#6 else 14#6) else (if (116480#64).getLsbD a3.toNat then (if a1 == 11#6 then 10#6 else 5#6) else (if a1 == 11#6 then 8#6 else 4#6))) else (if a0 == 10#6 then (if (33030144#64).getLsbD a3.toNat then 19#6 else (if (116480#64).getLsbD a3.toNat then 12#6 else 9#6)) else (if a0 == 7#6 then (if (33030144#64).getLsbD a3.toNat then 16#6 else (if (116480#64).getLsbD a3.toNat then 7#6 else 4#6)) else (if a0 == 5#6 then (if (33030144#64).getLsbD a3.toNat then 15#6 else (if (116480#64).getLsbD a3.toNat then 6#6 else 2#6)) else (if a0 == 4#6 then (if (33030144#64).getLsbD a3.toNat then 14#6 else (if (116480#64).getLsbD a3.toNat then 5#6 else 4#6)) else (if a0 == 2#6 then (if (33030144#64).getLsbD a3.toNat then 12#6 else (if (116480#64).getLsbD a3.toNat then 3#6 else 2#6)) else (if a0 == 9#6 then (if (33030144#64).getLsbD a3.toNat then 16#6 else (if (14560#64).getLsbD a3.toNat then 9#6 else 7#6)) else (if a3 == 2#6 then (if (72#64).getLsbD a2.toNat then 1#6 else 0#6) else (if a3 == 4#6 then (if a4 == 0#6 then 1#6 else 13#6) else (if a3 == 3#6 then 1#6 else (if (393216#64).getLsbD a3.toNat then 13#6 else 0#6)))))))))))))
theorem cube29 : (both fun b0 => both fun b1 => both fun b2 => both fun b3 => both fun b4 => both fun b5 => both fun b6 => both fun b7 => both fun b8 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f29 b0 b3 b5 b6 b9 b10 b13) == d29 (f7 b0 b5 b6 b9 b10) (f8 b0 b5 b6 b7 b9 b10) (f27 b1 b2 b3 b4 b5 b6 b13) (f28 b1 b2 b3 b6 b8 b13) (f30 b12 b13)) = true := by decide +kernel
theorem fact29 (x : Chip) : c29 x = d29 (c7 x) (c8 x) (c27 x) (c28 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every (every (every (every (every (every (every cube29 (x.getLsbD 0)) (x.getLsbD 1)) (x.getLsbD 2)) (x.getLsbD 3)) (x.getLsbD 4)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 7)) (x.getLsbD 8)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use29 (x y : Chip) (e7 : c7 x = c7 y) (e8 : c8 x = c8 y) (e27 : c27 x = c27 y) (e28 : c28 x = c28 y) (e30 : c30 x = c30 y) : c29 x = c29 y := by
  rw [fact29 x, fact29 y, e7, e8, e27, e28, e30]
def d31 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 2#6 then 2#6 else 0#6))
theorem cube31 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f31 b6 b12 b13) == d31 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact31 (x : Chip) : c31 x = d31 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube31 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use31 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c31 x = c31 y := by
  rw [fact31 x, fact31 y, e7, e30]
def d32 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 0#6))
theorem cube32 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f32 b6 b12 b13) == d32 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact32 (x : Chip) : c32 x = d32 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube32 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use32 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c32 x = c32 y := by
  rw [fact32 x, fact32 y, e7, e30]
def d33 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 0#6) else 0#6))
theorem cube33 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f33 b6 b12 b13) == d33 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact33 (x : Chip) : c33 x = d33 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube33 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use33 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c33 x = c33 y := by
  rw [fact33 x, fact33 y, e7, e30]
def d34 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 1#6 then 1#6 else 0#6))
theorem cube34 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f34 b6 b12 b13) == d34 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact34 (x : Chip) : c34 x = d34 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube34 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use34 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c34 x = c34 y := by
  rw [fact34 x, fact34 y, e7, e30]
def d35 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 1#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else 0#6))
theorem cube35 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f35 b6 b12 b13) == d35 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact35 (x : Chip) : c35 x = d35 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube35 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use35 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c35 x = c35 y := by
  rw [fact35 x, fact35 y, e7, e30]
def d36 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else (if a1 == 2#6 then 3#6 else 0#6))
theorem cube36 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f36 b6 b12 b13) == d36 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact36 (x : Chip) : c36 x = d36 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube36 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use36 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c36 x = c36 y := by
  rw [fact36 x, fact36 y, e7, e30]
def d37 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 4#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else 0#6))
theorem cube37 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f37 b6 b12 b13) == d37 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact37 (x : Chip) : c37 x = d37 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube37 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use37 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c37 x = c37 y := by
  rw [fact37 x, fact37 y, e7, e30]
def d38 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 0#6))
theorem cube38 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f38 b6 b12 b13) == d38 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact38 (x : Chip) : c38 x = d38 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube38 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use38 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c38 x = c38 y := by
  rw [fact38 x, fact38 y, e7, e30]
def d39 (a0 a1 : Value) : Value := (if (259#64).getLsbD a0.toNat then (if a1 == 2#6 then 2#6 else 0#6) else (if a1 == 2#6 then 3#6 else 1#6))
theorem cube39 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f39 b6 b12 b13) == d39 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact39 (x : Chip) : c39 x = d39 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube39 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use39 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c39 x = c39 y := by
  rw [fact39 x, fact39 y, e7, e30]
def d40 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 2#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube40 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f40 b6 b12 b13) == d40 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact40 (x : Chip) : c40 x = d40 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube40 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use40 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c40 x = c40 y := by
  rw [fact40 x, fact40 y, e7, e30]
def d41 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 4#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 2#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube41 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f41 b6 b12 b13) == d41 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact41 (x : Chip) : c41 x = d41 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube41 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use41 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c41 x = c41 y := by
  rw [fact41 x, fact41 y, e7, e30]
def d42 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 0#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube42 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f42 b6 b12 b13) == d42 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact42 (x : Chip) : c42 x = d42 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube42 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use42 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c42 x = c42 y := by
  rw [fact42 x, fact42 y, e7, e30]
def d43 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 1#6))
theorem cube43 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f43 b6 b12 b13) == d43 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact43 (x : Chip) : c43 x = d43 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube43 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use43 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c43 x = c43 y := by
  rw [fact43 x, fact43 y, e7, e30]
def d44 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube44 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f44 b6 b12 b13) == d44 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact44 (x : Chip) : c44 x = d44 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube44 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use44 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c44 x = c44 y := by
  rw [fact44 x, fact44 y, e7, e30]
def d45 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 3#6))
theorem cube45 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f45 b6 b12 b13) == d45 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact45 (x : Chip) : c45 x = d45 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube45 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use45 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c45 x = c45 y := by
  rw [fact45 x, fact45 y, e7, e30]
def d46 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 4#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 2#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube46 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f46 b6 b12 b13) == d46 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact46 (x : Chip) : c46 x = d46 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube46 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use46 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c46 x = c46 y := by
  rw [fact46 x, fact46 y, e7, e30]
def d47 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 1#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 0#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube47 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f47 b6 b12 b13) == d47 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact47 (x : Chip) : c47 x = d47 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube47 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use47 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c47 x = c47 y := by
  rw [fact47 x, fact47 y, e7, e30]
def d48 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 1#6) else (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube48 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f48 b6 b12 b13) == d48 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact48 (x : Chip) : c48 x = d48 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube48 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use48 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c48 x = c48 y := by
  rw [fact48 x, fact48 y, e7, e30]
def d49 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 4#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 1#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube49 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f49 b6 b12 b13) == d49 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact49 (x : Chip) : c49 x = d49 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube49 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use49 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c49 x = c49 y := by
  rw [fact49 x, fact49 y, e7, e30]
def d50 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 1#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 2#6))
theorem cube50 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f50 b6 b12 b13) == d50 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact50 (x : Chip) : c50 x = d50 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube50 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use50 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c50 x = c50 y := by
  rw [fact50 x, fact50 y, e7, e30]
def d51 (a0 a1 : Value) : Value := (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a1 == 2#6 then 3#6 else 2#6))
theorem cube51 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f51 b6 b12 b13) == d51 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact51 (x : Chip) : c51 x = d51 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube51 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use51 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c51 x = c51 y := by
  rw [fact51 x, fact51 y, e7, e30]
def d52 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 3#6 else 4#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 2#6))
theorem cube52 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f52 b6 b12 b13) == d52 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact52 (x : Chip) : c52 x = d52 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube52 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use52 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c52 x = c52 y := by
  rw [fact52 x, fact52 y, e7, e30]
def d53 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 4#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube53 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f53 b6 b12 b13) == d53 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact53 (x : Chip) : c53 x = d53 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube53 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use53 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c53 x = c53 y := by
  rw [fact53 x, fact53 y, e7, e30]
def d54 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 1#6 else 4#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube54 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f54 b6 b12 b13) == d54 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact54 (x : Chip) : c54 x = d54 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube54 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use54 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c54 x = c54 y := by
  rw [fact54 x, fact54 y, e7, e30]
def d55 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 4#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube55 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f55 b6 b12 b13) == d55 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact55 (x : Chip) : c55 x = d55 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube55 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use55 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c55 x = c55 y := by
  rw [fact55 x, fact55 y, e7, e30]
def d56 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 4#6 else 0#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube56 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f56 b6 b12 b13) == d56 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact56 (x : Chip) : c56 x = d56 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube56 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use56 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c56 x = c56 y := by
  rw [fact56 x, fact56 y, e7, e30]
def d57 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 4#6 else 1#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube57 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f57 b6 b12 b13) == d57 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact57 (x : Chip) : c57 x = d57 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube57 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use57 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c57 x = c57 y := by
  rw [fact57 x, fact57 y, e7, e30]
def d58 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 4#6 else 3#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube58 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f58 b6 b12 b13) == d58 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact58 (x : Chip) : c58 x = d58 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube58 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use58 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c58 x = c58 y := by
  rw [fact58 x, fact58 y, e7, e30]
def d59 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 4#6))
theorem cube59 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f59 b6 b12 b13) == d59 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact59 (x : Chip) : c59 x = d59 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube59 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use59 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c59 x = c59 y := by
  rw [fact59 x, fact59 y, e7, e30]
def d60 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 4#6 else 5#6) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube60 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f60 b6 b12 b13) == d60 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact60 (x : Chip) : c60 x = d60 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube60 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use60 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c60 x = c60 y := by
  rw [fact60 x, fact60 y, e7, e30]
def d61 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 1#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else 0#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 0#6 else 2#6) else (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)))))
theorem cube61 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f61 b5 b6 b12 b13) == d61 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact61 (x : Chip) : c61 x = d61 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube61 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use61 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c61 x = c61 y := by
  rw [fact61 x, fact61 y, e7, e30]
def d62 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 3#6 else (if (37#64).getLsbD a0.toNat then 1#6 else 4#6)) else (if a1 == 1#6 then (if (295#64).getLsbD a0.toNat then 1#6 else 2#6) else 0#6))
theorem cube62 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f62 b5 b6 b12 b13) == d62 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact62 (x : Chip) : c62 x = d62 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube62 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use62 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c62 x = c62 y := by
  rw [fact62 x, fact62 y, e7, e30]
def d63 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if a0 == 0#6 then 1#6 else (if (36#64).getLsbD a0.toNat then 3#6 else (if (258#64).getLsbD a0.toNat then 2#6 else 4#6))) else (if a1 == 2#6 then (if a0 == 0#6 then 1#6 else (if (258#64).getLsbD a0.toNat then 5#6 else (if (36#64).getLsbD a0.toNat then 3#6 else 6#6))) else 0#6))
theorem cube63 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f63 b5 b6 b12 b13) == d63 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact63 (x : Chip) : c63 x = d63 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube63 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use63 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c63 x = c63 y := by
  rw [fact63 x, fact63 y, e7, e30]
def d64 (a0 a1 : Value) : Value := (if a0 == 0#6 then 0#6 else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 0#6) else (if a1 == 1#6 then 0#6 else 1#6))))
theorem cube64 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f64 b5 b6 b12 b13) == d64 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact64 (x : Chip) : c64 x = d64 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube64 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use64 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c64 x = c64 y := by
  rw [fact64 x, fact64 y, e7, e30]
def d65 (a0 a1 : Value) : Value := (if a0 == 0#6 then 0#6 else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 2#6 else 1#6)))))
theorem cube65 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f65 b5 b6 b12 b13) == d65 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact65 (x : Chip) : c65 x = d65 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube65 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use65 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c65 x = c65 y := by
  rw [fact65 x, fact65 y, e7, e30]
def d66 (a0 a1 : Value) : Value := (if a0 == 0#6 then 0#6 else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 0#6 then 1#6 else 4#6))))
theorem cube66 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f66 b5 b6 b12 b13) == d66 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact66 (x : Chip) : c66 x = d66 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube66 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use66 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c66 x = c66 y := by
  rw [fact66 x, fact66 y, e7, e30]
def d67 (a0 a1 : Value) : Value := (if a0 == 0#6 then 0#6 else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube67 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f67 b5 b6 b12 b13) == d67 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact67 (x : Chip) : c67 x = d67 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube67 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use67 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c67 x = c67 y := by
  rw [fact67 x, fact67 y, e7, e30]
def d68 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (36#64).getLsbD a0.toNat then 2#6 else (if (259#64).getLsbD a0.toNat then 1#6 else 3#6)) else (if a1 == 2#6 then (if a0 == 0#6 then 1#6 else (if (36#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube68 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f68 b5 b6 b12 b13) == d68 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact68 (x : Chip) : c68 x = d68 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube68 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use68 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c68 x = c68 y := by
  rw [fact68 x, fact68 y, e7, e30]
def d69 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 1#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube69 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f69 b5 b6 b12 b13) == d69 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact69 (x : Chip) : c69 x = d69 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube69 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use69 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c69 x = c69 y := by
  rw [fact69 x, fact69 y, e7, e30]
def d70 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 1#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube70 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f70 b5 b6 b12 b13) == d70 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact70 (x : Chip) : c70 x = d70 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube70 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use70 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c70 x = c70 y := by
  rw [fact70 x, fact70 y, e7, e30]
def d71 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 1#6 else 0#6) else 1#6))
theorem cube71 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f71 b5 b6 b12 b13) == d71 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact71 (x : Chip) : c71 x = d71 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube71 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use71 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c71 x = c71 y := by
  rw [fact71 x, fact71 y, e7, e30]
def d72 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else 0#6) else 1#6))
theorem cube72 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f72 b5 b6 b12 b13) == d72 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact72 (x : Chip) : c72 x = d72 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube72 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use72 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c72 x = c72 y := by
  rw [fact72 x, fact72 y, e7, e30]
def d73 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else 0#6) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 2#6 then 4#6 else 1#6))))
theorem cube73 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f73 b5 b6 b12 b13) == d73 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact73 (x : Chip) : c73 x = d73 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube73 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use73 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c73 x = c73 y := by
  rw [fact73 x, fact73 y, e7, e30]
def d74 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else 0#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else 1#6))))
theorem cube74 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f74 b5 b6 b12 b13) == d74 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact74 (x : Chip) : c74 x = d74 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube74 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use74 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c74 x = c74 y := by
  rw [fact74 x, fact74 y, e7, e30]
def d75 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 3#6 else 0#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube75 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f75 b5 b6 b12 b13) == d75 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact75 (x : Chip) : c75 x = d75 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube75 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use75 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c75 x = c75 y := by
  rw [fact75 x, fact75 y, e7, e30]
def d76 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 1#6 then 3#6 else 1#6))))
theorem cube76 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f76 b5 b6 b12 b13) == d76 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact76 (x : Chip) : c76 x = d76 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube76 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use76 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c76 x = c76 y := by
  rw [fact76 x, fact76 y, e7, e30]
def d77 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 4#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 5#6)) else (if a1 == 1#6 then (if (258#64).getLsbD a0.toNat then 1#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 3#6)) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube77 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f77 b5 b6 b12 b13) == d77 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact77 (x : Chip) : c77 x = d77 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube77 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use77 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c77 x = c77 y := by
  rw [fact77 x, fact77 y, e7, e30]
def d78 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 4#6 else (if a1 == 0#6 then 1#6 else 0#6)))))
theorem cube78 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f78 b5 b6 b12 b13) == d78 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact78 (x : Chip) : c78 x = d78 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube78 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use78 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c78 x = c78 y := by
  rw [fact78 x, fact78 y, e7, e30]
def d79 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 2#6 else (if a1 == 1#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube79 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f79 b5 b6 b12 b13) == d79 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact79 (x : Chip) : c79 x = d79 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube79 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use79 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c79 x = c79 y := by
  rw [fact79 x, fact79 y, e7, e30]
def d80 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube80 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f80 b5 b6 b12 b13) == d80 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact80 (x : Chip) : c80 x = d80 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube80 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use80 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c80 x = c80 y := by
  rw [fact80 x, fact80 y, e7, e30]
def d81 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 1#6 then 2#6 else (if a1 == 2#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 3#6 else 1#6)))))
theorem cube81 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f81 b5 b6 b12 b13) == d81 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact81 (x : Chip) : c81 x = d81 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube81 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use81 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c81 x = c81 y := by
  rw [fact81 x, fact81 y, e7, e30]
def d82 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 3#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else 2#6))
theorem cube82 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f82 b5 b6 b12 b13) == d82 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact82 (x : Chip) : c82 x = d82 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube82 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use82 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c82 x = c82 y := by
  rw [fact82 x, fact82 y, e7, e30]
def d83 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else (if a1 == 0#6 then 1#6 else 0#6)))))
theorem cube83 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f83 b5 b6 b12 b13) == d83 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact83 (x : Chip) : c83 x = d83 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube83 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use83 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c83 x = c83 y := by
  rw [fact83 x, fact83 y, e7, e30]
def d84 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 5#6 else 1#6))))
theorem cube84 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f84 b5 b6 b12 b13) == d84 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact84 (x : Chip) : c84 x = d84 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube84 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use84 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c84 x = c84 y := by
  rw [fact84 x, fact84 y, e7, e30]
def d85 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if a0 == 0#6 then 2#6 else (if (36#64).getLsbD a0.toNat then 3#6 else (if (258#64).getLsbD a0.toNat then 1#6 else 4#6))) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube85 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f85 b5 b6 b12 b13) == d85 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact85 (x : Chip) : c85 x = d85 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube85 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use85 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c85 x = c85 y := by
  rw [fact85 x, fact85 y, e7, e30]
def d86 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if a0 == 0#6 then 2#6 else (if (294#64).getLsbD a0.toNat then 3#6 else 4#6)) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube86 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f86 b5 b6 b12 b13) == d86 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact86 (x : Chip) : c86 x = d86 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube86 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use86 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c86 x = c86 y := by
  rw [fact86 x, fact86 y, e7, e30]
def d87 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if a0 == 0#6 then 2#6 else (if (258#64).getLsbD a0.toNat then 4#6 else (if (36#64).getLsbD a0.toNat then 3#6 else 5#6))) else (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube87 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f87 b5 b6 b12 b13) == d87 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact87 (x : Chip) : c87 x = d87 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube87 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use87 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c87 x = c87 y := by
  rw [fact87 x, fact87 y, e7, e30]
def d88 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (36#64).getLsbD a0.toNat then 3#6 else (if (259#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if a1 == 2#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 3#6) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube88 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f88 b5 b6 b12 b13) == d88 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact88 (x : Chip) : c88 x = d88 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube88 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use88 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c88 x = c88 y := by
  rw [fact88 x, fact88 y, e7, e30]
def d89 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (36#64).getLsbD a0.toNat then 3#6 else (if (259#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if a1 == 2#6 then (if a0 == 0#6 then 2#6 else (if (294#64).getLsbD a0.toNat then 3#6 else 5#6)) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube89 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f89 b5 b6 b12 b13) == d89 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact89 (x : Chip) : c89 x = d89 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube89 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use89 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c89 x = c89 y := by
  rw [fact89 x, fact89 y, e7, e30]
def d90 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 0#6 then 1#6 else 4#6))))
theorem cube90 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f90 b5 b6 b12 b13) == d90 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact90 (x : Chip) : c90 x = d90 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube90 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use90 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c90 x = c90 y := by
  rw [fact90 x, fact90 y, e7, e30]
def d91 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube91 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f91 b5 b6 b12 b13) == d91 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact91 (x : Chip) : c91 x = d91 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube91 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use91 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c91 x = c91 y := by
  rw [fact91 x, fact91 y, e7, e30]
def d92 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 0#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube92 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f92 b5 b6 b12 b13) == d92 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact92 (x : Chip) : c92 x = d92 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube92 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use92 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c92 x = c92 y := by
  rw [fact92 x, fact92 y, e7, e30]
def d93 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 4#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 1#6 then 4#6 else 1#6))))
theorem cube93 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f93 b5 b6 b12 b13) == d93 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact93 (x : Chip) : c93 x = d93 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube93 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use93 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c93 x = c93 y := by
  rw [fact93 x, fact93 y, e7, e30]
def d94 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then 1#6 else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube94 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f94 b5 b6 b12 b13) == d94 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact94 (x : Chip) : c94 x = d94 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube94 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use94 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c94 x = c94 y := by
  rw [fact94 x, fact94 y, e7, e30]
def d95 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 4#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 5#6)) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if (258#64).getLsbD a0.toNat then 3#6 else 2#6)))
theorem cube95 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f95 b5 b6 b12 b13) == d95 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact95 (x : Chip) : c95 x = d95 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube95 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use95 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c95 x = c95 y := by
  rw [fact95 x, fact95 y, e7, e30]
def d96 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (258#64).getLsbD a0.toNat then 3#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if (258#64).getLsbD a0.toNat then 5#6 else 2#6)))
theorem cube96 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f96 b5 b6 b12 b13) == d96 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact96 (x : Chip) : c96 x = d96 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube96 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use96 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c96 x = c96 y := by
  rw [fact96 x, fact96 y, e7, e30]
def d97 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 5#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 3#6)) else (if a1 == 1#6 then (if (258#64).getLsbD a0.toNat then 3#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube97 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f97 b5 b6 b12 b13) == d97 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact97 (x : Chip) : c97 x = d97 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube97 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use97 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c97 x = c97 y := by
  rw [fact97 x, fact97 y, e7, e30]
def d98 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if (258#64).getLsbD a0.toNat then 5#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 6#6)) else (if a1 == 1#6 then (if (258#64).getLsbD a0.toNat then 3#6 else (if (37#64).getLsbD a0.toNat then 2#6 else 4#6)) else (if (259#64).getLsbD a0.toNat then 0#6 else 1#6)))
theorem cube98 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f98 b5 b6 b12 b13) == d98 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact98 (x : Chip) : c98 x = d98 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube98 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use98 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c98 x = c98 y := by
  rw [fact98 x, fact98 y, e7, e30]
def d99 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 1#6 then 3#6 else 0#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 4#6 else 1#6))))
theorem cube99 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f99 b5 b6 b12 b13) == d99 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact99 (x : Chip) : c99 x = d99 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube99 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use99 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c99 x = c99 y := by
  rw [fact99 x, fact99 y, e7, e30]
def d100 (a0 a1 : Value) : Value := (if a1 == 2#6 then (if a0 == 0#6 then 2#6 else (if (36#64).getLsbD a0.toNat then 3#6 else (if (258#64).getLsbD a0.toNat then 1#6 else 4#6))) else (if a1 == 0#6 then (if (259#64).getLsbD a0.toNat then 0#6 else 1#6) else (if a0 == 0#6 then 2#6 else 3#6)))
theorem cube100 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f100 b5 b6 b12 b13) == d100 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact100 (x : Chip) : c100 x = d100 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube100 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use100 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c100 x = c100 y := by
  rw [fact100 x, fact100 y, e7, e30]
def d101 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 3#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube101 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f101 b5 b6 b12 b13) == d101 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact101 (x : Chip) : c101 x = d101 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube101 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use101 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c101 x = c101 y := by
  rw [fact101 x, fact101 y, e7, e30]
def d102 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else (if a1 == 0#6 then 1#6 else 0#6)))))
theorem cube102 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f102 b5 b6 b12 b13) == d102 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact102 (x : Chip) : c102 x = d102 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube102 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use102 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c102 x = c102 y := by
  rw [fact102 x, fact102 y, e7, e30]
def d103 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else 1#6))))
theorem cube103 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f103 b5 b6 b12 b13) == d103 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact103 (x : Chip) : c103 x = d103 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube103 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use103 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c103 x = c103 y := by
  rw [fact103 x, fact103 y, e7, e30]
def d104 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 2#6 else 1#6))))
theorem cube104 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f104 b5 b6 b12 b13) == d104 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact104 (x : Chip) : c104 x = d104 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube104 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use104 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c104 x = c104 y := by
  rw [fact104 x, fact104 y, e7, e30]
def d105 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 0#6 then 0#6 else 3#6) else (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 1#6)))))
theorem cube105 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f105 b5 b6 b12 b13) == d105 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact105 (x : Chip) : c105 x = d105 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube105 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use105 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c105 x = c105 y := by
  rw [fact105 x, fact105 y, e7, e30]
def d106 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 5#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 4#6 else 1#6)))))
theorem cube106 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f106 b5 b6 b12 b13) == d106 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact106 (x : Chip) : c106 x = d106 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube106 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use106 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c106 x = c106 y := by
  rw [fact106 x, fact106 y, e7, e30]
def d107 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 1#6 then 3#6 else 0#6) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 5#6 else 1#6)))))
theorem cube107 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f107 b5 b6 b12 b13) == d107 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact107 (x : Chip) : c107 x = d107 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube107 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use107 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c107 x = c107 y := by
  rw [fact107 x, fact107 y, e7, e30]
def d108 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 1#6 then 3#6 else (if a1 == 2#6 then 1#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 5#6 else 1#6))))
theorem cube108 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f108 b5 b6 b12 b13) == d108 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact108 (x : Chip) : c108 x = d108 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube108 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use108 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c108 x = c108 y := by
  rw [fact108 x, fact108 y, e7, e30]
def d109 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 1#6 then 3#6 else (if a1 == 2#6 then 2#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 5#6 else 1#6)))))
theorem cube109 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f109 b5 b6 b12 b13) == d109 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact109 (x : Chip) : c109 x = d109 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube109 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use109 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c109 x = c109 y := by
  rw [fact109 x, fact109 y, e7, e30]
def d110 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 5#6 else (if a1 == 0#6 then 1#6 else 0#6)))))
theorem cube110 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f110 b5 b6 b12 b13) == d110 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact110 (x : Chip) : c110 x = d110 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube110 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use110 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c110 x = c110 y := by
  rw [fact110 x, fact110 y, e7, e30]
def d111 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 5#6 else 1#6))))
theorem cube111 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f111 b5 b6 b12 b13) == d111 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact111 (x : Chip) : c111 x = d111 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube111 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use111 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c111 x = c111 y := by
  rw [fact111 x, fact111 y, e7, e30]
def d112 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 5#6 else (if a1 == 2#6 then 2#6 else 1#6)))))
theorem cube112 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f112 b5 b6 b12 b13) == d112 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact112 (x : Chip) : c112 x = d112 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube112 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use112 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c112 x = c112 y := by
  rw [fact112 x, fact112 y, e7, e30]
def d113 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 1#6 then 5#6 else (if a1 == 2#6 then 4#6 else 1#6)))))
theorem cube113 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f113 b5 b6 b12 b13) == d113 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact113 (x : Chip) : c113 x = d113 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube113 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use113 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c113 x = c113 y := by
  rw [fact113 x, fact113 y, e7, e30]
def d114 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 0#6 then 1#6 else 5#6))))
theorem cube114 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f114 b5 b6 b12 b13) == d114 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact114 (x : Chip) : c114 x = d114 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube114 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use114 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c114 x = c114 y := by
  rw [fact114 x, fact114 y, e7, e30]
def d115 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 5#6 else 1#6)))))
theorem cube115 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f115 b5 b6 b12 b13) == d115 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact115 (x : Chip) : c115 x = d115 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube115 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use115 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c115 x = c115 y := by
  rw [fact115 x, fact115 y, e7, e30]
def d116 (a0 a1 : Value) : Value := (if a0 == 0#6 then (if a1 == 0#6 then 0#6 else 2#6) else (if (258#64).getLsbD a0.toNat then (if a1 == 2#6 then 6#6 else (if a1 == 1#6 then 3#6 else 0#6)) else (if (36#64).getLsbD a0.toNat then (if a1 == 0#6 then 1#6 else 4#6) else (if a1 == 2#6 then 7#6 else (if a1 == 1#6 then 5#6 else 1#6)))))
theorem cube116 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b12 => both fun b13 => (f116 b5 b6 b12 b13) == d116 (f7 b0 b5 b6 b9 b10) (f30 b12 b13)) = true := by decide +kernel
theorem fact116 (x : Chip) : c116 x = d116 (c7 x) (c30 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every (every cube116 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 12)) (x.getLsbD 13))
theorem use116 (x y : Chip) (e7 : c7 x = c7 y) (e30 : c30 x = c30 y) : c116 x = c116 y := by
  rw [fact116 x, fact116 y, e7, e30]
def d118 (a0 a1 : Value) : Value := (if (259#64).getLsbD a0.toNat then (if a1 == 1#6 then 2#6 else 0#6) else 1#6)
theorem cube118 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b14 => (f118 b6 b14) == d118 (f7 b0 b5 b6 b9 b10) (f117 b6 b14)) = true := by decide +kernel
theorem fact118 (x : Chip) : c118 x = d118 (c7 x) (c117 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every cube118 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 14))
theorem use118 (x y : Chip) (e7 : c7 x = c7 y) (e117 : c117 x = c117 y) : c118 x = c118 y := by
  rw [fact118 x, fact118 y, e7, e117]
def d119 (a0 a1 : Value) : Value := (if a1 == 1#6 then (if (259#64).getLsbD a0.toNat then 2#6 else 1#6) else (if a1 == 2#6 then 3#6 else 0#6))
theorem cube119 : (both fun b0 => both fun b5 => both fun b6 => both fun b9 => both fun b10 => both fun b14 => (f119 b6 b14) == d119 (f7 b0 b5 b6 b9 b10) (f117 b6 b14)) = true := by decide +kernel
theorem fact119 (x : Chip) : c119 x = d119 (c7 x) (c117 x) :=
  beq_iff_eq.mp (every (every (every (every (every (every cube119 (x.getLsbD 0)) (x.getLsbD 5)) (x.getLsbD 6)) (x.getLsbD 9)) (x.getLsbD 10)) (x.getLsbD 14))
theorem use119 (x y : Chip) (e7 : c7 x = c7 y) (e117 : c117 x = c117 y) : c119 x = c119 y := by
  rw [fact119 x, fact119 y, e7, e117]
def archive : List Column := [c0, c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12, c13, c14, c15, c16, c17, c18, c19, c20, c21, c22, c23, c24, c25, c26, c27, c28, c29, c30, c31, c32, c33, c34, c35, c36, c37, c38, c39, c40, c41, c42, c43, c44, c45, c46, c47, c48, c49, c50, c51, c52, c53, c54, c55, c56, c57, c58, c59, c60, c61, c62, c63, c64, c65, c66, c67, c68, c69, c70, c71, c72, c73, c74, c75, c76, c77, c78, c79, c80, c81, c82, c83, c84, c85, c86, c87, c88, c89, c90, c91, c92, c93, c94, c95, c96, c97, c98, c99, c100, c101, c102, c103, c104, c105, c106, c107, c108, c109, c110, c111, c112, c113, c114, c115, c116, c117, c118, c119]
def panel : List Nat := [3, 7, 8, 11, 27, 28, 30, 117]
def keys : List Pair := [(96, 97), (1024, 1025), (64, 320), (0, 16), (6, 8), (64, 16448), (4160, 6208), (8192, 12288)]
theorem legal : panel.all (fun i => i < archive.length) = true := by decide +kernel
theorem hit : served archive keys = true := by decide +kernel
theorem lower : clean archive keys = true := by decide +kernel
theorem reading : panel.map (index archive) = [c3, c7, c8, c11, c27, c28, c30, c117] := rfl
theorem earlier (x y : Chip) (e : same (panel.map (index archive)) x y = true) :
    same archive x y = true := by
  rw [reading] at e
  simp only [same,archive,List.all_cons,List.all_nil, Bool.and_true, Bool.and_eq_true, beq_iff_eq] at e ⊢
  obtain ⟨e3, e7, e8, e11, e27, e28, e30, e117⟩ := e
  exact ⟨use0 x y,
    use1 x y e7,
    use2 x y e3 e7,
    e3,
    use4 x y e3 e7,
    use5 x y e7,
    use6 x y e7 e8,
    e7,
    e8,
    use9 x y e7 e11,
    use10 x y e11,
    e11,
    use12 x y e7 e11,
    use13 x y e7 e11,
    use14 x y e7 e11,
    use15 x y e7 e11,
    use16 x y e7 e11,
    use17 x y e7 e30,
    use18 x y e7 e30,
    use19 x y e7 e30,
    use20 x y e7 e30,
    use21 x y e7 e30,
    use22 x y e7 e30,
    use23 x y e7 e30,
    use24 x y e7 e30,
    use25 x y e7 e30,
    use26 x y e7 e30,
    e27,
    e28,
    use29 x y e7 e8 e27 e28 e30,
    e30,
    use31 x y e7 e30,
    use32 x y e7 e30,
    use33 x y e7 e30,
    use34 x y e7 e30,
    use35 x y e7 e30,
    use36 x y e7 e30,
    use37 x y e7 e30,
    use38 x y e7 e30,
    use39 x y e7 e30,
    use40 x y e7 e30,
    use41 x y e7 e30,
    use42 x y e7 e30,
    use43 x y e7 e30,
    use44 x y e7 e30,
    use45 x y e7 e30,
    use46 x y e7 e30,
    use47 x y e7 e30,
    use48 x y e7 e30,
    use49 x y e7 e30,
    use50 x y e7 e30,
    use51 x y e7 e30,
    use52 x y e7 e30,
    use53 x y e7 e30,
    use54 x y e7 e30,
    use55 x y e7 e30,
    use56 x y e7 e30,
    use57 x y e7 e30,
    use58 x y e7 e30,
    use59 x y e7 e30,
    use60 x y e7 e30,
    use61 x y e7 e30,
    use62 x y e7 e30,
    use63 x y e7 e30,
    use64 x y e7 e30,
    use65 x y e7 e30,
    use66 x y e7 e30,
    use67 x y e7 e30,
    use68 x y e7 e30,
    use69 x y e7 e30,
    use70 x y e7 e30,
    use71 x y e7 e30,
    use72 x y e7 e30,
    use73 x y e7 e30,
    use74 x y e7 e30,
    use75 x y e7 e30,
    use76 x y e7 e30,
    use77 x y e7 e30,
    use78 x y e7 e30,
    use79 x y e7 e30,
    use80 x y e7 e30,
    use81 x y e7 e30,
    use82 x y e7 e30,
    use83 x y e7 e30,
    use84 x y e7 e30,
    use85 x y e7 e30,
    use86 x y e7 e30,
    use87 x y e7 e30,
    use88 x y e7 e30,
    use89 x y e7 e30,
    use90 x y e7 e30,
    use91 x y e7 e30,
    use92 x y e7 e30,
    use93 x y e7 e30,
    use94 x y e7 e30,
    use95 x y e7 e30,
    use96 x y e7 e30,
    use97 x y e7 e30,
    use98 x y e7 e30,
    use99 x y e7 e30,
    use100 x y e7 e30,
    use101 x y e7 e30,
    use102 x y e7 e30,
    use103 x y e7 e30,
    use104 x y e7 e30,
    use105 x y e7 e30,
    use106 x y e7 e30,
    use107 x y e7 e30,
    use108 x y e7 e30,
    use109 x y e7 e30,
    use110 x y e7 e30,
    use111 x y e7 e30,
    use112 x y e7 e30,
    use113 x y e7 e30,
    use114 x y e7 e30,
    use115 x y e7 e30,
    use116 x y e7 e30,
    e117,
    use118 x y e7 e117,
    use119 x y e7 e117⟩
theorem result : Minimal archive panel ∧ panel.length = 8 :=
  ⟨optimal legal earlier hit lower rfl,rfl⟩
#print axioms lower
#print axioms earlier
#print axioms result
end TableStreamNs
