// Recompute every real-valued contrast, enumerate history partitions,
// and run the example with the browser clock on the local Node engine.
import {readFileSync as file} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import * as H from '../../docs/virtual-b300/history/logic.mjs'
import {run,decodeTile,makePath,asset,shape} from '../../docs/virtual-b300/history/sim.mjs'
const get=f=>file(new URL('../../docs/virtual-b300/'+f,import.meta.url))
const hash=b=>createHash('sha256').update(b).digest('hex')
const {check}=H
function load(f,h){
  const b=get(f)
  check(hash(b)===h,'Unexpected file '+f)
  return JSON.parse(b)
}
const d=Object.fromEntries(Object.entries(H.files).map(([f,h])=>[f,load('history/'+f+'.json',h)]))
console.log('Checked',H.confirm(d))
const nearly=(a,b)=>Math.abs(a-b)<1e-8
for(const rule of d.contrasts.rules)for(const m of H.history.slice(1)){
  const z=H.compare(d,rule,m),s=d.contrasts.scores.AB[rule].tick.pairs['0-'+m]
  check(z.length===40&&z.filter(x=>x.separate).length===s.apartFaster&&z.filter(x=>x.blocks).length===s.blocksFaster,'Trial counts')
  check(nearly(H.median(z.map(x=>x.measured)),s.measured)&&nearly(H.median(z.map(x=>x.model)),s.predicted),'Direction')
}
const opts=[]
function visit(tags,n){
  if(tags.length===H.history.length){
    const tests=[]
    for(let i=0;i<8;i++)for(let j=0;j<8;j++)if(tags[i]===tags[j])tests.push(i*8+j)
    opts.push([n,tests]);return
  }
  for(let i=0;i<=n;i++)visit([...tags,i],Math.max(n,i+1))
}
visit([],0)
check(opts.length===4140,'Missing partitions')
function envelope(groups){
  const cost=new Float64Array(64)
  for(const g of groups)for(const a of g)for(const b of g){
    const i=8*a.i+b.i
    cost[i]=Math.max(cost[i],(a.lo-b.hi)/(a.lo+b.hi))
  }
  const answer=new Float64Array(8).fill(1)
  for(const [n,edges] of opts){
    let score=0
    for(const e of edges)if(cost[e]>score)score=cost[e]
    answer[n-1]=Math.min(answer[n-1],score)
  }
  return answer
}
for(const v of ['Median','Blocks','Extrema'])for(const b of ['Separate','Common']){
  const g=H.readGroups(d,v,b),profile=d.coding.profiles[v+b]
  const a=envelope(g),w=g.map(s=>envelope([s]))
  for(let i=0;i<8;i++){
    check(nearly(a[i]*100,profile.fixed.entries[i].pct),'Fixed')
    check(nearly(Math.max(...w.map(t=>t[i]))*100,profile.chosen.entries[i].pct),'Chosen')
  }
  console.log(v,b,'3% requires',profile.fixed.states,profile.chosen.states)
}
const assets=load('routes/assets/tiles.json','a24f7c2baa1efe5d6b6ca2f6a6b11416e008f5c8d813031a80e81ca753bb5f09')
let calls=0,grants=0
for(const [b,t,r,masks]of [[70,192,'1210',[0,1,2,3,4,8,15]],[6,640,'0000',[0,3,10]],[30,1536,'4211',[0,4,13]],[54,3072,'2210',[1,6]],[6,4096,'0011',[5,15]]]){
  const k=H.key(b,t),q=shape(b,t),ref=d.support.parts[k][r]
  const bin=get('routes/assets/'+asset(q))
  check(hash(bin)===assets.tiles[q].packed,'Untimed program')
  const input=decodeTile(JSON.parse(gunzipSync(bin)),b,t)
  for(const m of masks){
    const net=makePath(input,r,m),x=run(input,net),y=run(input,net)
    check(x.ns===d.contrasts.models[k][r].first&&y.miss===ref.miss[m]&&y.ticks===ref.finish[m],'Target check '+[k,r,m])
    grants+=x.issues+y.issues;calls+=2
  }
}
console.log('Verified browser runs',{calls,grants})
