import Std

/-!
PTX for a discriminating experiment, not a numerical calibration.
Each thread processes eight independent packed pairs. Keep the payload
observable and read the SM clock before and after the repeated region.
Always check the compiled region before predicting or running it.
-/
namespace Discriminate

def sizes := [64,192,320]
def names := List.range 8
def entry (n : Nat) : String :=
  let head := [
    s!".visible .entry pairs_{n}(.param .u64 OUT, .param .u64 DATA)",
    "{",
    ".reg .b64 %r<8>, %k, %guard;",
    ".reg .pred %abort;",
    ".reg .u64 %a, %b, %base, %ofs, %dst, %src;",
    ".reg .u32 %index, %sm;",
    "ld.param.u64 %base, [OUT];",
    "ld.param.u64 %src, [DATA];", "ld.volatile.global.b64 %k, [%src+64];",
    "mov.u32 %index, %tid.x;",
    "mov.u32 %sm, %smid;",
    "mul.wide.u32 %ofs, %index, 96;",
    "add.u64 %dst, %base, %ofs;" ]
  let init := names.map fun j => s!"ld.volatile.global.b64 %r{j}, [%src+{8*j}];"
  let gate := ["mov.b64 %guard, %k;"] ++ (names.map fun j => s!"xor.b64 %guard, %guard, %r{j};")
  let begin := ["setp.eq.b64 %abort, %guard, 0;", "@%abort ret;", "bar.sync 0;", "mov.u64 %a, %clock64;"]
  let body := (List.range n).map fun j =>
    s!"mul.rn.f32x2 %r{j%8}, %r{j%8}, %k;"
  let finish := ["mov.u64 %b, %clock64;",
    "st.global.u64 [%dst], %a;", "st.global.u64 [%dst+8], %b;",
    "st.global.u32 [%dst+16], %index;", "st.global.u32 [%dst+20], %sm;"]
  let out := names.map fun j => s!"st.global.b64 [%dst+{32+8*j}], %r{j};"
  String.intercalate "\n" (head ++ init ++ gate ++ begin ++ body ++ finish ++ out ++ ["ret;", "}"])

def file := String.intercalate "\n" ([".version 9.0",".target sm_103",".address_size 64"] ++ sizes.map entry)
end Discriminate

def main : IO Unit := IO.println Discriminate.file
