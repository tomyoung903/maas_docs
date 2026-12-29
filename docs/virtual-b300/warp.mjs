// The input is a program and operand data. This module has no network,
// measurement, clock, fitting or historical-record dependencies.
export const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
export const input=k=>({
  k,A:list(2,r=>list(k,p=>(3*r+5*p)%9+1)),
  B:list(k,p=>list(32,l=>(2*p+l)%7+1))
})
const check=(b,t)=>{if(!b)throw new Error(t)}
const fill=v=>list(32,()=>v)
const madd=(a,b,c)=>list(32,l=>(Math.imul(a[l],b[l])+c[l])>>>0)
export function reference({k,A,B}){
  return A.map(row=>list(32,l=>row.reduce((v,a,p)=>(v+Math.imul(a,B[p][l]))>>>0,0)))
}
function verify(out,xy){
  const goal=reference(xy)
  check(goal.every((row,i)=>row.every((v,l)=>v===out[i]?.[l])),'Bad product')
}
export function typed(program,xy){
  const {A,B,k}=xy,r=Array(4).fill(null),out=[null,null],frames=[]
  let loads=0,stores=0,macs=0,rd=0
  function get(i){
    check(i>=0&&i<4&&r[i]!==null,'Unreadable register '+i)
    return r[i]
  }
  for(const line of program){
    const [op,...u]=line.split(' '),[d,x,y,z]=u.map(Number)
    let value,text,note,read=[],write=d,mem=null
    switch(op){
      case 'Z':
        value=fill(0);text='CLR   R'+d
        note='Initialize all 32 lanes to zero.';break
      case 'A':
        check(x<2&&y<k,'invalid A')
        value=fill(A[x][y]);text='LDB   R'+d+', A['+x+','+y+']'
        note='All lanes read the same word from A.';loads++;rd++
        mem=['A',x,y];break
      case 'B':
        check(x<k,'invalid B')
        value=B[x].slice();text='LDV   R'+d+', B['+x+', :]'
        note='Each lane reads one word from row '+x+' of B.';loads++;rd+=4
        mem=['B',x];break
      case 'M':
        read=[x,y,z];value=madd(get(x),get(y),get(z))
        text='MAC   R'+d+', R'+x+', R'+y+', R'+z
        note='Multiply the first two inputs and add the third in each lane.';macs++;break
      case 'W':
        check(d<2,'invalid C')
        read=[x];write=null;value=get(x);out[d]=value;stores++
        text='STV   C['+d+', :], R'+x
        note='Store all 32 output words in row '+d+' of C.';mem=['C',d];break
      default: throw new Error('unknown instruction')
    }
    if(write!==null){check(write>=0&&write<4,'bad dst');r[write]=value}
    frames.push({op,text,note,read,write,mem,regs:r.slice(),out:out.slice(),value,loads,macs,rd,wr:stores*4})
  }
  verify(out,xy)
  return frames
}

