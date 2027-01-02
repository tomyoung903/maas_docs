import {ALL,positions,run,mask,plans,modes,validate,compare,matrix,retained,combined,equal,nearest} from './engine.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
function read(file,expected){
  const b=readFileSync(new URL('./'+file+'.json',import.meta.url))
  assert.equal(createHash('sha256').update(b).digest('hex'),expected)
  return JSON.parse(b)
}
const doc=read('ticks','a0e6f1bb382fe72ac7511198b909ed5fe89fe5b8165e8560c2edafcfa721972f')
const reference=read('conditions','d13d54a09864d1f070bb7287340d32715fde1e1b14f1b12328513d8d4386d454')
const limits=read('frontiers','21d8db97738d9cf2540c3076de7fe264205c8688c442ae7a89048e9779fe69fd')
const v=validate(doc.values)
assert.deepEqual(run(plans.joint),[0,10])
function each(work){
  for(let p=0;p<24;p++)for(let q=p+1;q<24;q++)work(p,q)
}
let slots=0,witness=0,distinct=0
function check(m,mode,noise,evidence){
  const x=matrix(v,m,mode,noise)
  for(const r of evidence??[]){assert.equal(x.grid[r.p][r.q],!!r.block)}
  each((p,q)=>{
    const z=compare(v,p,q,m,mode,noise,true)
    assert.equal(z.separate,x.grid[p][q])
    assert.equal(z.separate,compare(v,q,p,m,mode,noise))
    if(z.separate){
      distinct++
      assert.equal(z.cases.length,modes[mode].length**2)
      for(const {left,right}of z.cases)for(const a of [left,right]){
        if(a.flat)assert(a.x>a.e)
        else assert(a.low[0]*a.high[1]>a.high[0]*a.low[1])
      }
    }else{
      witness++
      const [s,t]=z.frequency
      assert(Math.min(s,t)>=1800&&Math.max(s,t)<=2400)
      assert.equal(z.rows.length,positions(m).length)
      for(const {k,a,b,obs}of z.rows){
        const c=z.offset[Math.floor(k/12)]
        assert(Math.abs(a-(v[p][z.i][k]*250/s-c))<1e-7)
        assert(Math.abs(b-(v[q][z.j][k]*250/t+c))<1e-7)
        assert(Math.abs(a-obs)<=noise+1e-7&&Math.abs(b-obs)<=noise+1e-7)
        slots++
      }
    }
  })
  return x
}
for(const mode in modes){
  const mean=mode==='mean',rows=mean?reference.average:reference.robust
  const base=check(ALL,mode,32,rows)
  assert.equal(base.n,mean?209:207)
  for(const m of [plans[mode],plans.joint])assert.deepEqual(check(m,mode,32,rows),base)
  assert.equal(check(0,mode,32).n,0)
  for(const e of [0,8,16,64,128]){
    const left=check(ALL,mode,e)
    assert(e<32?left.n>=base.n:left.n<=base.n)
  }
  if(mean)continue
  const {wins,losses}=limits[mode]
  const available=combined(limits,mode)
  assert.equal(available.filter(z=>positions(z).length===5).length,mode==='seeds'?16:14)
  assert.deepEqual(wins.filter(z=>positions(z).length===4),reference.minimal)
  for(const {mask:m,p,q} of losses){
    assert(base.grid[p][q]&&!compare(v,p,q,m,mode))
    for(const i of positions(ALL^m))assert(retained(m|1<<i,losses))
  }
  for(const m of wins){
    assert.equal(matrix(v,m,mode).n,base.n)
    assert(retained(m,losses))
    for(const i of positions(m))assert(!retained(m^1<<i,losses))
  }
  for(const m of [0,mask([12,13]),mask([12,20]),...losses.map(r=>r.mask)]){
    const a=nearest(m,wins)
    assert(retained(m|a,losses))
    assert(!wins.some(t=>positions(t&~m).length<positions(a).length))
  }
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
    const m=(2**i-1)+4096*(2**j-1)
    const z=j>=6||j>=5&&i>=3
    assert.equal(z,wins.some(t=>equal(m,t)))
    assert.equal(z,retained(m,losses))
    assert.equal(z,matrix(v,m,mode).n===base.n)
    assert.equal(equal(m,plans.mean),j>=10)
  }
}
const copy=structuredClone(v)
copy[0][0][1]++
assert.throws(()=>validate(copy))
console.log('Verified',distinct,'separations,',witness,'common traces,',slots,'reading pairs, both variable orders and every minimal set.')
