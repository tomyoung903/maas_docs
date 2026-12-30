"""Make a standalone Lean check from frozen predictions and observed intervals."""
from pathlib import Path
from fractions import Fraction
import json,sys
p=Path(__file__).resolve().parent
def make(obs,graphs):
    out=['''import Std
/-!
This file is a score check only. The model is evaluated before these observations
are loaded. Each trial here records the two propagation endpoints we need,
namely the total duration and the inter-kernel gap, in nanoseconds.
-/
namespace SplitGap
abbrev Trials := List (Nat × Nat)
def delta (x y : Nat) := x-y + (y-x)
def least (xs : Trials) (pred n d : Nat) : Prop :=
  (∀ p ∈ xs, n * p.1 ≤ d * delta (pred+p.2) p.1) ∧
    ∃ p ∈ xs, n * p.1 = d * delta (pred+p.2) p.1

instance (xs : Trials) (p n d : Nat) : Decidable (least xs p n d) := by
  unfold least
  infer_instance
''']
    for x in obs:
        t=x['t']
        [m]=[r['ns']for r in graphs if r['case']==x['case'] and r['mode']=='stream']
        trials=[]
        for a,b,c,d in x['trials']:
            assert int(d)==d and int(b)==b and d==a+b+c and 0<b<d
            trials.append((int(d),int(b)))
        assert len(trials)==21
        error=min(Fraction(abs(m+b-d),d)for d,b in trials)
        n,q=error.numerator,error.denominator
        out.append(f'def t{t} : Trials := [{", ".join(f"({d},{b})" for d,b in trials)}]\n'
                   f'theorem gap{t} : least t{t} {m} {n} {q} := by decide\n#print axioms gap{t}\n')
    out.append('''
theorem endpoints :
    (∀ a ∈ t144, 9663 ≤ a.1) ∧ (∀ b ∈ t528, b.1 ≤ 31073) ∧
    (∃ a ∈ t144, a.1 = 9663) ∧ (∃ b ∈ t528, b.1 = 31073) := by decide

/-- Write two extra delays as x/d and y/d ns in common units.
Adding a larger delay at 528 than at 144 cannot give simultaneous
relative error below 7212 / 40736. The crossed inequalities concern
underprediction on the left and overprediction on the right. -/
theorem monotone (a b : Nat × Nat) (ha : a ∈ t144) (hb : b ∈ t528)
    (d x y : Nat) (_hd : 0 < d) (step : x ≤ y) :
    40736 * (4914*d + x) + 7212 * (a.1*d) ≤ 40736 * (a.1*d) ∨
    40736 * (b.1*d) + 7212 * (b.1*d) ≤ 40736 * (33536*d + y) := by
  have l := Nat.mul_le_mul_right d (endpoints.1 a ha)
  have h := Nat.mul_le_mul_right d (endpoints.2.1 b hb)
  omega

#print axioms endpoints
#print axioms monotone
end SplitGap
''')
    return '\n'.join(out)
if __name__=='__main__':
    root=Path(sys.argv[1])
    text=make(json.loads((root/'observations.json').read_bytes()),json.loads((root/'graphs.json').read_bytes()))
    if len(sys.argv)==3 and sys.argv[2]=='--check':assert text==(root/'SplitGap.lean').read_text()
    else:(root/'SplitGap.lean').write_text(text)
