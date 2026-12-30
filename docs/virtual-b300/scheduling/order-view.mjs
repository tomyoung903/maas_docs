import {forecast,identify,probes,candidates,presets,inflate} from './order-engine.mjs'
const el=id=>document.getElementById('o-'+id)
const fmt=n=>n.toLocaleString('en-US')
const set=(id,t)=>{el(id).textContent=t}
const clamp=(s,max,lo=0)=>Math.max(lo,Math.min(max,Math.trunc(+s)||lo))
const pick=(a,b)=>new Option(b,a)
const read=async q=>{
  const r=await fetch(new URL(q,import.meta.url))
  if(!r.ok)throw Error('HTTP '+r.status)
  return r
}
async function start(){
 const study=await(await read('study.json')).json()
 const records=new Map,old=new Set(study.old),groups=study.groups
 for(const [board,v]of Object.entries(study.boards)){
   const r=await read('order-'+board+'.bin')
   const rows=await inflate(await r.arrayBuffer(),v.order)
   records.set(board,rows)
   el('chip').add(pick(board,'Board '+board))
 }
 el('chip').parentElement.hidden=records.size===1
 const current=()=>records.get(el('chip').value)
 const sizes=()=>current().filter(x=>x.config===1)
 let row,e,at=108,active=7
 function updateBlock(i){
   at=clamp(i,row.n-1)
   el('idx').value=at
   el('pos').value=at
   set('idx-name','Block '+fmt(at))
   const x=row.observed[at],y=row.last[at]
   set('actual','SM '+x+(x===y?'':' → '+y))
   for(const mode of ['order','wave']){
     const correct=e[mode][at]===x
     set(mode,'SM '+e[mode][at]+(correct?' ✓':' ×'))
     el(mode).className=correct?'green':'orange'
   }
   const left=((at+.5)/row.n*100)+'%'
   for(const k of ['wave','order'])el('bar-'+k).style.setProperty('--position',left)
 }
 function drawBar(key){
   const line=el('bar-'+key),n=row.n
   line.replaceChildren()
   let first=-1,count=0
   for(let i=0;i<n;){
     if(row.observed[i]===e[key][i]){i++;continue}
     const a=i
     while(i<n&&row.observed[i]!==e[key][i])i++
     if(first<0)first=a
     const err=document.createElement('span')
     err.style.left=(a/n*100)+'%';err.style.width=((i-a)/n*100)+'%'
     line.append(err)
     count+=i-a
   }
   set('err-'+key,fmt(count)+' wrong')
   const btn=el('jump-'+key)
   btn.disabled=first<0
   btn.onclick=()=>updateBlock(first)
   line.onclick=ev=>updateBlock(Math.floor(n*(ev.clientX-line.getBoundingClientRect().left)/line.clientWidth))
   line.title='Select a block. '+fmt(count)+' wrong labels out of '+fmt(n)
 }
 function render(next,index){
   row=next
   const {config:c,n,margin,changes}=row
   const [threads,smem,max]=presets[c]
   e=forecast(groups,n)
   el('size').value=n
   el('idx').max=el('pos').max=n-1
   el('pos').disabled=n===1
   const kind=c===1?(old.has(n)?'Seen size':'Unseen size'):c===0?'Control':'Transfer'
   set('tag',kind+' · '+threads+' threads · '+(smem/1024)+' KiB dynamic shared memory · '+max+' blocks/SM limit')
   set('sample','Launch '+fmt(row.index+1)+' of 2,692 · '+fmt(n)+' blocks · '+(margin>0?'overlap of '+fmt(margin)+' timer units':'no common interval')+' · '+fmt(changes)+' SM changes')
   drawBar('wave');drawBar('order')
   updateBlock(index)
   for(const b of document.querySelectorAll('[data-sample]')){
     b.setAttribute('aria-pressed',Number(b.dataset.sample)===row.n&&Number(b.dataset.cfg)===c&&(c!==0||Number(b.dataset.pass)===Number(el('pass').value)))
   }
 }
 function select(n,c,trial=0,index=at){
   const cases=current().filter(x=>x.n===n)
   const configs=[...new Set(cases.map(x=>x.config))].sort((a,b)=>(a===1?-1:b===1?1:a-b))
   el('cfg').replaceChildren(...configs.map(code=>{
     const [t,m]=presets[code]
     return pick(code,t+' threads · '+(m/1024)+' KiB')
   }))
   const cfg=configs.includes(c)?c:1
   el('cfg').value=cfg
   const rows=cases.filter(x=>x.config===cfg)
   el('pass').replaceChildren(...rows.map((x,i)=>pick(i,i===0?'First':'Repeat '+i)))
   const k=Math.min(trial,rows.length-1)
   el('pass').value=k
   el('pass').parentElement.hidden=rows.length<2
   render(rows[k],index)
 }
 function proof(){
   const m=sizes().find(x=>x.n===445)
   const answers=probes.map(i=>m.observed[i])
   const fam=identify(groups,answers)
   const hits=fam.filter(r=>(r.mask&active)===active)
   set('hits',fmt(hits.length)+' '+(hits.length===1?'rule':'rules')+' left')
   set('solution',hits.length?'('+hits.slice(0,3).map(r=>r.key.join(', ')).join(')   (')+')'+(hits.length>3?'  …':''):'No rule in this family')
   const alts=candidates.map(id=>fam.find(f=>String(id)===String(f.key)))
   for(let j=0;j<3;j++){
      const b=el('test'+j)
      b.setAttribute('aria-pressed',Boolean(active&(1<<j)))
      set('answer'+j,'SM '+answers[j])
      const survives=(alts[j].mask&active)===active
      el('alt'+j).classList.toggle('out',!survives)
      set('survives'+j,survives?'Possible':'Excluded')
   }
 }
 for(const b of document.querySelectorAll('[data-sample]'))b.onclick=()=>select(+b.dataset.sample,+b.dataset.cfg,+b.dataset.pass||0,+b.dataset.i)
 el('size').onchange=()=>select(clamp(el('size').value,2368,1),1)
 el('cfg').onchange=()=>select(row.n,+el('cfg').value)
 el('pass').onchange=()=>select(row.n,row.config,+el('pass').value)
 el('idx').onchange=()=>updateBlock(el('idx').value)
 el('pos').oninput=()=>updateBlock(el('pos').value)
 el('chip').onchange=()=>{select(row.n,row.config,+el('pass').value);proof()}
 for(let j=0;j<3;j++)el('test'+j).onclick=()=>{active^=1<<j;proof()}
 select(445,1)
 proof()
 el('model').hidden=el('query').hidden=false
 set('status','Checked both SM samples for '+fmt(3070767*records.size)+' blocks on '+(records.size===1?'board A':'boards A and B')+'. Click a bar or use the block number to inspect a position.')
}
start().catch(e=>{set('status','Browser verification failed. '+e.message+'. The same data can be checked with the offline replay.')})
