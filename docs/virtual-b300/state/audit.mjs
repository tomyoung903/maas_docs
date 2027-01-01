/** Replay measurements, clock choices and certificates without the Python runtime.
 * Run this file from the root of the distribution via node build/audit.mjs.
 * All thresholds use integer comparisons. Floating point is used for MAPE and MAE display only.
 */
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const same=assert.deepStrictEqual
const hash=f=>createHash('sha256').update(read(f)).digest('hex')
const get=f=>JSON.parse(read(f+'.json'))
const lock=get('prior'),meta=get('results/source')
same(hash('prior.json'),'d023aad3dcef2cb4f38147455735b72949678e7cd83c27e1118c4e3a209844f1')
same(meta.forecast,hash('prior.json'))
same(hash('results/activities.json'),meta.file)
for(const [k,h] of Object.entries(lock.files))same(hash(k),h,k)
const cases=get('summary/rows'),panel=get('summary/limits'),raw=get('results/activities')
const truth=get('summary/score'), all=get('inputs/scenarios')
const fromList=xs=>new Map(xs.map(x=>[x.key,x]))
const simulated=fromList(get('runs/endpoints')), other=fromList(get('js/endpoints')),prior=fromList(get('inputs/predicted'))
const dispatch=get('inputs/dispatch'),activity=get('inputs/occupancy')
const idx=n=>Array.from({length:n},(_,i)=>i)
const ranks=idx(23),keys=cases.map(r=>r.key)
const asc=(x,y)=>x-y
const unique=x=>[...new Set(x)]
const sum=x=>x.reduce((s,y)=>s+y,0)
const mean=x=>sum(x)/x.length
const median=a=>{const x=[...a].sort(asc);return (x[Math.floor(x.length/2)]+x[Math.floor((x.length-1)/2)])/2}
const triplet=a=>[Math.min(...a),median(a),Math.max(...a)]
same([simulated.size,prior.size,other.size,unique(keys).length,keys.length,meta.retained,meta.drop],[456,456,456,528,528,13,1])
same([...keys].sort(),meta.order.slice().sort())
for(const data of [raw,dispatch,activity])same(Object.keys(data).sort(),[...keys].sort())
const pattern=[0,16,32,40,48,56,64,72,88,104,144,320,1001,1002].map(v=>[0,v])
for(const m of [32,48,64])for(const f of [m,-m,500+m])pattern.push([f,m])
const codes=pattern.map(([prior,current],i)=>{
  const n=current>1000?0:current*4096, first=i<14?0:n
  const shared=first*[1,0,0.5][(i+1)%3]
  return {prior,current,first,last:n,volume:n+first,union:n+first-shared,shared}
})
same(all,codes)
const modes=['local','stream','hot','cold']
const variants={union:'union',volume:'volume',last:'last',copies:'copies',reads:'reads',both:'union',defer:'union'}
const changed=c=>{
  const s=simulated.get(c.key).sim
  same(s,other.get(c.key).sim)
  const p={}
  for(const m of modes)p[m]=Array(23).fill(s[m].ns)
  for(const [m,j]of Object.entries(variants)){
    const [a,b]=m===j?['hot','cold']:[m+'Hot',m+'Cold']
    p[m]=c.live[j].map(on=>s[on?a:b].ns)
  }
  return p
}
let checked=0,retained=0
for(const [i,x]of cases.entries()){
  const {op,t,d,key}=x
  const a=dispatch[key],r=Math.ceil(a.rd/128),w=Math.ceil(a.wr/128)
  same([i,op,t,d,r,w],[x.id,a.op,a.t,a.d,x.r,x.w])
  const cap=132644864/128,live={}
  for(const name of unique(Object.values(variants))){
    live[name]=codes.map(h=>{
      const mask=(name==='copies'||name==='reads')?'union':name
      const needed=name==='reads'?r+h[mask]:r+w+2*h[mask]
      return +(needed+(name==='copies'?Math.ceil(needed/2):0)<=cap)
    })
  }
  same(live,x.live)
  same(activity[key],{op,t,d,r,w,live,timed_model:simulated.has(key)})
  same(x.ns,simulated.has(key)?changed(x):null)
  same(x.ns,prior.get(key)?.ns??null)
  const obs=raw[key].map(row=>{
    const sorted=row.slice().sort((a,b)=>a[0]-b[0])
    same(sorted.map(v=>v[0]),ranks)
    for(const v of sorted) {
      same(v.length,5)
      assert(v.every(Number.isSafeInteger))
      const [id,p,q,h,y]=v
      assert(Math.min(p,q,y)>0&&h>=0&&Boolean(h)===Boolean(id))
      checked++
    }
    return sorted
  })
  same(obs.length,14)
  const keep=obs.slice(1)
  for(const j of ranks){
    same(triplet(keep.map(z=>z[j][4])),x.actual[j])
    same(triplet(keep.map(z=>z[j][4]-z[0][4])),x.paired[j])
    same(triplet(keep.map(z=>z[j][4]-z[j][2])),x.ownPrime[j])
    retained+=keep.length
  }
}
same([checked,retained],[170016,157872])
console.log('Checked sequences, retained targets, valid keys',checked,retained,keys.length)
function score(rows,indices,f,v){
  const e=[],a=[]
  const got={n:0,early:0,short:0,inside:0,within:0}
  if(indices.some(Boolean))Object.assign(got,{comparisons:0,null:0,absolute:0,gain:0,lower:0,upper:0,ahead:0,worse:0,robust:0,regress:0,opposite:0,changed:0,decrease:0})
  for(const r of rows){
    const P=r.ns[f],y=r.actual
    for(const j of indices){
      const [l,b,u]=y[j]
      const p=P[j]
      e.push((p-b)/b);a.push(Math.abs(p-b))
      got.n++;got.early+=+(p<b);got.short+=+(p<l);got.inside+=+(l<=p&&p<=u);got.within+=+(10*Math.abs(p-b)<=b)
      if(j===0)continue
      const delta=p-P[0],z=b-y[0][1],baseline=Math.abs(z),error=Math.abs(z-delta)
      const ends=[l,u].flatMap(from=>[y[0][0],y[0][2]].map(to=>Math.abs(from-to)-Math.abs(from-to-delta)))
      const small=Math.min(...ends),large=Math.max(...ends)
      got.comparisons++
      got.null+=baseline;got.absolute+=error;got.gain+=baseline-error
      got.lower+=small;got.upper+=large
      got.ahead+=+(baseline>error);got.worse+=+(error>baseline)
      got.robust+=+(small>0);got.regress+=+(large<0)
      got.opposite+=+(z*delta<0);got.changed+=+(delta!==0);got.decrease+=+(delta<0)
    }
  }
  const rounded={mape:100*mean(e.map(Math.abs)),median:100*median(e.map(Math.abs)),bias:100*mean(e),mae:mean(a)}
  same(Object.keys(v).sort(),Object.keys({...got,...rounded}).sort())
  for(const k in got)same(got[k],v[k],f+' '+k)
  for(const k in rounded)assert(Math.abs(rounded[k]-v[k])<1e-8)
}
const included=cases.filter(r=>r.ns)
const split=j=>j===0?'prime':j<12?'one':j<14?'delay':['repeat','disjoint','offset'][(j-14)%3]
for(const f of truth.fields){
  score(included,ranks,f,truth.all[f])
  for(const [op,record]of Object.entries(truth.operators))score(included.filter(r=>r.op===op),ranks,f,record[f])
  for(const [name,record]of Object.entries(truth.groups))score(included,ranks.filter(j=>split(j)===name),f,record[f])
}
console.log('Checked scores',truth.fields.length,Object.keys(truth.operators).length,Object.keys(truth.groups).length)

