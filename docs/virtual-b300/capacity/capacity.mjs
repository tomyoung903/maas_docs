import {fit,probe,surviving,laws,validate,fields,labels,testCases} from './law.mjs'

const by=id=>document.getElementById(id)
const set=(id,value)=>{by(id).textContent=value}
const fmt=n=>n.toLocaleString('en-US')
const node=(tag,text='',name='')=>{
  const out=document.createElement(tag)
  if(text!=='')out.textContent=text
  if(name)out.className=name
  return out
}
const tap=(id,f)=>by(id).addEventListener('click',f)
function line(root,values){
  const tr=node('tr')
  for(const x of values){
    const td=node('td')
    if(x instanceof Node)td.append(x)
    else td.textContent=typeof x==='number'?fmt(x):x
    tr.append(td)
  }
  root.append(tr)
  return tr
}
const inputIds=['threads','registers','storage','barriers','virtual','try-count']
const inputs=inputIds.map(by)
const first=[64,22,6272,2,0,32]
const captions=['Blocks','Warps','Busiest partition','Shared bytes','Named barriers','Virtual resources']
function bar(name,used,cap,active){
  const meter=node('div','',name+(used>cap?' exceed':active?' limit':''))
  const fill=node('i')
  fill.style.width=Math.min(100,100*used/cap)+'%'
  meter.append(fill)
  meter.setAttribute('aria-hidden','true')
  return meter
}
function entered(){
  const bad=inputs.find(x=>!x.validity.valid)
  by('form-error').hidden=!bad
  by('answer-panel').hidden=!!bad
  if(bad){
    set('form-error','Enter a whole number from '+fmt(+bad.min)+' to '+fmt(+bad.max)+' for '+bad.parentElement.firstChild.textContent.toLowerCase()+'.')
    return
  }
  const values=inputs.map(n=>n.valueAsNumber)
  const n=values.pop(),z=fit(values,n)
  const failed=labels.filter((_,i)=>z.failed[i])
  const tight=labels.filter((_,i)=>z.bound[i]===z.maximum)
  set('max-blocks',z.maximum)
  set('total-warps',fmt(z.maximum*z.w)+' resident warps')
  const count=n===1?'1 block':n+' blocks'
  set('verdict',failed.length?count+' would exceed the limit for '+failed.join(' and ').toLowerCase()+'.':
    count+(n===1?' fits. ':' fit. ')+'Limited by '+tight.join(', ').toLowerCase()+'.')
  by('verdict').className=failed.length?'orange':''
  set('rounding','Each block uses '+z.w+(z.w===1?' warp':' warps')+', '+fmt(z.w*z.warp)+' allocated registers and '+fmt(z.alloc)+' bytes of shared storage including the 1,024-byte reserve.')
  const view=by('resource-bars')
  view.replaceChildren()
  for(let i=0;i<6;i++){
    const row=node('div'),v=z.needed[i],max=z.available[i],end=z.bound[i]
    const title=node('span',captions[i])
    row.append(title,bar('meter',v,max,end===z.maximum),node('span',fmt(v)+' / '+fmt(max),'amount'),node('span',end===null?'Unused':end+' block'+(end===1?'':'s'),'bound'))
    view.append(row)
  }
  by('slices').replaceChildren()
  for(const w of z.partitions){
    const r=w*z.warp,box=node('div',fmt(w)+(w===1?' warp':' warps')+' · '+fmt(r)+' regs')
    box.append(bar('bank',r,16384,false))
    by('slices').append(box)
  }
  const impossible=n>32||z.w>z.budget[1]
  set('inverse',impossible?'That block count already exceeds the block or warp ceiling. Reducing register or shared use alone cannot make it fit.':
    'At '+count+' the separate limits are '+fmt(z.budget[2])+' registers per thread, '+fmt(z.budget[3])+' shared bytes per block, '+fmt(z.budget[4])+' barriers and '+fmt(z.budget[5])+' virtual resources per block. Displayed limits stay within the input ranges.')
  by('use-budget').disabled=impossible
  by('over-budget').disabled=impossible||z.budget[3]>=232448
  by('try-max').disabled=z.maximum===0
  return z
}
function fill(v,scroll=false){
  inputs.forEach((x,i)=>{x.value=String(v[i])})
  entered()
  if(scroll)by('calculator').scrollIntoView({block:'start'})
}
function initFields(data){
  for(const el of inputs)el.addEventListener('input',entered)
  tap('edge',()=>fill(first))
  tap('edge-more',()=>fill([64,22,6273,2,0,32]))
  tap('split',()=>fill(testCases[2]))
  tap('warp',()=>fill([65,22,6272,2,0,32]))
  for(const [id,delta]of [['use-budget',0],['over-budget',1]])tap(id,()=>{
    const q=entered()
    if(q){by('storage').value=q.budget[3]+delta;entered()}
  })
  tap('try-max',()=>{const q=entered();if(q&&q.maximum){by('try-count').value=q.maximum;entered()}})
  for(const [i,row]of testCases.entries()){
    const button=node('button',labels[i])
    button.onclick=()=>fill(row,true)
    line(by('examples'),[button,...row,fit(row.slice(0,5),row[5]).maximum])
  }
  const select=by('archive-row')
  for(const [i,row]of data.archive.entries()){
    const opt=node('option',row.slice(0,4).map(fmt).join(' · ')+'   ('+fmt(row[6])+'×)')
    opt.value=i
    select.append(opt)
  }
  const archived=()=>data.archive[+select.value]
  function note(){
    const [,,,,k,,n]=archived()
    set('row-info',fmt(n)+(n===1?' archived launch.':' archived launches.')+' The driver and formula both give '+k+(k===1?' block':' blocks')+' per SM.')
  }
  select.onchange=note
  tap('load-row',()=>{
    const [t,r,a,b,k]=archived()
    fill([t,r,a+b,1,0,Math.max(k,1)],true)
  })
  note()
  entered()
}
function initGame(data,models){
  let log=[],seen=0,active=967
  const grids=['exact-grid','lower-grid'].map(id=>{
    const all=models.map(()=>node('i'))
    by(id).append(...all)
    return all
  })
  const choose=by('mode'),secret=by('secret')
  const all=models.map((_,i)=>i)
  function draw(){
    const nodeAt=log[seen-1]
    const x=nodeAt?.exact??all,y=nodeAt?.atLeast??all
    ;[x,y].forEach((v,j)=>{
      const set=new Set(v)
      grids[j].forEach((cell,k)=>cell.classList.toggle('on',set.has(k)))
    })
    set('survive',fmt(x.length)+' / 972')
    set('compatible',fmt(y.length)+' / 972')
    set('query-number',seen+' of '+log.length+' replies')
    by('back').disabled=seen===0
    by('next').disabled=by('last').disabled=seen===log.length
    const mode=choose.value
    let sentence=seen===0?'All models are still possible.':
       x.length===1?'The exact replies identify rule '+x[0]+'.':
       'The exact replies leave '+x.length+' possible rules.'
    if(mode==='confirm'&&seen){
      sentence=x.includes(967)?x.length===1?'The exact replies uniquely confirm rule 967.':'Rule 967 still agrees with every exact reply.':'The exact replies exclude rule 967.'
    }
    set('outcome',sentence+(seen?' The same readings as lower bounds '+(y.includes(967)?'still allow':'exclude')+' rule 967.':''))
    for(const [i,row]of Array.from(by('tests').children).entries()){
      row.className=i===seen-1?'focus':i>=seen?'pending':''
      row.querySelector('button').setAttribute('aria-pressed',String(i+1===seen))
      for(let j=1;j<row.cells.length;j++)row.cells[j].textContent=i<seen?row.cells[j].dataset.value:'–'
    }
    by('values').replaceChildren()
    const exact=surviving(models,x),lower=surviving(models,y)
    const format=a=>a.map(fmt).join(' · ')
    fields.forEach((key,i)=>line(by('values'),[key,format(data.controls[i]),models[active][i],format(exact[i]),format(lower[i])]))
  }
  function update(){
    if(!secret.validity.valid){
      set('description','Choose a whole number from 0 through 971. The last valid result is shown below.')
      return
    }
    const mode=choose.value,key=+secret.value
    active=key
    log=probe(data,models,mode,key)
    seen=log.length
    document.querySelectorAll('[data-mode]').forEach(a=>{if(a.dataset.mode===mode)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})
    const m=models[key]
    set('description','Rule '+key+' uses '+m[0]+' blocks, '+m[1]+' warps, '+m[2]+' register partition'+(m[2]===1?'':'s')+', '+(m[3]===8?'an ':'a ')+m[3]+'-register unit, '+fmt(m[4])+' reserved bytes, '+m[5]+'-byte shared units and '+fmt(m[6])+' barrier slots. These replies are calculated.')
    by('tests').replaceChildren()
    log.forEach((q,i)=>{
      const jump=node('button','After '+(i+1))
      const row=line(by('tests'),[jump,...q.input,q.reply,q.exact.length,q.atLeast.length])
      for(let j=1;j<row.cells.length;j++)row.cells[j].dataset.value=row.cells[j].textContent
      row.onclick=()=>{seen=i+1;draw()}
    })
    draw()
  }
  tap('next',()=>{seen=Math.min(seen+1,log.length);draw()})
  tap('back',()=>{seen=Math.max(0,seen-1);draw()})
  tap('last',()=>{seen=log.length;draw()})
  choose.onchange=update
  secret.oninput=update
  tap('target',()=>{secret.value=967;update()})
  tap('pool',()=>{secret.value=models.findIndex(m=>m[2]===1&&m.every((v,j)=>j===2||v===data.target[j]));update()})
  tap('another',()=>{secret.value=((+secret.value||0)+227)%972;update()})
  document.querySelectorAll('[data-mode]').forEach(a=>a.addEventListener('click',()=>{choose.value=a.dataset.mode;update()}))
  update()
}
function initReports(data){
  function display(){
    const z=data[by('sweep').value],plot=by('bars')
    plot.replaceChildren()
    const print=i=>fmt(z.counts[i])+' descriptors ('+(100*z.counts[i]/z.n).toFixed(4)+'%) admit '+i+(i===1?' block.':' blocks.')
    function pick(i){
      for(const [j,c]of Array.from(plot.children).entries())c.setAttribute('aria-pressed',String(i===j))
      set('hist-info',print(i)+' Total tested · '+fmt(z.n))
    }
    const max=Math.log1p(Math.max(...z.counts))
    z.counts.forEach((n,i)=>{
      const button=node('button')
      button.title=print(i)
      button.setAttribute('aria-label',print(i))
      button.style.height=(100*Math.log1p(n)/max)+'%'
      button.onclick=()=>pick(i)
      plot.append(button)
    })
    pick(32)
  }
  by('sweep').onchange=display
  display()
}
function nav(){
  const items=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  function sync(){
    let pick=items[0]
    for(const a of items)if(by(a.hash.slice(1)).getBoundingClientRect().top<120)pick=a
    for(const a of items){
      if(a===pick)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    }
  }
  window.addEventListener('scroll',sync,{passive:true})
  sync()
}
function markers(data,s){
  const board=by('m-board'),plan=by('m-plan'),box=by('m-row')
  for(const b of Object.keys(s.boards))board.add(new Option('B300 '+b,b))
  board.disabled=board.options.length===1
  const current=()=>s.boards[board.value][plan.value]
  const desc=()=>data.inputs[plan.value==='confirm'?'second':'fixed']
  const options=()=>{
    box.replaceChildren()
    for(const [i,[tag,w,r,v,b]]of desc().entries())
      box.add(new Option(fmt(i+1)+' · '+fmt(32*w)+' threads · '+fmt(r)+' regs · '+fmt(v)+' B · '+b+(b===1?' barrier':' barriers'),i))
  }
  function draw(){
    const z=current(),i=Number(box.value),row=z.rows[i],a=row.best
    const cards=by('m-values')
    cards.replaceChildren()
    for(const [title,v]of [['Model limit',row.goal],['Driver limit',row.driver],['Joint overlap',row.top[2]??'—'],['Valid launches',row.valid+' / '+row.tries]]){
      const panel=node('div',title)
      panel.append(node('b',v))
      cards.append(panel)
    }
    by('m-evidence').hidden=!a
    if(a){
      const [j,k,grid,sm,n,g0,g1,c0,c1,list]=a
      set('m-detail','Launch '+(j+1)+' of '+z.cases+' · '+fmt(grid)+' blocks · SM '+sm+'. Across these launches the separate peaks were '+row.top[0]+' blocks on the global timer and '+row.top[1]+' on the SM clock. The largest number of SMs reaching the model limit in one launch was '+row.saturated+' of 148.')
      const chart=by('m-chart'),table=by('m-table')
      chart.replaceChildren();table.replaceChildren()
      const scales=[3,5].map(j=>{
        const base=Math.min(...list.map(x=>x[j])),end=Math.max(...list.map(x=>x[j+1]))
        return (v,w,label)=>{
          const bar=node(label)
          bar.style.left=(100*(v-base)/(end-base))+'%'
          bar.style.width=(100*(w-v)/(end-base))+'%'
          return bar
        }
      })
      for(const r of list){
        const [id,unit,,g,h,x,y]=r
        const linebox=node('div',fmt(id),'block-track')
        for(const [axis,v,w,left,right]of [[0,g,h,g0,g1],[1,x,y,c0,c1]]){
          const track=node('span'),place=scales[axis]
          track.append(place(v,w,'i'),place(left,right,'b'))
          linebox.append(track)
        }
        chart.append(linebox)
        line(table,[id,unit,g,h,x,y])
      }
      set('m-band',n+' blocks share '+fmt(g1-g0)+' global timer units and '+fmt(c1-c0)+' SM ticks.')
      set('m-slack','Half-open intervals overlap if every start precedes every end. Moving each endpoint independently by up to '+fmt(row.radius[0])+' global units and '+fmt(row.radius[1])+' SM ticks preserves that test. These are tolerances of the recorded intervals. The actual counter errors are unknown.')
    }else set('m-detail','No valid overlap witness for this setting.')
    const body=by('m-tests'),driver=z.models.driverModels,markers=z.models.markerModels
    body.replaceChildren()
    const count=ids=>ids.length===1?'Rule '+ids[0]:fmt(ids.length)+' rules'
    for(const k of Object.keys(driver)){
      const name=+k===z.conditions?'All '+k:'First '+k
      line(body,[name,count(driver[k].equal),count(markers[k].lower),count(markers[k].equal)])
    }
    const adap=z.adaptive?' The adaptive test used '+z.adaptive.path.length+' driver queries and reported rule '+z.adaptive.candidate+'.':''
    set('m-api','The last column shows the effect of assuming that the largest observed overlap is also an upper bound. That extra assumption needs separate evidence.'+adap)
  }
  board.onchange=box.onchange=draw
  plan.onchange=()=>{options();draw()}
  const focus=n=>{plan.value='confirm';options();box.value=n;draw()}
  tap('m-first',()=>focus(0));tap('m-next',()=>focus(37))
  tap('m-reg',()=>focus(1));tap('m-mem',()=>focus(2));tap('m-bar',()=>focus(3))
  tap('m-check',()=>{
    const [,w,r,v,b,n]=desc()[Number(box.value)]
    fill([32*w,r,v,b,0,n],true)
  })
  options();draw()
}
async function showMarkers(data){
  try{
    const {auditMarkers}=await import('./markers.mjs')
    const r=await fetch('./samples.json')
    if(!r.ok)throw Error('HTTP '+r.status)
    const s=await r.json()
    auditMarkers(data,s)
    markers(data,s)
    by('marker-wait').hidden=true
    by('marker-live').hidden=false
  }catch(e){
    set('marker-wait','Could not verify the hardware evidence. '+e.message)
    by('marker-wait').classList.add('warning')
  }
}
async function boot(){
  const res=await fetch('./designs.json')
  if(!res.ok)throw Error('HTTP '+res.status)
  const data=await res.json(),models=laws(data.controls)
  validate(data,models)
  initFields(data)
  initGame(data,models)
  initReports(data)
  showMarkers(data)
  set('archive-sha',data.designs)
  by('loading').hidden=true
  nav()
}
boot().catch(e=>{set('loading','The data checks could not finish. '+e.message);by('loading').classList.add('warning')})
