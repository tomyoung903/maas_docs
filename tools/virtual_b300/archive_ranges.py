import hashlib, re,sys,zipfile,os,struct,json,shutil
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(x):return(json.dumps(x,sort_keys=True,separators=(',',':'))+'\n').encode()
def parts(source,dest):
    z=source.read_bytes()
    digest=sha(z)
    assert digest=='b55108c8ec6a60d23d02459ededd0bf3dc8b0d7a04c9298cf901dd880ef007a7'
    result={}
    with zipfile.ZipFile(source)as kit:
        assert kit.testzip()is None
        for f in kit.infolist():
            name=f.filename
            assert name==Path(name).name and '..'not in name
            b=kit.read(name)
            assert name in ("pipeline.wasm",) or b.decode("utf8").encode()==b
            if not re.fullmatch(r'(?:decode-[a-f0-9]|rank-[0-9]{4}|attention-programs)\.json',name):continue
            i=f.header_offset
            assert z[i:i+4]==b'PK\x03\x04'and f.compress_type==zipfile.ZIP_DEFLATED and f.flag_bits==0
            n,m=struct.unpack_from('<HH',z,i+26)
            assert n==len(name) and z[i+30:i+30+n].decode()==name
            j=i+30+n+m
            buf=z[j:j+f.compress_size]
            import zlib
            assert zlib.decompress(buf,-15)==b
            result[name[:-5]]=[j,len(buf),len(b),sha(buf),sha(b)]
    assert len(result)==29
    dst=dest/('archive-6052-'+digest[:16]+'.zip')
    dest.mkdir(parents=True,exist_ok=True)
    if not dst.is_file():shutil.copyfile(source,dst)
    assert sha(dst.read_bytes())==digest
    print(dst,len(z),len(result),'range files, largest',max(h[1]for h in result.values()))
    return dict(bytes=len(z),parts=result,sha256=digest,filename=dst.name)
if __name__=='__main__':
    source=Path(sys.argv[1])/'archive-replay.zip'
    info=parts(source,Path(__file__).parent/'packages')
    (source.parent/'ranges.json').write_bytes(pack(info))