// Conflict is exact. A color works iff its largest lower endpoint is no
// larger than its smallest upper endpoint. Check an explicit partition
// and an obstruction one color larger immediately below every breakpoint.
const scaled=(x,y)=>{const z=x*y;assert(Number.isSafeInteger(z));return z}
const cmp=([a,b],[c,d])=>Math.sign(scaled(a,d)-scaled(c,b))
const cuts={'1/10':[1,10],'3/100':[3,100]}
const edge=([a,b],[c,d])=>a>d?[a-d,a+d]:c>b?[c-b,c+b]:[0,1]
const pairs=a=>a.flatMap((j,k)=>a.slice(k+1).map(q=>[j,q]))
const fullPartition=(groups,n)=>{
  same(groups.length,n)
  assert(groups.every(g=>g.length>0));same(groups.flat().sort(asc),ranks)
}
function compatible(row,g,[p,q]){
  let left=0,right=Infinity
  for(const j of g){
    left=Math.max(left,scaled(q-p,row[j][0]))
    right=Math.min(right,scaled(q+p,row[j][1]))
  }
  return left<=right
}
function summaryKeys(r){
  const equal=f=>Object.values(Object.groupBy(ranks,j=>JSON.stringify(f(all[j],j))))
  const p=[14,15,16],q=[17,18,19],w=[20,21,22]
  return {
    ignore:[ranks],last:equal(h=>h.current),volume:equal(h=>h.volume),
    sizes:equal(h=>[h.first,h.last]),distinct:equal(h=>h.union),
    sizesUnion:equal(h=>[h.first,h.last,h.union]),tag:equal((_,j)=>r.live.union[j]),
    tagCopies:equal((_,j)=>r.live.copies[j]),pair32:[p],pair48:[q],pair64:[w],
    anyPair:[p,q,w],pairsOnly:[p.slice(0,2),q.slice(0,2),w.slice(0,2)],delays:[[0,12,13]]
  }
}
const matrix=cases.map(summaryKeys)
let levels=0
for(const [mode,v] of Object.entries(panel)){
  const file=get('summary/'+mode+'-codes')
  const bands=cases.map(r=>r.actual.map(([a,b,c])=>mode==='median'?[b,b]:mode==='range'?[a,c]:[Math.max(1,a-32),c+32]))
  const costs=new Map()
  for(const {pair:[i,j],at,witness:[r,a,b,u,w]}of v.edges){
    same([a,b].sort(asc),[i,j]);same([bands[r][a][1],bands[r][b][0]],[u,w])
    assert(i<j&&j<23&&i>=0&&at[0]>=0&&at[1]>0&&at[0]<at[1])
    same(cmp(at,edge(bands[r][i],bands[r][j])),0)
    for(const t of bands)assert(cmp(at,edge(t[i],t[j]))>=0)
    costs.set(23*i+j,at);costs.set(23*j+i,at)
  }
  same(costs.size,506)
  let previous=null
  for(const {at,certificate:c,below:b}of v.frontier){
    fullPartition(c.groups,c.need)
    for(const g of c.groups)for(const row of bands)assert(compatible(row,g,at))
    if(!previous)assert(at[0]===0&&b===null)
    else{
      assert(c.need===previous.n-1&&cmp(at,previous.e)>0)
      same(unique(b.clique).length,c.need+1);same(b.clique.length,b.need)
      for(const [i,j]of pairs(b.clique))assert(cmp(costs.get(23*i+j),at)>=0)
    }
    previous={n:c.need,e:at};levels++
  }
  same(previous.n,1)
  for(const [k,e]of Object.entries(cuts)){
    const c=v.fixed[k];fullPartition(c.groups,c.need)
    for(const g of c.groups)for(const row of bands)assert(compatible(row,g,e))
    same(c.clique.length,c.need)
    for(const [i,j]of pairs(c.clique))assert(cmp(costs.get(23*i+j),e)>0)
    same(v.frontier.filter(t=>cmp(t.at,e)<=0).at(-1).certificate.need,c.need)
    const hist={}
    for(const [r,row] of bands.entries()){
      const z=file.codes[k][r]
      fullPartition(z.groups,z.k)
      same(z.disjoint.length,z.k)
      for(const g of z.groups)assert(compatible(row,g,e))
      for(const [a,b]of pairs(z.disjoint))assert(!compatible(row,[a,b],e))
      hist[z.k]=(hist[z.k]??0)+1
    }
    same(hist,v.local[k])
    for(const [name,x]of Object.entries(v.classes)){
      const ops={}
      let violations=0,groups=0,tests=0
      for(const [id,row]of bands.entries()){
        const g=matrix[id][name]
        const [ratio,i,j]=file.thresholds[id][name]
        same(cmp(ratio,edge(row[i],row[j])),0)
        assert(g.some(z=>z.includes(i)&&z.includes(j)))
        assert(cmp(x.worst,ratio)>=0)
        let miss=false
        for(const members of g){
          groups++;tests+=+(members.length>1)
          assert(compatible(row,members,ratio))
          if(!compatible(row,members,e)){violations++;miss=true}
        }
        if(miss){
          const op=cases[id].op
          ops[op]=(ops[op]??0)+1
        }
        same(miss,cmp(ratio,e)>0)
      }
      const [r,i,j,a,b]=x.witness
      same([bands[r][i][1],bands[r][j][0]],[a,b])
      assert(matrix[r][name].some(z=>z.includes(i)&&z.includes(j)))
      same(cmp(x.worst,edge(bands[r][i],bands[r][j])),0)
      same(ops,x.opFail[k])
      same([groups,tests,violations,sum(Object.values(ops))],[x.groups,x.comparable,x.groupFail[k],x.fail[k]])
    }
    console.log(mode,k,'shared and target-aware labels',c.need,Math.max(...Object.keys(hist)))
  }
}
same(levels,57);console.log('All sharp thresholds and witnesses pass',levels)

