import PrimaryFit
import DiagnosticFit
namespace Mixtures.AllInputs
theorem fixed_full :
    report (PrimaryFit.fixed_full ++ DiagnosticFit.fixed_full) 126
      (rejects PrimaryFit.fixed_full + rejects DiagnosticFit.fixed_full) := by
  have p := PrimaryFit.passed_fixed_full
  have d := DiagnosticFit.passed_fixed_full
  rw [p.2.1,d.2.1]
  exact join p d
#print axioms fixed_full

theorem fixed_center :
    report (PrimaryFit.fixed_center ++ DiagnosticFit.fixed_center) 126
      (rejects PrimaryFit.fixed_center + rejects DiagnosticFit.fixed_center) := by
  have p := PrimaryFit.passed_fixed_center
  have d := DiagnosticFit.passed_fixed_center
  rw [p.2.1,d.2.1]
  exact join p d
#print axioms fixed_center

theorem wide_full :
    report (PrimaryFit.wide_full ++ DiagnosticFit.wide_full) 126
      (rejects PrimaryFit.wide_full + rejects DiagnosticFit.wide_full) := by
  have p := PrimaryFit.passed_wide_full
  have d := DiagnosticFit.passed_wide_full
  rw [p.2.1,d.2.1]
  exact join p d
#print axioms wide_full

theorem wide_center :
    report (PrimaryFit.wide_center ++ DiagnosticFit.wide_center) 126
      (rejects PrimaryFit.wide_center + rejects DiagnosticFit.wide_center) := by
  have p := PrimaryFit.passed_wide_center
  have d := DiagnosticFit.passed_wide_center
  rw [p.2.1,d.2.1]
  exact join p d
#print axioms wide_center
end Mixtures.AllInputs
