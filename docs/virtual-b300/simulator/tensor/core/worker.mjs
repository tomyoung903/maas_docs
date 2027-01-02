import {forecast}from './run.mjs'
self.onmessage=async({data})=>{
 let last=-1,t=0
 const report=(phase,issued)=>{
    const now=performance.now()
    if(phase!==last||now-t>=250){
       last=phase;t=now;self.postMessage({phase,issued})
    }
 }
 try{self.postMessage({result:await forecast(data,report)})}
 catch(e){self.postMessage({error:e.message})}
}
