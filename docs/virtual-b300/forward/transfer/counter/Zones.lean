import Certify
namespace Grain.Three
open ChoiceStudy
set_option maxHeartbeats 12000000
set_option maxRecDepth 24000

def section0 : Matrix := matrix 0 244 244 0 0 24 0 0 0
def section1 : Matrix := matrix 0 1308 1404 (-8) 0 556 (-40) (-32) 0
def section2 : Matrix := matrix 0 576 592 (-468) 0 16 (-484) (-16) 0
def section3 : Matrix := matrix 0 552 552 (-552) 0 0 (-552) 0 0
def section4 : Matrix := matrix 0 0 0 0 0 0 0 0 0
def section5 : Matrix := matrix 0 0 24 0 0 24 (-24) (-24) 0
def section6 : Matrix := matrix 0 576 592 (-244) 0 16 (-244) 0 0
def section7 : Matrix := matrix 0 1308 1404 0 0 528 0 0 0
def section8 : Matrix := matrix 0 376 932 (-308) 0 556 (-844) (-536) 0
def section9 : Matrix := matrix 0 1308 1404 0 0 556 0 0 0
def section10 : Matrix := matrix 0 1308 1404 0 0 508 0 0 0
def section11 : Matrix := matrix 0 376 932 (-308) 0 556 (-844) (-528) 0
def section12 : Matrix := matrix 0 1308 1404 0 0 556 (-24) (-16) 0
def section13 : Matrix := matrix 0 244 244 (-244) 0 0 (-244) 0 0
def section14 : Matrix := matrix 0 8 40 0 0 32 (-24) (-24) 0
def section15 : Matrix := matrix 0 1308 1404 (-16) 0 556 (-112) (-48) 0
def section16 : Matrix := matrix 0 340 372 (-244) 0 32 (-244) 0 0
def section17 : Matrix := matrix 0 464 496 (-352) 0 32 (-384) (-32) 0
def section18 : Matrix := matrix 0 576 592 (-468) 0 16 (-484) 0 0
def section19 : Matrix := matrix 0 552 552 0 0 0 0 0 0
def section20 : Matrix := matrix 0 576 592 0 0 32 0 0 0
def section21 : Matrix := matrix 0 1308 1404 0 0 192 0 0 0
def section22 : Matrix := matrix 0 376 932 (-236) 0 556 (-560) (-324) 0
def section23 : Matrix := matrix 0 576 932 0 0 556 0 0 0
def section24 : Matrix := matrix 0 1308 1404 (-16) 0 96 (-112) (-64) 0
def section25 : Matrix := matrix 0 688 748 (-688) 0 60 (-748) (-60) 0
def section26 : Matrix := matrix 0 376 560 0 0 324 0 0 0
def section27 : Matrix := matrix 0 576 648 (-464) 0 96 (-484) 0 0
def section28 : Matrix := matrix 0 688 932 (-236) 0 556 (-720) (-60) 0
def section29 : Matrix := matrix 0 1308 1404 (-808) 0 96 (-892) (-64) 0

def box40 := starts section26
def box41 := starts section27
def box42 := starts section28
def box43 := starts section29
def box30 : Matrix := matrix 4000 4000 4000 4000 (-108) 152 4000 (-404) (-108)
def box31 : Matrix := matrix 0 260 744 (-348) (-108) 188 (-672) (-412) (-108)
def box32 : Matrix := matrix 0 187 260 (-292) (-108) 144 (-365) (-388) (-108)
def box33 : Matrix := matrix 0 187 260 (-316) (-129) 144 (-404) (-368) (-129)
def box20 : Matrix := matrix 6000 6000 6000 6000 (-36) 224 6000 (-332) (-36)
def box21 : Matrix := matrix 0 260 844 (-348) (-88) 260 (-672) (-412) (-36)
def box22 : Matrix := matrix 0 260 260 (-292) (-36) 144 (-292) (-316) (-36)
def box23 : Matrix := matrix 0 260 260 (-316) (-36) 144 (-332) (-296) (-36)
def box10 : Matrix := matrix 8000 8000 8000 8000 0 260 8000 (-296) 0
def box11 : Matrix := matrix 0 496 8000 (-116) 0 260 8000 68 0
def box12 : Matrix := matrix 0 260 1008 (-316) 0 324 (-488) 164 0
def box00 : Matrix := matrix 10000 10000 10000 10000 0 10000 10000 10000 0
def box01 : Matrix := matrix 0 10000 10000 10000 10000 10000 10000 10000 0
def box02 : Matrix := matrix 0 10000 10000 10000 0 10000 10000 10000 10000

theorem box00Safe : safe 0 box00 :=
  terminal .slow .scalar (by decide) (by decide +kernel) (by decide +kernel)

theorem box01Safe : safe 0 box01 :=
  terminal .old .scalar (by decide) (by decide +kernel) (by decide +kernel)

theorem box02Safe : safe 0 box02 :=
  terminal .old .slow (by decide) (by decide +kernel) (by decide +kernel)

end Grain.Three
