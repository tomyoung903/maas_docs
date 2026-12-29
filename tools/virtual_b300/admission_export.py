"""Export only the checked interior timestamps, public probe code and CPU replay."""
from joint_export import VB, WEB, sha, bundle
from pathlib import Path
import json,sys,os
import admission
def make():
    os.chdir(VB)
    files={}
    for k in ('probes.cu','wave_records.py','admission_witness.py','replay_admission.py',
              'validation/admission/markers.json','step/lean-toolchain'):
        files[k]=(VB/k).read_bytes()
    files['pulse.sass']=(VB/'validation/admission/pulse.sass').read_bytes()
    files['lean-toolchain']=files['step/lean-toolchain']
    files['README.md']=(VB/'step/ADMISSION.md').read_bytes()
    helper=(VB/'admission.py').read_text()
    files['admission.py']=(helper[:helper.index('def extract()')]+helper[helper.index('def per('):helper.index('if __name__')]).encode()
    for name in 'Arbiter Blackwell Decode Control Admission AdmissionWitness Marker WaveFit WaveRecords AdmissionRun'.split():
        k='step/'+name+'.lean'
        files[k]=(VB/k).read_bytes()
    assert not any(s in payload for s in [b'sorry',b'native_decide',b'unsafeCast',b'axiom ']for k,payload in files.items()if k.endswith('.lean'))
    data=files['validation/admission/markers.json']
    assert json.loads(data)==admission.extract()
    (WEB/'admission-data.json').write_bytes(data)
    print('markers',sha(data))
    bundle('admission-replay.zip',files)
if __name__=='__main__':make()
