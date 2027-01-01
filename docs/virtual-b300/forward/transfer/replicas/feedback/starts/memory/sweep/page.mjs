import {range,rotation,witness,test}from './bank.mjs'
import {tree,testTrace,evaluate}from './tree.mjs'
import {windowView}from './pool.mjs'
const el=x=>document.getElementById(x),put=(id,html)=>el(id).innerHTML=html
const num=n=>n.toLocaleString('en-US')
const bind=(id,cb,ev='input')=>el(id).addEventListener(ev,cb)
const rows=(title,body)=>'<div class="bank"><span>'+title+'</span>'+range(16).map(i=>'<i>'+i+'</i>').join('')+body+'</div>'
function row(label,data,style=()=>'',detail=()=>label){
  return '<span>'+label+'</span>'+data.map((x,i)=>`<b title="${detail(x,i)} · column ${i} · ${x}" class="${style(x,i)}">${x}</b>`).join('')
}
const br='<span class="break"></span>'
function stat(id,...cards){
  put(id,cards.map(([n,label],i)=>`<div class="${i===0?'primaryresult':''}"><b>${n}</b>${label}</div>`).join(''))
}
function table(head,body){
  return '<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
}
function initPhase(){
  const phases=range(16)
  put('startPhase',phases.map(i=>`<option value="${i}">Way ${i}</option>`).join(''))
  el('startPhase').value='5'
  function render(){
    const n=Math.max(0,Math.min(1e12,Math.round(+el('misses').value||0)))
    const first=+el('startPhase').value,k=(n+first)%16,j=(16-k)%16
    const a=rotation(n%16,j)
    const before=a.expose.trace[31].tags,after=a.expose.tags
    const mark=i=>(x,q)=>q===i?'focus':''
    put('rotation',rows('Way',row('Initial ages',a.ages,mark(first))
      +row('After sweep',a.state.ages,mark(k))+br
      +row('After 16 hits',before,mark(0))+row('Insert tag 16',after,(x,i)=>!i?'next':'')))
    stat('phaseAnswer',[`Tag ${j}`,'Misses if probed next'],[`Way ${k}`,'First victim after the sweep'],[num(n),'Distinct sweep tags'])
    const matrix=phases.map(i=>{
      const missing=(16-(i+n)%16)%16
      return `<tr class="${i===first?'active':''}"><th>Way ${i}</th>`+rotation(n%16,missing).answers.map((x,v)=>`<td title="Start ${i}, probe ${v} · ${x?'hit':'miss'}" class="${x?'hit':'pick'}">${x?'H':'M'}</td>`).join('')+'</tr>'
    }).join('')
    put('matrix',table(['Start / probe',...phases],matrix))
    el('nextMiss').disabled=n===1e12
  }
  bind('nextMiss',()=>{el('misses').value=Math.min(1e12,Math.max(0,Math.round(+el('misses').value||0))+1);render()},'click')
  bind('misses',render)
  bind('misses',()=>{el('misses').value=Math.max(0,Math.min(1e12,Math.round(+el('misses').value||0)));render()},'change')
  bind('startPhase',render);render()
}
function initRepeat(){
 function render(){
    const n=+el('count').value,{a,b,x,y,fixed,other,first}=witness(n)
    el('countOut').value=n
    const mark=(r,s)=>(v,i)=>r[i]!==s[i]?'focus':''
    const ages=mark(a.ages,b.ages)
    put('ageState',rows('Way',row('Start A · ages',fixed,mark(fixed,other))
      +row('Start B · ages',other,mark(fixed,other))+br
      +row('After A · ages',a.ages,ages)+row('After B · ages',b.ages,ages)))
    const signal=(title,items)=>'<span>'+title+'</span>'+items.map((h,i)=>
      `<i class="${x.bits[i]!==y.bits[i]?'fail':h?'yes':''}" title="Test request ${i+1} · tag ${test[i]} · ${h?'hit':'miss'}">${h?'H':'M'}</i>`).join('')
    put('signals','<div class="strip"><span>Test tag</span>'+test.map(t=>'<small>'+t+'</small>').join('')+signal('Set A',x.bits)+signal('Set B',y.bits)+'</div>')
    const dif=x.bits.reduce((s,q,i)=>s+(q!==y.bits[i]),0)
    stat('ageAnswer',[first<0?'All agree':'Request '+(first+1),'First difference in the test'],[dif+' of 34','Different hit or miss results'],[n<77?'Fails':'Guaranteed','Reset on disjoint addresses'])
    el('selectedPair').textContent=`H means hit and M means miss. Both sets start with tags 16 through 31. The example uses age ${other[15]} for the last way in B. At lengths 45 and 61 we use age 1. All other examples use 0.`
 }
 for(const b of document.querySelectorAll('[data-n]'))b.addEventListener('click',()=>{el('count').value=b.dataset.n;render()})
 bind('count',render);render()
}
function initTree(){
  function choose(){
    const type=el('pattern').value,repeat=type==='hold'
    const [a,b,series]=testTrace(type),u=tree(a,series),v=tree(b,series)
    el('turn').max=series.length
    el('turn').value=repeat?77:32
    function render(){
      const n=+el('turn').value,p=u.frames[n],q=v.frames[n]
      const tag=repeat?16:(n<=32?100:29)
      const mark=(x,i)=>p.order[i]!==q.order[i]?'focus':i===0?'next':''
      put('treeState',rows('Victim rank',row('Order A',p.order,mark)+row('Order B',q.order,mark)))
      el('turnOut').value=n
      const result=t=>t.order.includes(tag)?'Hit':'Miss'
      const reason=repeat?(n<90?'Tag 16 survives':'Tag 16 evicted'):(n<33?'Old tag can remain':n<47?'Order can differ':'Order guaranteed')
      stat('treeAnswer',[reason,repeat?'This particular cyclic example':'Across all starting sets'],[result(p)+' / '+result(q),'If we probe tag '+tag+' in A and B'],[repeat?'16 vs 17':'100 vs 31','Only difference at the start'])
    }
    put('jumpTree',(repeat?[0,61,77,89,90]:[0,31,32,33,46,47]).map(n=>`<button data-turn="${n}">${n}</button>`).join(''))
    for(const b of el('jumpTree').children)b.addEventListener('click',()=>{el('turn').value=b.dataset.turn;render()})
    el('turn').oninput=render;render()
  }
  bind('pattern',choose);choose()
}
function initCommon(){
  let index=0
  const samples=[
    [testTrace('hold')[0],range(16).map(i=>i===15?0:3)],
    [testTrace('pair')[1],range(16).map(i=>i%4)],
    [range(16,20),range(16).map(i=>i%3)],
    [range(16).reverse(),range(16).fill(0)]]
  function render(){
    const k=+el('goal').value
    const [t,a]=samples[index],r=evaluate(t,a,k)
    const mark=v=>v>=16?'fresh':''
    put('segments',`<div class="track"><b class="rep" style="flex:61">61</b><b class="tail" style="flex:16">16</b><b class="add" style="flex:${k}">${k}</b></div>
      <p class="caption">The last ${k+16} labels are distinct. This includes the final sixteen of the repeated scan and the ${k} fresh labels.</p>`)
    put('commonState',rows('Position',row('Starting tags',t)+row('Starting ages',a)+br
      +row('LRU order',r.lru,mark)+row('Tree order',r.tree,mark)+row('RRIP slots',r.tags,mark)+row('RRIP ages',r.age)))
    stat('commonAnswer',[k+77+' requests',k===17?'For disjoint future tags':'For any future tag'],[k+16,'Distinct labels in the preparation'],[(index+1)+' of '+samples.length,'Example starting state'])
  }
  bind('goal',render)
  bind('shuffle',()=>{index=(index+1)%samples.length;render()},'click');render()
}
async function data(file){
  const r=await fetch(new URL('./'+file+'.json',import.meta.url))
  if(!r.ok)throw Error(file+' failed to load')
  return r.json()
}
function initBounds(d){
  put('size',d.counts.map((v,j)=>`<option value="${j}">${num(v)} · ${(v/2048).toFixed(3)} MiB</option>`).join(''))
  el('size').value='6'
  function render(){
    const a=+el('layout').value,b=+el('size').value
    function span(ns){
      const x=Math.min(...ns),y=Math.max(...ns)
      return x===y?num(x):num(x)+'–'+num(y)
    }
    put('bounds',table(['Rule','Exposed sets','Old home tags','Including possible replicas','Required prefix for all sets'],
      ['LRU','Tree PLRU','Static RRIP'].map((label,k)=>{
        const cases=d.cases.map(c=>c.settings[a])
        const vals=cases.map(c=>c.bounds[b][k])
        const fields=[0,2,1].map(j=>'<td>'+span(vals.map(v=>v[j]))+'</td>').join('')
        return `<tr><th>${label}</th>${fields}<td>${num(Math.max(...cases.map(c=>c.prefix[k].count)))}</td></tr>`
      }).join('')))
  }
  bind('layout',render);bind('size',render);render()
}
try{
  initPhase();initRepeat();initTree();initCommon()
  const [d,w,f,s]=await Promise.all(['balanced','windows','frontiers','slots'].map(data))
  initBounds(d)
  windowView(w,f,s,{el,put,num,table,bind,stat})
  el('status').textContent=''
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  const highlight=()=>{
    let q=links[0]
    for(const link of links)if(document.querySelector(link.hash).getBoundingClientRect().top<125)q=link
    for(const link of links)if(q===link)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')
  }
  addEventListener('scroll',highlight,{passive:true});highlight()
}catch(e){
  el('status').textContent='One replay could not load. Refresh the page or use the downloads below.'
  el('status').className='error'
  console.error(e)
}
