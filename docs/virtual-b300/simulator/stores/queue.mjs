import {policies}from './records.mjs'
const six=[[0,0,0],[0,240,1],[1,240,0],[2,481,1],[3,240,0],[5,481,1]]
export function line(p,k){
 const slots=[],latest=new Map(),served=[]
 let tail=0
 for(const [j,[time,key,warp]]of six.slice(0,k).entries()){
   const now=time*999,last=latest.get(key)
   if(p!=='R'&&last&&now<last.start&&(p==='P'||warp===last.warp)){
      last.ids.push(j+1);served.push(last.start+2032)
   }else{
      const data={start:Math.max(tail,now),ids:[j+1],warp}
      latest.set(key,data);slots.push(data);tail=data.start+2032;served.push(tail)
   }
 }
 return {slots,ticks:Math.ceil(tail/999),served}
}
export function show(k,message){
 const get=id=>document.getElementById(id)
 const container=get('prefix')
 container.querySelectorAll('button').forEach(b=>b.remove())
 for(let n=1;n<=6;n++){
   const b=document.createElement('button')
   b.textContent=n;b.setAttribute('aria-pressed',n===k)
   b.addEventListener('click',()=>{show(n,true)})
   container.append(b)
 }
 if(message)container.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 const rows=['Request','Arrival tick','Sector','Warp'].map((label,i)=>'<div class="qrow"><span>'+label+'</span>'+six.map((a,j)=>'<span class="'+(j>=k?'fade':j===k-1?'here':'')+'">'+(i?a[i-1]:'#'+(j+1))+'</span>').join('')+'</div>')
 get('queueRows').innerHTML=rows.join('')
 const boxes=[]
 for(const m of 'RPW'){
   const {slots,ticks}=line(m,k)
   const spans=slots.map(z=>'<span class="'+(z.ids.length>1?'joined':'')+'">'+z.ids.join('+')+'</span>').join('')
   boxes.push('<div class="qcost"><span>'+policies[m]+'</span><div>'+spans+'</div><b>'+ticks+' ticks</b></div>')
 }
 get('queueView').innerHTML=boxes.join('')
 get('reason').textContent=[
 'Each box is one transfer. Request 1 starts immediately.',
 'Request 2 enters behind the first and waits for sector 240.',
 'Waiting combines 2 and 3. Same warp keeps both because their writers differ. Waiting finishes in 5 ticks, Same warp in 7.',
 'Request 4 reserves service for sector 481. Under Same warp it waits behind the extra reservation for sector 240.',
 'At tick 3, Waiting has started serving sector 240 and needs a new transfer. Same warp still has request 3 queued. Request 5 joins it.',
 'At tick 5, Waiting has started serving request 4. Same warp still has it queued, so it combines 4 and 6. Same warp finishes in 9 ticks, Waiting in 11.'
 ][k-1]
}
