import {contention} from './copy-probe.mjs'
import {decodeFeed,runFeed} from './mma-feed.mjs'
const require=(p,why)=>{if(!p)throw Error(why)}
export const string=JSON.stringify
export function joined({rows,modes,marks,service}) {
  require(rows.length===202&&modes.length===20&&service.length===7&&marks.length===2,'Incomplete audit')
  const dict=new Map()
  let trials=0
  for(const row of rows){
    const {id,ns,ticks,observed,delta}=row
    const mark=marks.find(x=>x.shape===row.b+'-'+row.t)
    require(!dict.has(id)&&ns.length===20&&ticks.length===20&&observed.length%2,'Incomplete row')
    require(ns.every((v,j)=>v===Math.ceil(ticks[j]*1000/2032)),'Chip clock mismatch')
    require(observed.every((v,j)=>v>Math.max(...ns)&&(!j||observed[j-1]<=v)),'Invalid range')
    require(Object.keys(delta).length===4&&modes.every((name,j)=>!name.endsWith('stores')||ns[j]===ns[j+1]),'Timing collision mismatch')
    trials+=observed.length
    dict.set(id,{...row,mark,median:observed[(observed.length-1)/2]})
  }
  require(trials===4862,'Wrong trial count')
  return dict
}
export function validate({pair,a,b,changes,bins},row,mode,modes) {
  require(row.delta[mode]?.length===pair.length&&string(row.delta[mode].delta)===string(pair.delta),'Decision interval mismatch')
  require(bins.length===64&&bins.reduce((s,[n])=>s+n,0)===changes,'Wrong histogram')
  require(!!pair.delta===(changes>0)&&changes<=pair.length,'Decision count mismatch')
  for(const [key,r] of [['stores',a],['together',b]]){
    const policy=mode+'-'+key,j=modes.indexOf(policy)
    require(j>=0&&row.hashes[policy]===r.hash&&r.head[0]===row.ticks[j]&&r.head[1]===row.ns[j]&&pair.length===r.head[2],'Execution hash mismatch')
  }
}
export function stress(modes,k){
  const {source,layout}=contention(k)
  const schedule=decodeFeed(source,layout)
  const ticks=modes.map(name=>{
    const [link,port,rule]=name.split('-')
    return runFeed(schedule,link==='stream',port==='split',rule).head[0]
  })
  require(ticks.every((t,index)=>t===((['together','sequential'].includes(modes[index].split('-')[2])?272:144)*k+8)),'Stress prediction mismatch')
  return {ticks,ns:ticks.map(x=>Math.ceil(x*1000/2032))}
}
export function separation(programs,q){
  require(Number.isSafeInteger(q)&&q>=0&&q<=1000000&&programs.length>0,'Invalid design')
  let gap=Infinity,x,y,pass=0
  for(let i=0;i<20;i++)for(let j=i+1;j<20;j++){
    const d=Math.max(...programs.map(row=>Math.abs(row.ns[i]-row.ns[j])))
    if(d<gap){gap=d;x=i;y=j}
    if(d>2*q)pass++
  }
  return {pass,gap,x,y,radius:Math.floor((gap-1)/2),answers:programs.map(r=>Math.floor((r.ns[x]+r.ns[y])/2))}
}
export function mape(all,read){
  return all.reduce((sum,r)=>sum+100*Math.abs(read(r)/r.median-1),0)/all.length
}
