import {readFileSync as read}from 'node:fs'
import {forecast,catalog,modes}from './core/run.mjs'
const load=f=>read(new URL('core/'+f,import.meta.url))
const [op,count,...args]=process.argv.slice(2)
if(op==='--list'){
 const data=await catalog(load)
 for(const [k,v]of Object.entries(data))console.log(k,Object.keys(v).join(' '))
 console.log('Modes',modes.join(' '));process.exit(0)
}
const query={op,rows:Number(count),mode:'R1A',sweep:0}
for(let i=0;i<args.length;i+=2){
 if(args[i]==='--sweep')query.sweep=Number(args[i+1])
 else if(args[i]==='--mode'&&args[i+1])query.mode=args[i+1]
 else throw Error('Use node predict.mjs v_cutlass 560 --mode R1A --sweep 320')
}
const result=await forecast(query,()=>{},load)
const {ns,ticks,issues,bytes,serviceBytes,filled,ready,finishing,workers,tiles,atoms,spill}=result.target
console.log(JSON.stringify({...query,key:result.key,primeNs:[result.first,result.second],tags:result.tags,ns,ticks,issues,workers,tiles,atoms,bytes,serviceBytes,filled,ready,finishing,privateBytes:spill[10],hashes:result.hashes},null,2))
