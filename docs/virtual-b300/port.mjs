import {explore} from './issuer.mjs'
const $=s=>document.getElementById(s)
const keys=['pW','pL','pS','pR']
const val=id=>Number($(id).value)
const colors=['#00675c','#49558d','#904921','#47682d','#18567b','#8b4160','#646142','#654080']
const show=(id,x)=>$(id).textContent=x
const ns=x=>x.toLocaleString('en-US')
function setup(data){
  const buttons=[...document.querySelectorAll('[data-port]')]
  let start=0,tracks,ex
  function windowAt(t){
    start=t
    $('pT').value=String(t)
    show('portWindow','Ticks '+start+'–'+(start+27))
    $('portTracks').replaceChildren()
    for(const [label,row]of tracks){
      const title=document.createElement('div')
      title.className='prow'
      title.innerHTML='<span>'+label+'</span><small><b>'+ns(row.tick)+' ticks</b> · '+ns(row.idle)+' idle</small>'
      const line=document.createElement('div')
      line.className='pslots'
      line.setAttribute('role','img')
      const desc=[]
      for(let k=t;k<t+28;k++){
        const box=document.createElement('span'),d=row.slots[k]
        let txt
        if(d){
          box.dataset.lane=d.id
          box.style.setProperty('--lane',colors[d.id%colors.length])
          box.textContent=d.id
          txt='warp '+d.id+', instruction '+(d.pc+1)
          desc.push(d.id)
        }else if(k<row.tick){box.className='idle';txt='idle';desc.push('idle')}
        else{txt='complete';desc.push('end')}
        box.title='Tick '+k+' · '+txt
        line.append(box)
      }
      line.setAttribute('aria-label',label+' grants, starting at tick '+t+'. '+desc.join(', '))
      $('portTracks').append(title,line)
    }
  }
  function evaluate(){
    const values=keys.map(val),[w]=values,mode=$('portCode').value
    for(const k of keys)show(k+'v',val(k))
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.port===values.join(',')))
    ex=explore(data,mode,...values)
    const short=w<4?'Same rotation':w>6?'Checked rotation':'Reordered start'
    tracks=[['Fixed rotation',ex.cyclic],['Earliest ready',ex.first],[short,ex.staggered]]
    for(const [,row]of tracks){
      row.slots=[]
      for(const ev of row.issued)row.slots[ev.tick]=ev
    }
    if(w<4||w>6)tracks.pop()
    const best=Math.min(...tracks.map(([,r])=>r.tick))
    const min=ex.floor
    const verdict=$('portVerdict')
    verdict.dataset.kind=min===best?'pass':'open'
    if(w<4){
      verdict.textContent='No order can fill this port. '+ns(ex.n)+' issues need at least '+ns(min)+' ticks, leaving at least '+ns(min-ex.n)+' idle. The fastest order shown uses '+ns(best)+' ticks.'
    }else if(ex.theorem){
      const saved=ex.cyclic.tick-ex.staggered.tick
      verdict.textContent='Lean proves the minimum is '+ns(ex.n)+' ticks for these inputs. '+
        (w>=7?'Fixed rotation already reaches it.': 'Reordering the start saves '+ns(saved)+' ticks over fixed rotation and fills every slot.')
    }else if(min===best){
      verdict.textContent='The computed schedule reaches the lower bound of '+ns(best)+' ticks. These inputs fall outside the regions proved for the supplied orders.'
    }else{
      verdict.textContent='The lower bound is '+ns(min)+' ticks. The fastest schedule shown uses '+ns(best)+'. Whether the gap can be reduced is open for these inputs.'
    }
    const max=Math.max(...tracks.map(([,s])=>s.tick))-28
    $('pT').max=max
    windowAt(0)
  }
  for(const k of keys)$(k).addEventListener('input',evaluate)
  $('portCode').addEventListener('change',evaluate)
  $('pT').addEventListener('input',()=>windowAt(val('pT')))
  for(const b of buttons)b.onclick=()=>{
    const v=b.dataset.port.split(',')
    keys.forEach((k,i)=>$(k).value=v[i])
    evaluate()
  }
  evaluate()
}
fetch(new URL('ports.json',import.meta.url)).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setup).catch(()=>{
  show('portVerdict','Unable to load the scheduling example. Download the Lean replay to run the checks locally.')
})
