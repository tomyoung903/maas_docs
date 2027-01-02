import {ok} from './decode.mjs'
export function unpack(data){
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  const [magic,n,r,t,lag]=Array.from({length:5},(_,i)=>view.getUint32(i*4,true))
  ok(magic===0x314c5444)
  ok(n&&r&&t>56&&t%4===0&&lag>0&&lag*4<=t-56&&data.length===20+n+r+t)
  const p=20+n+r,raw=new Uint8Array(t)
  raw.set(data.subarray(p))
  const v=new Uint32Array(raw.buffer)
  for(let i=14+lag;i<v.length;i++)v[i]+=v[i-lag]
  return [data.subarray(20,20+n),data.subarray(20+n,p),raw]
}