const reg=s=>{
  if(s==='RZ')return 255
  const m=/^(U?)R(\d+)$/.exec(s)
  check(m&&Number(m[2])<(m[1]?63:255),'invalid register '+s)
  return Number(m[2])+(m[1]?256:0)
}
function pair(d){
  check(d%2===0&&d!==254&&d<318,'bad pair')
  return [d,d+1]
}
const key=r=>r===255?'RZ':r>=256?'UR'+(r-256):'R'+r
const scalar=(kind,tag=kind)=>({kind,tag})
const address=(buf,t=0,l=0)=>({kind:'base',buf,t,l,tag:buf+' + '+t+'·tile + '+l+'·lane'})
const vec=(kind,tag,value,i,p)=>({kind,tag,value,i,p})
export function compiled(program,xy){
  const {k,A,B}=xy
  const state=new Map([[255,vec('zero','zero',fill(0))]])
  const frames=[],out=[null,null]
  let loads=0,macs=0,rd=0,wr=0,swaps=0,done=false
  for(const text of program){
    check(!done,'after EXIT')
    const [op,d,a,b,c,tail]=text.replace(/[\[\],+]/g,' ').trim().split(/\s+/)
    let inputs=[],outputs=[],effect='',value=null,mem=null,type='setup',store=null
    const operand=r=>{check(state.has(r),'uninitialized '+key(r));return state.get(r)}
    const retrieve=s=>{const x=reg(s);inputs.push(x);return operand(x)}
    const take=s=>{
      const r=reg(s.replace(/\.64$/,'')),p=pair(r)
      inputs.push(...p)
      const lo=operand(r)
      check(operand(r+1).parent===lo,'corrupt pair')
      return lo
    }
    const emit=(x,both=false)=>{
      const dest=reg(d);check(dest!==255,'bad write')
      outputs=both?pair(dest):[dest]
      state.set(dest,x)
      if(both)state.set(dest+1,{parent:x})
      effect=key(dest)+' ← '+x.tag
      value=x.value??null
    }
    if(op==='LDC'&&a==='c'&&b==='0x0'&&c==='0x37c')emit(scalar('stack'))
    else if(op==='LDCU'&&a==='c'&&b==='0x0'&&c==='0x360')emit(scalar('width','threads per block'))
    else if(op==='LDCU.64'&&a==='c'&&b==='0x0'&&c==='0x358')emit(scalar('desc','memory descriptor'),true)
    else if(op==='LDC.64'&&a==='c'&&b==='0x0'&&['0x380','0x388','0x390'].includes(c))
      emit(address({'0x380':'A','0x388':'B','0x390':'C'}[c]),true)
    else if(op==='S2R'&&(a==='SR_TID.X'||a==='SR_CTAID.X'))emit(a==='SR_TID.X'?scalar('tid','thread index'):scalar('block','block index'))
    else if(op==='IMAD'){
      let x=retrieve(a),y=retrieve(b),z=retrieve(c)
      if(x.kind==='block'&&y.kind==='width'&&z.kind==='tid')emit(scalar('index','global thread index'))
      else{
        if(x.kind==='vec'){[x,y]=[y,x];swaps++}
        check(x.kind==='word'&&y.kind==='vec'&&x.p===y.p,'bad product')
        check(x.p===0?z.kind==='zero':z.kind==='acc'&&z.p===x.p&&z.i===x.i,'bad reduction')
        emit(vec('acc','C['+x.i+', lane] · '+(x.p+1)+' terms',madd(x.value,y.value,z.value),x.i,x.p+1))
        macs++;type='M'
      }
    }else if(op==='SHF.R.U32.HI'&&a==='RZ'&&b==='0x5'){
      check(retrieve(c).kind==='index','no tile');emit(scalar('tile','warp tile'))
    }else if(op==='LOP3.LUT'&&b==='0x1f'&&c==='RZ'&&tail==='0xc0'){
      check(retrieve(a).kind==='index','no lane');emit(scalar('lane','lane number'))
    }else if(op==='IMAD.WIDE.U32'){
      const id=retrieve(a),q=take(c),n=Number(b)
      check(q.kind==='base'&&['tile','lane'].includes(id.kind),'bad address')
      emit(address(q.buf,q.t+(id.kind==='tile'?n:0),q.l+(id.kind==='lane'?n:0)),true)
    }else if(op==='LDG.E.STRONG.SYS'&&a==='desc'){
      const h=take(b),q=take(c),off=Number(tail??0)
      check(h.kind==='desc'&&q.kind==='base','bad read')
      if(q.buf==='A'){
        check(q.t===8*k&&q.l===0&&off%4===0&&off<8*k,'bad A address')
        const i=Math.floor(off/(4*k)),p=off/4%k
        emit(vec('word','A['+i+', '+p+']',fill(A[i][p]),i,p))
        rd++;type='A';mem=['A',i,p]
      }else{
        check(q.buf==='B'&&q.t===128*k&&q.l===4&&off%128===0&&off<128*k,'bad B address')
        const p=off/128
        emit(vec('vec','B['+p+', lane]',B[p].slice(),0,p))
        rd+=4;type='B';mem=['B',p]
      }
      loads++
    }else if(op==='STG.E'&&d==='desc'){
      const x=retrieve(tail??c),h=take(a),q=take(b)
      const row=tail===undefined?0:Number(c)/128
      check(h.kind==='desc'&&q.buf==='C'&&q.t===256&&q.l===4&&x.i===row&&x.p===k&&!out[row],'bad store')
      out[row]=value=x.value;store=row;wr+=4;type='W';mem=['C',row]
      effect='C['+row+', :] ← '+key(inputs[0])
    }else if(op==='EXIT'){
      done=true;effect='Both rows have been stored.';type='end'
    }else throw new Error('Unsupported instruction '+text)
    frames.push({op:type,inst:op,text,note:effect,read:inputs,write:outputs,store,mem,value,out:out.slice(),loads,macs,rd,wr,swaps})
  }
  check(done,'missing exit');verify(out,xy);return frames
}
export function issue(frames,ld=0,mad=0){
  check([ld,mad].every(v=>Number.isInteger(v)&&v>=0),'invalid delay')
  let t=0
  const ready=new Map(),steps=[]
  for(const f of frames){
    const start=Math.max(t,...f.read.concat(f.write).map(r=>ready.get(r)??0))
    const next=start+1,extra=f.inst==='LDG.E.STRONG.SYS'?ld:f.inst==='IMAD'?mad:0
    for(const r of f.write)ready.set(r,next+extra)
    steps.push({start,wait:start-t,next})
    t=next
  }
  return {t,steps}
}

// JointThreshold.compiled_joint proves this boundary for integer delays.
export function boundary(L) {
  check(Number.isSafeInteger(L)&&L>=0,'invalid load delay')
  return Math.max(16, Math.min(18,L+4), L-2)
}
