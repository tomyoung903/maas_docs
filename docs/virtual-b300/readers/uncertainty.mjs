import {fetchVerified,summary,tableDigest} from './projection.mjs'
import {fmt,tid,warps} from './evidence.mjs'
const $=s=>document.getElementById('tc-'+s)
const ticks=n=>fmt(n)+' tick'+(n===1?'':'s')
const feature=['device','warps','start']
const button=$('verify')
function display(view,k){
  const {selected:raw,q,anchors,excluded,hist}=view.solutions[k-1]
  const {groups,collisions,variation}=view
  const cell=(a,b)=>'<div><strong>'+a+'</strong>'+b+'</div>'
  $('summary').innerHTML='<div class="tc-grid">'+cell(ticks(q),'Minimum worst-case error')+
    cell(fmt(collisions),'Inputs seen again')+cell(fmt(variation),'With different times')+'</div>'+
    '<p class="muted">The 37,146 launches form '+fmt(groups)+' distinct inputs. '+fmt(hist.at(-1)[1])+
    (hist.at(-1)[1]===1?' input needs':' inputs need')+' the full '+ticks(q)+' of tolerance.</p>'
  const u=raw[0]
  $('input').textContent='Width '+u.width+' · mask '+tid(u.mask)+' · '+fmt(u.rounds)+' rounds'
  const low=Math.min(raw[0].ticks,anchors[0]),high=Math.max(low+1,raw.at(-1).ticks,...anchors.map(x=>x+2*q))
  const pos=x=>100*(x-low)/(high-low)
  const marks=anchors.map(x=>'<span class="band" style="left:'+pos(x)+'%;width:'+(pos(x+2*q)-pos(x))+'%"></span>').join('')
  $('chart').innerHTML=raw.map(r=>'<div class="tc-reading"><span>'+r.board+' · run '+(1+r.rep)+'</span><span class="track">'+
    marks+'<i class="tc-'+r.board.toLowerCase()+'" style="left:'+pos(r.ticks)+'%"></i></span><b>'+fmt(r.ticks)+'</b></div>').join('')+
    '<div class="rd-caption"><span>'+fmt(low)+' ticks</span><span>Dots show runs · teal spans show coverage</span><span>'+fmt(high)+' ticks</span></div>'
  const centers=anchors.map(x=>fmt(x+q))
  $('limit').innerHTML=q?('At ±'+ticks(q-1)+', the '+excluded.length+' times <b>'+excluded.map(fmt).join(' · ')+
    '</b> are too far apart for '+k+' prediction'+(k===1?'':'s')+'. At ±'+ticks(q)+', this input is covered by <b>'+centers.join(' · ')+'</b>.'):
    'With this many choices every distinct time can be listed exactly for each input. No future run is guaranteed to match.'
  $('records').innerHTML='<p>Logical warps '+warps(u.mask).join(', ')+' · SM '+u.sm+'</p>'+raw.map(r=>
    '<div><b>Board '+r.board+' · run '+(1+r.rep)+' · record '+r.idx+' (zero-based)</b><br>Warp IDs <code>'+r.warp.join(', ')+
    '</code><br>Starts <code>'+r.entry.join(', ')+'</code><br>Ends <code>'+r.end.join(', ')+'</code></div>').join('')
}
function setup(book){
  const controls=feature.map($)
  const refresh=()=>{
    const v=controls.reduce((s,input,i)=>s+(input.checked?1<<i:0),0)
    const a=book.features[v],list=$('k'),k=Math.min(+list.value||1,a.solutions.length)
    list.replaceChildren(...a.solutions.map(({k})=>new Option(k===1?'1 time':k+' times',k)))
    list.value=k
    display(a,k)
  }
  for(const input of [...controls,$('k')])input.onchange=refresh
  for(const b of ['reset','all'])$(b).onclick=()=>{
    for(const c of controls)c.checked=b==='all'
    $('k').value=1;refresh()
  }
  refresh()
  $('wait').hidden=true;$('live').hidden=false
  button.disabled=false
  button.onclick=()=>{
    button.disabled=true
    $('state').textContent='Verifying the raw timestamps…'
    const w=new Worker(new URL('./check-worker.mjs',import.meta.url),{type:'module'})
    const fail=()=>{
      w.terminate();button.disabled=false
      $('state').textContent='Verification failed. Retry or use the downloadable checks.'
    }
    w.onerror=fail
    w.onmessage=({data:d})=>{
      if(d.error)return fail()
      $('state').textContent='Checked '+d.views+' of 8 views · '+d.checks+' of 36 exact bounds.'
      if(d.views===8){w.terminate();button.disabled=false;$('state').textContent='Verified all 37,146 launches and 36 bounds in 8 views.'}
    }
    w.postMessage(book)
  }
}
fetchVerified('cover.json',tableDigest).then(summary).then(setup).catch(e=>{
  $('wait').textContent='The timing certificate did not load. Use the offline archive below.';console.error(e)
})
