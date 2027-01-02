import {digest,modes,pressure}from './core/run.mjs'
export const expected='a9726672fa29affe3f40fcc8d732ee5015ecfdc71280e07bd099f0c9d7630495'
export const names={v_cutlass:'vLLM scaled FP8',fi_mxmm:'FlashInfer MXFP8',v_blockmm:'vLLM block FP8'}
export const rules={
 R1A:'240 lanes · full cache',R1D:'240 lanes · ⅔ cache',R1N:'240 lanes · read allocation',R1M:'240 lanes · reads · ⅔ cache',
 R0A:'240 lanes · no latency floors',C1A:'One lane · full cache',C1D:'One lane · ⅔ cache',C0A:'One lane · no latency floors',
 L:'Private stack · 47 ticks',W:'Private reloads · 47 ticks',P:'Private stack · port only',S:'Private stack · 294 ticks',
 cold:'Original clock · no history'
}
const ok=(v,msg)=>{if(!v)throw Error(msg||'Inconsistent timing archive')}
export const sweep=s=>s.union/4096
export function title(s){
 if(s.current>1000)return 'Delay · '+(s.current===1001?'32,000':'100,000')+' cycles'
 if(!s.current)return 'No sweep'
 return s.prior?s.current+' + '+s.current+' MiB · '+(s.prior<0?'disjoint':s.prior>500?'half overlap':'same range'):s.current+' MiB'
}
export function band(row,i,which){
 const [l,m,h]=row.actual[i]
 return which===0?[m,m]:which===1?[l,h]:[l-32,h+32]
}
export function limit(row,which){
 const [n,d,i,j,p,q]=row.limits[which]
 const [,h]=band(row,j,which),[l]=band(row,i,which)
 const x=BigInt(l*q),y=BigInt(h*p)
 ok((x-y)*BigInt(d)===(x+y)*BigInt(n)&&x>y)
 const tests=Object.entries(row.ns)
 for(const [m,v]of tests)ok(v[i]*q<=v[j]*p,'Response bound failed for '+m)
 ok(tests.some(([_,v])=>v[i]*q===v[j]*p))
 return {n,d,i,j,p,q,h,l}
}
export function ballpark(row,mode,j){
 const y=row.actual[j][1],x=row.ns[mode][j],delta=x-row.ns[mode][0],actual=y-row.actual[0][1]
 return {y,x,delta,actual,error:Math.abs(x-y)*100/y}
}
export async function panel(bytes){
 ok(await digest(bytes)===expected,'Data failed integrity check')
 const data=JSON.parse(new TextDecoder().decode(bytes))
 ok(data.rows.length===36&&data.scenarios.length===23)
 const counts=[[0,0,0],[0,0,0],[0,0,0]]
 for(const row of data.rows){
    for(let s=0;s<3;s++){
       const {n,d}=limit(row,s)
       for(const [j,t]of [3,5,10].entries())counts[s][j]+=100*n>t*d
    }
    for(const [i,t]of row.actual.entries()){
       const sorted=row.rounds.map(a=>a[i]).sort((a,b)=>a-b)
       ok(sorted.length===13&&sorted[0]===t[0]&&sorted[6]===t[1]&&sorted[12]===t[2])
       for(const m of data.methods)ok(t[0]-32>row.ns[m][i]*100/97)
    }
    for(const m of modes)ok(data.basis[row.key][m].length===26)
 }
 ok(JSON.stringify(counts)===JSON.stringify(data.counts))
 return data
}
export function checkResult(data,row,m,i,result){
 const [privateMode,first,second,...target]=data.basis[row.key][m]
 ok(privateMode===(m.length===1)&&result.mode===m&&result.key===row.key)
 ok(pressure(m,sweep(data.scenarios[i]))===result.tags)
 ok(result.target.ns===row.ns[m][i]&&result.target.ticks===row.ticks[m][i],'Target time disagrees with the archive')
 ok(result.hashes.every((h,k)=>h===[first,second,target[i]][k])&&result.hashes.length===3,'Warp, clock or counter mismatch')
}
