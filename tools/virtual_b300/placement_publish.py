"""Publish the small placement replay and its two separately loaded JSON inputs."""
from hashlib import sha256
from pathlib import Path
import json,sys,zipfile
source=Path(sys.argv[1])
web=Path(__file__).resolve().parents[2]/'docs/virtual-b300'
archive=source/'placement-replay.zip'
h=lambda b:sha256(b).hexdigest()
expected='242598d4fb69bd3fe2bf86c79b8203fe1f52d0905c35b7913b918c61b1ab99f5'
assert h(archive.read_bytes())==expected
with zipfile.ZipFile(archive)as z:
    assert z.testzip()is None and len(z.namelist())==31
    for key in ('SHA256.json','validation/SHA256.json'):
        assert all(h(z.read(f))==v for f,v in json.loads(z.read(key)).items())
    (web/'placement-input.json').write_bytes(z.read('frozen/domains1/observed.json'))
    (web/'placement-checks.json').write_bytes(z.read('validation/domains1/records.json'))
    for name in ('Domains','GroupTest','Placement','QueryTest','SlotReuse','Availability'):
        (web/(name+'.lean')).write_bytes(z.read('step/'+name+'.lean'))
    for name in ('predictions','coarsenings'):
        Path(__file__).with_name('placement-'+name+'.json').write_bytes(z.read('frozen/domains1/'+name+'.json'))
(web/'placement-replay.zip').write_bytes(archive.read_bytes())
print('staged inputs',expected)
