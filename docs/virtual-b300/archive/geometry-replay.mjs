// Timing-free replay of anonymous machine programs. Identical waves start from reset.
import {parseMachine,simulate} from './chip.mjs'
import {exchange} from './exchange.mjs'
function check(ok){if(!ok)throw Error('Inconsistent machine program')}
const fields=['ticks','issues','barriers','request_bytes','events','after_issue']
export function run(body,memo=null){
  const [p,...rest]=parseMachine(body)
  check(p && !rest.length)
  const {sms,clock,bus,mem,rate,w,grid,programs,waves,cluster}=p
  check(sms===148&&clock===2032000&&bus===7680&&mem===3996000&&rate===7672320000)
  const key=body.substring(0,body.indexOf('\nK '))+'\n'+w+'\n'+body.substring(body.indexOf('\nP '),body.indexOf('\nW '))
  const rows={};let work=0
  for(const mode of ['stream','local']){
    const r=rows[mode]={waves:waves.length}
    for(const f of fields)r[f]=0
    for(const wave of waves){
      let s
      if(cluster){
        s=exchange(p,mode)
        work+=s.events
        for(const k of ['remote','delivered'])r[k]=s[k]
      }else{
        const id=memo?[mode,key,JSON.stringify(wave)].join('\n'):null
        s=memo?.get(id)
        if(!s){
          const count=wave.reduce((a,g)=>a+g.copies*g.ids.length/w,0)
          s=simulate({...p,grid:count,waves:[wave]},mode)
          work+=s.events
          memo?.set(id,s)
        }
      }
      for(const f of fields)r[f]+=s[f]
    }
    r.ns=Math.ceil(r.ticks*1e6/clock)
    check(Object.values(r).every(x=>Number.isSafeInteger(x)&&x>=0)&&r.issues>=grid)
  }
  for(const f of ['issues','events','barriers','request_bytes','waves'])check(rows.local[f]===rows.stream[f])
  return {rows,work}
}
