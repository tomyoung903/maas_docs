// Run the unmodified latency or shared-memory engine on a fresh input.
// Receipts are consumed only after both response functions have executed.
import * as flight from '../latency/sim.mjs'
import * as landing from '../landing/sim.mjs'
export const digest=landing.digest
export const tileName=landing.asset
export const pin='239fd8e27b668a5a59b124b9f90f1c8eee13687a929942951e3f6bcdfcc52760'
export function requireThat(test,why){if(!test)throw new Error(why)}
const guard=requireThat
export async function fetchBytes(url,signature){
  const res=await fetch(url)
  guard(res.ok,'Could not load '+url+' ('+res.status+')')
  const b=await res.arrayBuffer()
  guard(await digest(b)===signature,'The stored fingerprint differs for '+url)
  return new Uint8Array(b)
}
export const fetchJSON=async(url,sig)=>JSON.parse(new TextDecoder().decode(await fetchBytes(url,sig)))
export async function loadTables(){
  const state=await fetchJSON('clocks.json',pin)
  const [book,tests]=await Promise.all([fetchJSON('classes.json',state.table),fetchJSON('probes.json',state.tests)])
  guard(tests.columns===state.table&&book.rules.length===46&&book.cells.length===394,'Response files differ')
  return {state,book,tests}
}
export function problem(tables,i,left,right){
  const {book,state}=tables
  guard(Number.isInteger(i)&&i>=0&&i<book.cells.length+state.extra.length,'Invalid test')
  const more=i>=book.cells.length,e=more?state.extra[i-book.cells.length]:null
  const [key,phase]=more?[e.key,e.phase]:book.cells[i]
  const all=more?e.rules:book.rules
  guard(left!==right&&all.includes(left)&&all.includes(right),'Select two available rules')
  const start=more?e.start:i*46
  const ids=[left,right].map(v=>all.indexOf(v))
  const groups=ids.map(j=>({id:start+j,values:(more?e.rows:state.rows[i])[j],rule:all[j]}))
  const [batch,tiles]=key.split('-').map(Number)
  return {batch,tiles,phase,groups,key}
}
function records(width){
  const chunk=8192*width,parts=[]
  let used=0,buf=null,total=0
  const put=(a,b,c,d,e,f,g)=>{
    if(!buf||used===chunk){buf=new Uint32Array(chunk);parts.push(buf);used=0}
    buf[used++]=a;buf[used++]=b;buf[used++]=c;buf[used++]=d;buf[used++]=e
    if(width>5)buf[used++]=f
    if(width===7)buf[used++]=g
    total++
  }
  function join(){
    const out=new Uint32Array(total*width)
    let start=0
    for(const part of parts){
      const n=Math.min(chunk,out.length-start)
      out.set(part.subarray(0,n),start);start+=n
    }
    parts.length=0;buf=null
    return out
  }
  return {put,join,count:()=>total}
}
function simulate(program,batch,tiles,phase,rule){
  const clock=rule.length===4?flight:landing
  const input=clock.decodeTile(program,batch,128*tiles)
  const path=clock.makePath(input,rule)
  if(phase==='repeat')clock.run(input,path)
  const c=records(5),g=records(7),r=records(6)
  const answer=clock.run(input,path,(i,w,pc,t,end,free,bytes,local,poll,next)=>{
    c.put(w,pc,t,poll,next);g.put(w,pc,t,end,free,bytes,local)
  },r.put)
  guard(answer.issues===c.count()&&answer.issues===g.count(),'Incorrect issue count')
  guard(answer.locks===undefined||answer.locks===r.count(),'Incorrect reservation count')
  return {ticks:answer.ticks,ns:answer.ns,grants:g.count(),locks:r.count(),raw:[c.join(),g.join(),r.join()]}
}
const fmt=u=>Array.from(u,x=>x.toString(16).padStart(2,'0')).join('')
async function check(info,expected,lookup){
  guard(info.ticks===expected.values[0]&&info.grants===expected.values[1]&&info.locks===expected.values[2],'Different time or count')
  guard(info.ns===Math.ceil(info.ticks*125/254),'Rounded time changed')
  const signatures=[]
  for(let j=0;j<3;j++){
    const h=await digest(info.raw[j]),begin=96*expected.id+32*j
    guard(h===fmt(lookup.subarray(begin,begin+32)),'Different event stream '+(j+1))
    signatures.push(h)
  }
  return {rule:expected.rule,ticks:info.ticks,ns:info.ns,grants:info.grants,locks:info.locks,signatures}
}
function first(a,b,width){
  const n=Math.min(a.length,b.length)
  let i=0
  while(i<n&&a[i]===b[i])i++
  if(i===a.length&&i===b.length)return null
  const k=Math.floor(i/width)
  const item=v=>k*width===v.length?null:Array.from(v.subarray(k*width,(k+1)*width))
  return [k,item(a),item(b)]
}
export async function compare(prog,query,receipts,stage=()=>{}){
  const {batch,tiles,phase,groups}=query
  guard(new Uint8Array(new Uint32Array([1]).buffer)[0]===1,'This replay requires a little-endian host')
  const [a,b]=groups.map(choice=>{
    stage('Running '+choice.rule+' · '+phase+' call')
    return simulate(prog,batch,tiles,phase,choice.rule)
  })
  stage('Comparing every event and checking six saved fingerprints')
  const rows=[await check(a,groups[0],receipts),await check(b,groups[1],receipts)]
  const diffs=[5,7,6].map((width,k)=>first(a.raw[k],b.raw[k],width))
  diffs.forEach((v,k)=>guard((v===null)===(rows[0].signatures[k]===rows[1].signatures[k]),'Direct and saved comparisons disagree'))
  return {rows,diffs}
}
