import {checked,title,label,count,ns,pct,scores,members,grouped,methods,machines,downloads,dims,delta} from './numbers.mjs'
import {graph} from './plot.mjs'
const $=id=>document.getElementById(id)
const put=(id,s)=>{$(id).innerHTML=s}
const entry=(k,v)=>'<option value="'+k+'">'+v+'</option>'
const data=async k=>{
  const r=await fetch(k+'.json')
  if(!r.ok)throw Error('Could not fetch '+k+' ('+r.status+')')
  return r.json()
}
const info=items=>'<dl>'+items.map(([key,val])=>'<dt>'+key+'</dt><dd>'+val+'</dd>').join('')+'</dl>'
const checks=['group','op','mode','q','pick','reset','order','basis','pair','run']
function enabled(b){for(const id of checks)$(id).disabled=!b}
const links=[...document.querySelectorAll('.rail a[href^="#"]')]
const highlight=()=>{
  const active=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=95).at(-1)||links[0]
  links.forEach(a=>{if(active===a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',highlight,{passive:true});highlight()
const figure=graph($('chart'),$('tip'),choose)
let all,active,point,groups,detail,mode='stream',worker,link
function cancel(){
  if(worker){worker.terminate();worker=null}
  $('abort').hidden=true
  $('run').disabled=false
}
function release(){
  if($('run').disabled)cancel()
  if(link){URL.revokeObjectURL(link);link=null}
  $('source').hidden=true;$('source').open=false
  $('source').querySelector('pre').textContent=''
  $('result').textContent=''
  $('run').disabled=false
}
function fail(err){
  $('result').textContent='Replay stopped. '+err
  cancel()
}
function play(){
  const id=point.id
  release();$('run').disabled=true;$('abort').hidden=false
  $('result').textContent='Checking the program and running both clocks…'
  try{
    if(!worker){
      worker=new Worker(new URL('./runner.mjs',import.meta.url),{type:'module'})
      const current=worker
      worker.onerror=e=>{if(current===worker)fail(e.message||'Use the offline replay if the browser blocks workers.')}
      worker.onmessage=e=>{
        const {id,result:x,hash,source,error,progress}=e.data
        if(point?.id!==id||current!==worker)return
        if(progress!=null){
          $('result').textContent='Running both clocks · '+pct(progress,1)+' of '+(point.engine==='radix'?'waves':'scheduled events')+' complete'
          return
        }
        $('abort').hidden=true
        if(error)return fail(error)
        const ok=x.stream===point.stream&&x.local===point.local
        const fields=[['Streaming',ns(x.stream)],['Local',ns(x.local)],['Core ticks',count(x.ticks)],['Local ticks',count(x.localTicks)],['Request bytes',count(x.bytes)]]
        for(const [k,n] of Object.entries({issues:'Warp instructions',localIssues:'Local instructions',probes:'Late checks per pair',localProbes:'Local late checks per pair',mma:'Matrix instructions',ops:'Matrix operations',waves:'Waves',barriers:'Barrier arrivals',tasks:'Matrix tiles',workers:'Workers',blocks:'Blocks',remote:'Remote operations'}))if(x[k]!=null)fields.push([n,count(x[k])])
        put('result','<b class="'+(ok?'green':'orange')+'">'+(ok?'Both clocks match the saved predictions.':'Clock mismatch. Inspect the input.')+'</b>'+info(fields)+'<span class="muted">Program SHA-256 · '+hash.slice(0,14)+'…</span>')
        $('source').querySelector('pre').textContent=source.length>6144?source.slice(0,6144)+'\n… Preview ends here. Download all '+count(source.length)+' bytes below.':source
        link=URL.createObjectURL(new Blob([source],{type:'text/plain'}))
        $('save').href=link;$('save').download='virtual-input-'+id+'.txt'
        $('run').disabled=false;$('source').hidden=false
      }
    }
    worker.postMessage(id)
  }catch(e){fail(e.message)}
}
function choose(id){
  release()
  const x=point=active.find(r=>r.id===id)||active[0]
  $('replay').hidden=!x?.browser
  $('pick').disabled=!x
  if(!x){put('card','<p>No inputs match. Try another filter.</p>');return}
  $('pick').value=x.id;figure.pick(x.id)
  const err=delta(x,mode)
  const note=methods[x.engine]?'<p><a href="'+methods[x.engine]+'">Model details ↗</a> · <a href="'+downloads[x.engine]+'" download>Original files ↓</a></p>':''
  const v=x.samples
  put('card','<h3>'+title(x.op)+'</h3><div class="muted">'+machines[x.engine]+' · Batch '+(1+x.source)+' · '+x.ng+' kernel'+(x.ng===1?'':'s')+'</div>'+
    info([['GPU median',ns(x.y)],[mode==='stream'?'Streaming':'Local service',ns(x[mode])],['Signed error','<b class="'+(10*Math.abs(x[mode]-x.y)<=x.y?'green':'orange')+'">'+(err>0?'+':'')+pct(err)+'</b>'],['Trial range',count(v[0])+'–'+ns(v.at(-1))],['Shape keys',dims(x)]])+
    (x.engine==='radix'?'<p class="warning">Replacement top-k values. Excluded from the main score.</p>':'')+
    '<details><summary>All '+v.length+' trials in ns</summary><span class="times">'+v.join(' · ')+'</span></details>'+note+
    '<p><a href="?case='+x.id+'#explore">Direct link to #'+x.id+' ↗</a></p>')
}
function draw(id){
  mode=$('mode').value
  const group=$('group').value,op=$('op').value
  const q=$('q').value.toLowerCase().trim().replaceAll(',','')
  const rows=members(all,group)
  const exact=groups.some(g=>g.op===q)
  active=rows.filter(x=>(!op||x.op===op)&&
   (q.startsWith('#')?'#'+x.id===q:exact?x.op===q:x.search.includes(q)))
  const list=active.map(x=>entry(x.id,label(x))).join('')
  put('pick',list)
  if(active.length){
    const z=scores(active,mode)
    const stats=[[count(z.count),'inputs'],[count(z.trials),'trials'],[pct(z.mape),'MAPE'],[pct(z.median),'median error'],[count(z.within),'within 10%'],[count(z.early),'early']]
    put('overview',stats.map(([n,key])=>'<span><b>'+n+'</b> '+key+'</span>').join(''))
  }else $('overview').textContent='No matching inputs'
  figure.update(active,mode)
  choose(id??point?.id)
}
function groupOptions(op=''){
  const ops=[...new Set(members(all,$('group').value).map(x=>x.op))].sort((a,b)=>title(a).localeCompare(title(b)))
  put('op',entry('','All operations')+ops.map(x=>entry(x,title(x))).join(''))
  if(ops.includes(op))$('op').value=op
}
function jump(group='matched',op='',id=null){
  $('group').value=group;$('q').value='';$('mode').value='stream'
  groupOptions(op);draw(id??0)
}
function openCase(id){
  if(!all[id])return
  jump(all[id].engine==='radix'?'radix':'matched','',id)
}
function byOp(){
  const k=$('order').value
  const order=[...groups].sort((a,b)=>k==='name'?a.name.localeCompare(b.name):b[k]-a[k])
  put('ops',order.map(g=>{
    const p=g.op==='fi_topk'
    return '<tr class="'+(p?'proxy':'')+'"><th><button data-op="'+g.op+'">'+g.name+(p?' · proxy':'')+'</button></th><td>'+count(g.count)+'</td><td><div class="opsbar"><b><i style="width:'+pct(g.mape)+'"></i></b><span>'+pct(g.mape)+'</span></div></td><td>'+pct(g.local)+'</td><td>'+g.early+'</td><td>'+g.within+'</td></tr>'
  }).join(''))
}
function pairOptions(){
  const pairs=detail[$('basis').value].allpairs
  put('pair',pairs.map(([i,j,b,a],k)=>entry(k,title(all[i].op)+' · #'+j+' and #'+i+' · '+pct((b-a)/(a+b)))).join(''))
  showPair()
}
function showPair(){
  const field=$('basis').value
  const [i,j,b,a]=detail[field].allpairs[+$('pair').value]
  const xs=[all[j],all[i]]
  const left=Math.min(...xs.map(x=>x.samples[0])),right=Math.max(...xs.map(x=>x.samples.at(-1)))
  const position=v=>5+90*(v-left)/(right-left)
  const isMedian=field==='medians'
  put('pairview',xs.map((x,k)=>{
    const s=x.samples
    return '<div class="entry"><a data-case="'+x.id+'" href="#explore"><strong>#'+x.id+' · '+dims(x)+'</strong><small>Batch '+(x.source+1)+' · '+s.length+' trials</small></a>'+
     '<div class="track">'+[25,50,75].map(q=>'<span class="tick" style="left:'+q+'%"></span>').join('')+
      '<i class="'+(k?'purple':'teal')+'" style="left:'+position(s[0])+'%;width:'+(position(s.at(-1))-position(s[0]))+'%"></i><b style="left:'+position(x.y)+'%"></b></div>'+
     '<span>'+ns(x.y)+'<small>'+count(s[0])+'–'+ns(s.at(-1))+'</small></span></div>'
  }).join('')+'<div class="muted">Each bar covers one trial range. White marks the median. Both cases have identical virtual instructions and predict '+ns(xs[0].stream)+' with streaming.</div>')
  put('pairnote','<strong>At least '+(Math.floor(1000000*(b-a)/(b+a))/10000).toFixed(4)+'%'+' error on one case</strong><p>The '+(isMedian?'medians':'nearest endpoints')+' differ by '+ns(b-a)+'. Dividing that gap by their sum gives '+count(b-a)+' / '+count(b+a)+'. This bound holds even if the predictor can choose any one time for this pair.</p>')
}
async function boot(){
  enabled(false)
  const [rows,gaps]=await Promise.all([data('rows'),data('gap')])
  all=checked(rows);detail=gaps;groups=grouped(all)
  enabled(true)
  $('group').onchange=()=>{groupOptions();$('q').value='';draw()}
  for(const k of ['op','mode'])$(k).onchange=()=>draw()
  $('q').oninput=()=>draw()
  $('reset').onclick=()=>jump()
  $('pick').onchange=()=>choose(+$('pick').value)
  $('run').onclick=play
  $('abort').onclick=()=>{cancel();$('result').textContent='Replay cancelled.'}
  $('order').onchange=byOp
  $('ops').onclick=e=>{
    const op=e.target.closest('button')?.dataset.op
    if(op){jump(op==='fi_topk'?'radix':'matched',op);$('explore').scrollIntoView()}
  }
  for(const a of document.querySelectorAll('a[data-group]'))a.onclick=()=>jump(a.dataset.group)
  for(const a of document.querySelectorAll('.archive-links a[data-case]'))a.onclick=()=>openCase(+a.dataset.case)
  $('pairview').onclick=e=>{const a=e.target.closest('[data-case]');if(a)openCase(+a.dataset.case)}
  $('basis').onchange=pairOptions
  $('pair').onchange=showPair
  $('same').onclick=()=>{
    $('basis').value='ranges';pairOptions()
    $('pair').value=detail.ranges.allpairs.findIndex(([i,j])=>all[i].source===all[j].source)
    showPair()
  }
  byOp();pairOptions()
  const requested=Number(new URLSearchParams(location.search).get('case'))
  openCase(all[requested]?requested:0)
  if(location.hash==='#explore'&&requested) $('explore').scrollIntoView()
}
boot().catch(e=>{
  $('error').hidden=false;$('error').textContent='Could not load the archive. '+e.message
  $('overview').textContent='Charts unavailable. See the download below.'
})