let flexible=0
for(const [mode,table]of Object.entries(get('summary/adaptive'))){
  const bands=cases.map(r=>r.actual.map(([a,b,c])=>mode==='median'?[b,b]:mode==='range'?[a,c]:[Math.max(1,a-32),c+32]))
  same(table.map(v=>v.n),idx(table.length).map(i=>table.length-i))
  let prev=[0,1]
  for(const {n,at,focus,clique,edges,groups}of table){
    assert(cmp(at,prev)>=0&&at[0]>=0&&at[0]<at[1])
    prev=at
    same(groups.length,bands.length)
    for(const [i,g]of groups.entries()){
      fullPartition(g,g.length)
      assert(g.length<=n&&g.every(z=>compatible(bands[i],z,at)))
    }
    if(at[0]>0){
      same(unique(clique).length,n+1);same(clique.length,n+1)
      same(edges.length,pairs(clique).length)
      for(const [i,j]of pairs(clique)){
        assert(edges.some(([a,b])=>(a===i&&b===j)||(a===j&&b===i)))
        assert(cmp(edge(bands[focus][i],bands[focus][j]),at)>=0)
      }
    }
    flexible++
  }
  for(const [k,e]of Object.entries(cuts))same(table.filter(v=>cmp(v.at,e)<=0).at(-1).n,Math.max(...Object.keys(panel[mode].local[k])))
}
same(flexible,39)
console.log('Adaptive lower and upper certificates passed',flexible)
