"""Strip one synthetic virtual instruction run to a portable memory request stream.

Each little-endian record is (grant index, issue, service end, expected
completion, packet count), then one uint32 per packet. Low two bits are the
size/type, the next eight are a word-write mask, the rest a dense packet
identity in order of first appearance. There are no device addresses or
measured durations. Completion is a check field, never a prediction input.
"""
from pathlib import Path
import gzip,struct,sys,hashlib,os,itertools
from collections import Counter
from mla_grid import F,shape
from mla_cache_check import parse
from mla_victim import words,C

CASE='16,8192,0,0'
def encode(directory):
    B,t,z,salt=map(int,CASE.split(','))
    src=directory/(CASE+'.txt')
    tr=directory/(CASE+'.cache')
    ops,cost=parse(src,F/'0.cost')
    _,seq,tab,_,__,___,____,P,K=shape(B,t,salt)
    verify=words(tr,src,B,t,z,salt)
    hdr,info=next(verify)
    assert hdr[:3]==(442119,217579,1107811)and info[0]==600023
    out=bytearray(32)
    ident={}
    count=groups=0
    hist=Counter()
    with tr.open('rb') as js:
        next(js);next(js)
        for event,line in enumerate(js):
            a=line.split(maxsplit=11)
            if a[9]==b'0':continue
            pc=int(a[1]);op=ops[pc];w=cost[pc][2]
            tick,due,_,sz,end=map(int,a[6:11])
            assert 0<=tick<end<=due<=hdr[0]
            raw=list(map(int,a[11].split()))
            qs={}
            if op=='Aglobal':
                assert w==4 and set(raw)=={seq}
                qs[1]=0
            else:
                if op=='Acopy':raw=[u for u,b in zip(raw[::3],raw[2::3])if b]
                for address in raw:
                    if op=='Acopy' and w==4:
                        for page in (address,address+4*P):
                            key=4*((page-tab)//32)+2
                            qs[key]=0
                    else:
                        key=4*(address//32)+(3 if op in ('Tget','Tput') else 0)
                        mask=sum(1<<((j//4)%8)for j in range(address,address+w,4)) if op in ('Tput','Astore') else 0
                        qs[key]=qs.get(key,0)|mask
            assert qs
            out+=struct.pack('<5I',event,tick,end,due,len(qs))
            groups+=1
            for k,mask in qs.items():
                n=(512,64,256,512)[k%4]
                assert 0<=mask<=255 and next(verify)==(event,k,n,bool(mask))
                alias=ident.setdefault(k,len(ident)+1)
                assert alias<2**22
                out+=struct.pack('<I',(alias<<10)|(mask<<2)|(k%4))
                hist[k%4]+=1
                count+=1
    assert next(verify,None)is None and count==info[0]and event+1==hdr[2]
    struct.pack_into('<4s7I',out,0,b'MLA1',C,groups,count,len(ident),hdr[2],hdr[0],hdr[1])
    return out,hist
if __name__=='__main__':
    payload,hist=encode(Path(sys.argv[1]))
    data=gzip.compress(bytes(payload),compresslevel=9,mtime=0)
    Path(sys.argv[2]).write_bytes(data)
    print('header',struct.unpack('<4s7I',payload[:32]),'classes',hist)
    print('raw',len(payload),hashlib.sha256(payload).hexdigest())
    print('transport',len(data),hashlib.sha256(data).hexdigest())
