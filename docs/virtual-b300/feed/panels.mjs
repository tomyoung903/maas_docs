import {stress,separation,mape} from './design.mjs'
export function setDesign({$,node,stat,fmt},dict,modes,options){
  $('probeA').replaceChildren(...options())
  $('probeB').replaceChildren(new Option('Skip second case',''),...options())
  const qNow=()=>$('q').valueAsNumber
  let following=true,cache
  function design(){
    const q=qNow()
    $('noise').textContent='±'+q+' ns'
    $('answer').textContent=q<=50?'Minimum · 2 timings. A single test always leaves an exact tie.':q<=150?
      'Minimum · 3 timings. Two can still leave a tie even when the second test depends on the first answer.':
      'Impossible · even all 266 tests together can leave a pair of rules indistinguishable.'
    if(following){
      $('probeA').value=q<=50?2286:22
      $('probeB').value=q<=50?'':4587
      $('k').value=q<=50?2:5
    }
    $('choose').textContent=q<=150?'Use proven design':'Try boundary design'
    const k=$('k').valueAsNumber
    if(!Number.isSafeInteger(k)||k<0||k>64){
      $('scheme').hidden=true
      $('k').setCustomValidity('Enter a whole number from 0 to 64.')
      $('k').reportValidity();return
    }
    $('k').setCustomValidity('')
    const ids=Array.from(new Set([$('probeA').value,$('probeB').value].filter(Boolean).map(Number)))
    const inputs=ids.map(i=>dict.get(i)),names=ids.map(i=>'#'+i)
    if(k){
      if(cache?.k!==k)cache={k,...stress(modes,k)}
      inputs.push(cache);names.push('Copy × '+k)
      $('stress').textContent=fmt(k*4)+' matrix instructions and '+fmt(k*36)+' direct copies · '+fmt(cache.ticks[3])+' ticks separate, '+fmt(cache.ticks[4])+' shared.'
    }else $('stress').textContent='Archive only. Even all 202 shapes distinguish at most 16 of the 20 rules.'
    const {pass,gap,x,y,radius,answers}=separation(inputs,q)
    stat('separation',[['Distinct tests',inputs.length],['Pairs separated',fmt(pass)+' / 190'],['Minimum gap',fmt(gap)+' ns'],['Tolerates',radius<0?'Exact tie':'±'+fmt(radius)+' ns']])
    const intro=pass===190?'All rules separated. Tightest pair':'Unresolved pair'
    $('reason').replaceChildren(intro+' · ',node('code',modes[x]),' and ',node('code',modes[y]),'.')
    const tab=$('nearest');tab.replaceChildren()
    inputs.forEach(({ns},j)=>{
      const a=ns[x],b=ns[y],d=Math.abs(a-b),ok=d<=2*q
      const tr=tab.insertRow()
      tr.append(node('th',names[j]),node('td',fmt(a)),node('td',fmt(b)),node('td',fmt(d)),node('td',ok?fmt(answers[j])+' ns':'None',ok?'orange':'green'))
    })
    $('scheme').hidden=false
  }
  $('q').oninput=design
  $('choose').onclick=()=>{following=true;design()}
  for(const btn of document.querySelectorAll('button[data-q]'))btn.onclick=()=>{$('q').value=btn.dataset.q;design()}
  for(const id of ['probeA','probeB','k'])$(id).oninput=()=>{following=false;design()}
  design()
}
export function setResults({$,node},rows,modes){
  const groups=[['apart','None'],['reads','Reads'],['stores','Reads and stores'],['together','Reads, stores and copies'],['sequential','All clients · sequential']]
  for(const [kind,title]of groups){
    const tr=$('errors').insertRow()
    tr.append(node('th',title))
    for(const start of ['local-shared','local-split','stream-shared','stream-split']){
      const name=start+'-'+kind,i=modes.indexOf(name)
      if(i<0)throw Error('Policy missing')
      const e=mape(rows,row=>row.ns[i])
      const td=node('td',e.toFixed(4)+'%',i===19?'primaryCell':'')
      td.title=name;tr.append(td)
    }
  }
}
export function setService({$,stat,fmt}){
  function render(){
    const d=$('width').valueAsNumber
    $('length').textContent=d
    const deadline=d+48+32*Math.floor((d-1)/4)
    stat('guarantee',[['Consecutive · latest start',d<=4?fmt(47+d)+' ticks':'Unbounded'],['Split · latest finish',fmt(deadline)+' ticks']])
    $('queueText').textContent=d<=4?'The minimum gap holds the transfer. A 48-tick window starting after '+(d-1)+' free ticks forces this longest wait.':
      'Four free ticks between reservations cannot hold '+d+' consecutive ticks. If the request can pause and resume, it can use every free beat.'
  }
  $('width').oninput=render
  for(const btn of document.querySelectorAll('button[data-width]'))btn.onclick=()=>{$('width').value=btn.dataset.width;render()}
  render()
}
