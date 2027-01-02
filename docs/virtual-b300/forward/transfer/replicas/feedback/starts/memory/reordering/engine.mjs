import {ok} from './decode.mjs'
export const panelDigest='89c01ca6ecd5de33e53bd77e1fcd7efea81e320845bae34b948b8a9a08f19208'
export const sum=xs=>xs.reduce((a,b)=>a+b,0)
export const ns=(ticks,mhz=2032)=>Math.ceil(1000*ticks/mhz)
export const methods=['ipc','port','unit','mean','lane','path','pipeCut','unitCut','laneCut','average','load','static','cuts']
export const triple=xs=>{
  const y=xs.slice().sort((a,b)=>a-b)
  return [y[0],y[6],y[12]]
}
const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'disagreement in panel')
export function readSamples(row){
  const s=row.samples.slice(1)
  ok(row.samples.length===14&&row.samples.every(v=>v.length===2&&v.every(x=>Number.isSafeInteger(x)&&x>0)))
  const warm=triple(s.map(v=>v[0])),cold=triple(s.map(v=>v[1]))
  const change=cold.map((v,i)=>v-warm[2-i]),paired=triple(s.map(([w,c])=>c-w))
  eq(change,row.effect)
  eq(paired,row.paired)
  return {cold,warm,change,paired}
}
export function ticket(w){
  return [13,21,29].map(j=>w.slice(j,j+8)).sort((a,b)=>b[0]-a[0]||b[1]-a[1]||b[2]-a[2])[0]
}
export function wave(w){
  ok(w.length===37&&w.every(x=>Number.isSafeInteger(x)&&x>=0),'integer receipt')
  const [j,cores,ops,bars,r,s,count,...other]=w
  const [ipc,port,unit,avg,lane,path]=other
  eq(ipc,Math.ceil(ops/(4*cores)));eq(avg,Math.ceil(s*2032/239760))
  for(const [i,k]of [13,21,29].entries()){
    const [v,sm,type,slot,h,q,a,d]=w.slice(k,k+8)
    if(i===2&&!s){eq(w.slice(k,k+8),[0,0,0,0,0,0,0,1]);continue}
    ok(type===i+1&&sm<cores&&slot<[4,37,240][i]&&d===(i===2?999:1)&&a>0)
    eq(v,h+q+Math.ceil(a/d))
  }
  const y=[ipc,port,unit,avg,lane,path,w[13],w[21],w[29]]
  ok(w[13]>=port&&port>=ipc&&w[21]>=unit&&w[29]>=lane&&lane>=avg)
  eq(ticket(w)[0],Math.max(...y))
  return [...y,Math.max(ipc,avg),Math.max(port,unit,lane),Math.max(port,unit,lane,path),Math.max(...y)]
}
export function verifyPanel(panel){
  eq(panel.methods,methods)
  const rows=panel.cases,ids=new Set()
  let waves=0
  for(const r of rows){
    ok(!ids.has(r.id));ids.add(r.id)
    readSamples(r)
    const bounds=Array(methods.length).fill(0)
    r.waves.forEach((w,j)=>{eq(w[0],j);waves++;wave(w).forEach((v,i)=>bounds[i]+=v)})
    eq(bounds,r.bounds)
    const [c,w,p,q]=r.times
    ok(p<=q&&q<=c&&r.bounds.at(-1)<=Math.min(w,p,q))
    eq(sum(r.waves.map(t=>t[4])),r.reads);eq(sum(r.waves.map(t=>t[5])),r.stores)
  }
  eq([ids.size,waves],[408,2003])
  eq(['transfer','direct','proxy','negative','control'].map(g=>group(rows,g).length),[396,360,36,90,12])
  return rows
}
export function group(rows,s){
  return rows.filter(r=>{
    if(s==='transfer')return r.group!=='control'
    if(s==='negative')return r.group!=='control'&&r.times[0]<r.times[1]
    if(s==='all')return true
    return r.group===s||r.op===s
  })
}
export const rates={fixed:[2032,2032],loose:[1800,2400],free:[1800,Infinity]}
export function assess(r,{rate='fixed',comparison='effect',pad=0,method=12}={}){
  const [k,l]=rates[rate],b=r[comparison]
  const upper=ns(r.times[0],k),lower=ns(r.bounds[method],l),cap=upper-lower
  const margin=b[0]-cap-2*pad
  return {upper,lower,cap,b,margin,miss:margin>0,error:Math.max(0,b[1]-cap-2*pad)}
}
export function summarize(rows,options){
  const a=rows.map(r=>assess(r,options))
  return {n:rows.length,miss:a.filter(r=>r.miss).length,error:sum(a.map(r=>r.error)),shortfall:Math.max(0,...a.map(r=>r.margin))}
}
