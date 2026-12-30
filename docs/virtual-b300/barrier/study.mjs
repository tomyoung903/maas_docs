import {check,groups,arms,policies,unpack,predicts} from './engine.mjs'
const $=id=>document.getElementById(id)
const val=id=>Number($(id).value)
const put=(id,html)=>{$(id).innerHTML=html}
const fmt=n=>n.toLocaleString('en-US')
const sign=n=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n))
const opt=(xs,view=x=>x,key=(x,i)=>i)=>xs.map((x,i)=>'<option value="'+key(x,i)+'">'+view(x,i)+'</option>').join('')
const pairs=k=>[k>>5,k%32]
const table=(header,rows)=>'<table><thead><tr>'+header.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function timeline(i,j,x){
  let [,m,p,a,c,n,q,b,d]=x
  const max=Math.max(c,d,m,n),scale=t=>100*t/max
  const seg=(r,z,type)=>'<i class="'+type+'" style="left:'+scale(r)+'%;width:'+Math.max(0,scale(z-r))+'%"></i>'
  const mark=(t,kind)=>'<i class="line '+kind+'" style="left:'+scale(t)+'%"></i>'
  const run=(w,s,arr,open,close)=>'<b>Warp '+w+'</b><div class="path">'+seg(s,arr,'blue')+seg(arr,open,'orange')+seg(open,close,'teal')+mark(arr,'arrive')+mark(open,'start')+mark(close,'end')+'</div>'
  let ticks=''
  for(let k=0;k<5;k++){
    const r=Math.round(max*k/4)
    ticks+='<span style="left:'+scale(r)+'%">'+fmt(r)+'</span>'
  }
  put('timeline',run(i,m,p,a,c)+run(j,n,q,b,d)+'<b>Ticks</b><div class="axis">'+ticks+mark(Math.max(p,q),'stop')+'</div>')
  put('table',table(['Warp','Stage','Arrival read','Opening','Close','Timed body'],[[i,m,p,a,c,c-a],[j,n,q,b,d,d-b]].map(r=>r.map(fmt))))
}
async function json(file){
  const r=await fetch(file)
  if(!r.ok)throw Error('HTTP '+r.status)
  return r.json()
}
async function init(){
 const {boards,code,seal}=await json('summary.json')
 const names=Object.keys(boards)
 check(['A','AB'].includes(names.join(''))&&seal==='0f6f5fa8f01d4774179e56d0451d3f129ad042420e08055511d78dc591a1c1ae')
 put('board',opt(names,n=>'Board '+n))
 $('board').disabled=names.length===1
 put('program',opt(groups));put('variant',opt(arms));put('sm',opt(Array.from({length:148},(_,k)=>k)))
 if(names.length===2)$('feeds').insertAdjacentHTML('beforeend',' &nbsp; <a href="clocks-B.bin" download>Board B clock records ↓</a>')
 let cache={},study,meta,selected
 function delay(which){
   const [i,j]=pairs(val('pair'))
   put('late',opt(['Warp '+i,'Warp '+j,'Neither']))
   $('late').value=String(which)
 }
 function display(){
   const [i,j]=pairs(val('pair')),sm=val('sm')
   const late=[i,j,32][val('late')]
   const {x,grid,index,spec}=study.find([val('program'),val('variant'),i,j,late],sm)
   $('swap').disabled=late===32
   const [,m,p,a,c,n,q,b,d]=x
   const base=Math.min(p,q),arrival=Math.max(p,q),first=Math.min(a,b),end=Math.min(c,d),last=Math.max(c,d)
   const when=z=>z===arrival?'at the last arrival read':'<b class="'+(z<arrival?'orange':'teal')+'">'+fmt(Math.abs(z-arrival))+' ticks '+(z<arrival?'before':'after')+'</b> the last arrival read'
   timeline(i,j,x)
   put('verdict','The first opening came '+when(first)+'. The first close came '+when(end)+'.')
   put('caption','Board '+selected+' · Grid '+fmt(grid)+' · Block '+index+' · SM label '+sm+' · '+((j-i)%4?'Different proposed units':'Same proposed unit')+'. Times are relative to the earliest reading in this block.')
   const f=predicts(spec,code)
   put('single',table(['Rule','First opening','First close','Last close'],[['<b>Measured</b>',...[first-base,end-base,last-base].map(fmt)],...Object.keys(f).map(k=>[policies[k],...f[k].map(fmt)])]))
 }
 function go(grid,block,scroll=false){
   const spec=study.specs[grid],[g,v,i,j,l]=spec
   $('variant').value=String(v);$('program').value=String(g)
   $('pair').value=String(i*32+j)
   delay(l===i?0:l===j?1:2)
   $('sm').value=String(study.get(grid,block)[0])
   display()
   if(scroll)$('replay').scrollIntoView({block:'start'})
 }
 function extreme(name){
   const w=Object.entries(meta.scores).filter(([k])=>k.split('/').length===3).map(([,x])=>x.witnesses[name]).sort((a,b)=>a[0]-b[0])[0]
   go(w[1],w[2])
 }
 function totals(){
   if(!meta)return
   const path=$('subset').value,side=$('ownership').value
   const current=[],rows=[]
   for(let g=0;g<2;g++)for(let v=0;v<4;v++){
     const s=meta.scores[[g,v,path].join('/')+side],a=s.stats.openingGap
     rows.push([groups[g],arms[v],fmt(s.n),fmt(s.flags.before),fmt(s.flags.entirelyBefore),sign(a[1]),sign(a[0])+' to '+sign(a[2])])
     current.push(s)
   }
   put('totals',table(['Program','After the barrier','Blocks','Early opens','Early closes','Median gap','Range'],rows))
   const n=current.reduce((r,s)=>r+s.n,0)
   const sum=k=>current.reduce((r,s)=>r+s.flags[k],0)
   put('overall','Board '+selected+' · The extra-instruction rule got the early-opening decision right in <b>'+fmt(n-sum('splitMiss'))+' of '+fmt(n)+'</b> blocks. The peer-read rule got '+fmt(n-sum('readMiss'))+' right.')
   let t=Object.keys(policies).map(k=>[policies[k],...[0,1,2].map(i=>current.reduce((z,c)=>z+c.n*c.errors[k][i].mae,0)/n)])
   const best=[0,1,2,3].map(i=>Math.min(...t.map(r=>Number(r[i]))))
   put('plan',table(['Assumed rule','First opening','First close','Last close'],t.map(r=>r.map((x,i)=>i?(x===best[i]?'<b class="teal">'+x.toFixed(2)+'</b>':x.toFixed(2)):x))))
 }
 function limits(){
   if(!meta)return
   const key=$('target').value,rec=meta.bias[key],index=rec.first,r=rec.bySM[index],path=r.cycle,d=path.reduce((s,x)=>s+x[2],0)
   const e=val('noise')
   if(!$('noise').checkValidity()||$('noise').value===''){put('test','Enter an integer from 0 to 10,000.');return}
   const label=key==='open'?'opening':'closing'
   const bad=rec.bySM.filter(x=>x.radius>e).length
   const desc=bad?'<b class="orange">The rule fails on '+bad+' of 148 SM labels.</b>':'<b class="teal">Every recorded comparison can satisfy the rule.</b>'
   put('test',desc+' The smallest uncertainty that allows all '+label+' comparisons on board '+selected+' is <b>'+fmt(rec.radius)+' ticks</b> per reading. Without the constant offsets it is '+fmt(rec.unshifted)+'.')
   put('circuit','<span>SM '+index+'</span>'+[...path.map(x=>x[0]),path[0][0]].map(x=>'<b>'+x+'</b>').join('<i>→</i>'))
   const den=path.length*2
   put('basis','These '+path.length+' comparisons have a total lead of <b>'+fmt(d)+' ticks</b>. With '+fmt(e)+' ticks per reading, the loop permits at most '+fmt(den*e)+' ticks. It requires at least ⌈'+fmt(d)+' / '+den+'⌉ = <b>'+fmt(Math.ceil(d/den))+'</b> ticks per reading.')
   put('witness',table(['Comparison','Arrival','Target','Lead','Grid','Block'],path.map(([i,j,lead,g,b],idx)=>{
     const z=study.get(g,b),u=study.specs[g][2]===i
     const a=u?z[2]:z[6],v=z[(u?7:3)+(key==='close'?1:0)]
     return ['<button data-sample="'+idx+'">Warp '+i+' → '+j+' ↗</button>',fmt(a),fmt(v),sign(lead),fmt(g),b]
   })))
   for(const b of $('witness').querySelectorAll('button')){
     const x=path[Number(b.dataset.sample)]
     b.onclick=()=>go(x[3],x[4],true)
   }
 }
 function threshold(d=0){
   if(!meta)return
   $('noise').value=String(Math.max(0,meta.bias[$('target').value].radius+d));limits()
 }
 async function setup(){
   const k=names[val('board')],current=study?val('pair'):null
   for(const id of ['totals','plan','test','circuit','basis','witness'])put(id,'')
   for(const id of ['subset','ownership','noise','target','below','enough'])$(id).disabled=true
   $('loading').hidden=false;$('ready').hidden=true
   if(!cache[k]){
     const r=await fetch('clocks-'+k+'.bin')
     if(!r.ok)throw Error('HTTP '+r.status)
     cache[k]=await unpack(new Uint8Array(await r.arrayBuffer()),boards[k],code)
   }
   selected=k;study=cache[k];meta=boards[k]
   put('pair',opt(study.pairs,k=>pairs(k).join(' & '),k=>k))
   const q=meta.bias.open.bySM[meta.bias.open.first].cycle[0]
   if(current===null)go(q[3],q[4])
   else {$('pair').value=String(current);display()}
   totals();threshold(-1)
   for(const id of ['subset','ownership','noise','target','below','enough'])$(id).disabled=false
   $('ready').hidden=false;$('loading').hidden=true
 }
 $('pair').onchange=()=>{delay(val('late'));display()}
 for(const k of ['program','variant','late','sm'])$(k).onchange=display
 $('swap').onclick=()=>{delay(1-val('late'));display()}
 $('even').onclick=()=>{delay(2);display()}
 $('showFirst').onclick=()=>extreme('openingGap')
 $('showClose').onclick=()=>extreme('closingGap')
 for(const k of ['subset','ownership'])$(k).onchange=totals
 $('target').onchange=()=>threshold(-1)
 $('noise').oninput=limits
 $('below').onclick=()=>threshold(-1)
 $('enough').onclick=()=>threshold()
 $('board').onchange=()=>setup().catch(failed)
 await setup()
}
function failed(e){
 $('loading').hidden=false
 $('loading').textContent='Could not check the clock records. '+e.message+'. Use the offline archive below.'
}
init().catch(failed)
