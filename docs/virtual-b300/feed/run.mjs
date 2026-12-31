// This module only consumes a program, its port layout and two model choices.
// A separate UI module loads measurements and expected results.
import {sources} from '../archive/sources.mjs'
import {reader} from '../archive/ranges.mjs'
import {decodeFeed,runFeed} from './mma-feed.mjs'
const need=(v,s)=>{if(!v)throw Error(s)}
const encode=v=>new TextEncoder().encode(JSON.stringify(v))
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),c=>c.toString(16).padStart(2,'0')).join('')
async function get(name){
  const r=await fetch(new URL(name,import.meta.url))
  if(!r.ok)throw Error('Input download failed (HTTP '+r.status+')')
  return r.json()
}
export async function open(getJSON=get,request=fetch){
  const [index,ranges,{layouts,routes}]=await Promise.all(['../archive/index.json','../archive/ranges.json','ports.json'].map(getJSON))
  const read=sources(reader(ranges,request))
  return async id=>{
    const row=index[id],h=routes[id],layout=layouts[h]
    need(Number.isSafeInteger(id)&&row?.[0]===id&&row[1]==='v_mla'&&layout&&await sha(encode(layout))===h,'Shape or port file mismatch')
    const src=await read(row)
    return {input:decodeFeed(src,layout),id,code:row[4],layout:h}
  }
}
const isLittle=new Uint8Array(new Uint32Array([1]).buffer)[0]===1
function little(words){
  if(isLittle)return words
  const bytes=new DataView(new ArrayBuffer(4*words.length))
  words.forEach((u,i)=>bytes.setUint32(4*i,u,true))
  return bytes
}
async function predict(input,stream,split,policy){
  const g=new Uint32Array(input.count*7),r=new Uint32Array(input.count*6)
  let n=0,m=0
  const log=(i,w,pc,t,done,latch,external,local)=>{
    g[n++]=w;g[n++]=pc;g[n++]=t;g[n++]=done;g[n++]=latch;g[n++]=external;g[n++]=local
  }
  const reserve=(owner,t,end,pc,kind,w)=>{
    r[m++]=owner;r[m++]=t;r[m++]=end;r[m++]=pc;r[m++]=kind;r[m++]=w
  }
  const {head,requests,readTicks,coreTicks,blocks,stall}=runFeed(input,stream,split,policy,log,reserve)
  need(n===7*head[2]&&n<=g.length&&m<=r.length,'Event count exceeded the program')
  const words=g.subarray(0,n)
  const [trace,booking]=await Promise.all([sha(little(words)),sha(little(r.subarray(0,m)))])
  const hash=await sha(encode([head,requests,readTicks,coreTicks,blocks,stall,[n/7,trace],[m/6,booking]]))
  return {words,result:{head,requests,readTicks,coreTicks,blocks,stall,trace,booking,hash,records:m/6}}
}
export async function execute(input,mode,progress=()=>{}){
  need(/^(local|stream)-(shared|split)$/.test(mode),'Configuration mismatch')
  const link=mode.startsWith('stream-'),split=mode.endsWith('-split')
  progress('Executing the model with separate copy writes…')
  const a=await predict(input,link,split,'stores')
  progress('Executing the model with shared copy writes…')
  const b=await predict(input,link,split,'together')
  need(a.words.length===b.words.length,'Unequal decision counts')
  let first=-1,last=-1,changes=0
  const n=a.words.length
  const bins=Array.from({length:64},()=>[0,null])
  for(let q=0;q<n;q+=7){
    for(let k=q;k<q+7;k++)if(a.words[k]!==b.words[k]){
      if(first<0)first=q/7
      last=q/7;changes++
      const bin=bins[Math.floor(64*q/n)];bin[0]++;bin[1]??=last
      break
    }
  }
  const length=n/7
  function entry(i){
    need(Number.isSafeInteger(i)&&i>=0&&i<length,'Grant outside trace')
    return [i,...[a.words,b.words].map(d=>Array.from(d.subarray(i*7,i*7+7)))]
  }
  function around(i){
    const start=Math.max(0,Math.min(length-7,i-3))
    return Array.from({length:Math.min(7,length)},(_,j)=>entry(start+j))
  }
  const delta=changes?[entry(first),entry(last)]:null
  return {out:{a:a.result,b:b.result,pair:{length,delta},changes,bins},entry,around}
}
