import {input,typed,compiled,issue,list} from './warp.mjs'
const $=id=>document.getElementById(id),pick=id=>$(id).value,num=id=>+pick(id)
const put=(id,v)=>{$(id).textContent=v},html=(id,v)=>{$(id).innerHTML=v}
const listen=(id,e,f)=>$(id).addEventListener(e,f),click=(id,f)=>listen(id,'click',f)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=x=>x.toLocaleString('en-US'),counts=[1,4,8,16,32,64]
const modes=['reload','reuse','one'],names=['Load B twice','Reuse B','Reuse B + zero']
const stat=(t,v)=>'<span>'+t+' <b>'+fmt(v)+'</b></span>'
const regName=i=>i>=256?'UR'+(i-256):i===255?'RZ':'R'+i
const opts=(id,arr,value)=>{$(id).replaceChildren(...arr.map(x=>new Option(x,x)));$(id).value=value}
const fit=(x,l,h)=>Math.min(h,Math.max(l,x))
const q=new URLSearchParams(location.search)
let ops,xy,tf,sf,f,lane=0,k,historyData,selected
const program=(k,mode)=>ops['warp_'+mode+'_'+k]
const activated=()=>pick('level')==='sass'
function alterK(value){
  k=value;xy=input(k);$('depth').value=k
  opts('term',list(k,i=>i),0)
}
function editFields(){
  const j=num('term')
  put('labelA','A[0, '+j+']')
  put('labelB','B['+j+', '+lane+']')
  $('a').value=xy.A[0][j];$('b').value=xy.B[j][lane]
  const out=tf.at(-1).out
  put('answer','At completion, lane '+lane+' stores '+fmt(out[0][lane])+' and '+fmt(out[1][lane])+'. K changes reset the inputs.')
}
function interpret(start){
  const p=program(k,pick('variant'))
  tf=typed(p.isa,xy);sf=compiled(p.sass,xy)
  f=activated()?sf:tf
  const intro=f.findIndex(x=>x.op==='M')+1
  $('position').max=f.length
  $('position').value=start===undefined?intro:fit(start,0,f.length)
  put('dimensions','A  2 × '+k+'    ·    B  '+k+' × 32    →    C  2 × 32    ·    One warp of 32 lanes')
  put('check',tf.length+' typed steps · '+sf.length+' compiled instructions · All 64 outputs checked')
  editFields();draw()
}
function go(pos){
  $('position').value=fit(pos,0,f.length)
  draw()
}
function draw(){
  const pos=num('position'),s=f[pos-1]
  const offset=fit(pos-4,0,Math.max(0,f.length-7))
  put('pc',pos+' / '+f.length)
  put('which','Lane '+lane)
  put('inspectorLabel',activated()?'Instruction effect':'After this step')
  html('code',f.slice(offset,offset+7).map((r,i)=>{
    const n=i+offset+1
    return '<button data-step="'+n+'" class="'+(n===pos?'selected':'')+'" title="'+esc(r.text)+'"><span>'+n+'</span><b>'+esc(r.text)+'</b></button>'
  }).join(''))
  const regs=s?.regs??[null,null,null,null],out=s?.out??[null,null]
  let effect=''
  if(!activated()){
    const field=(label,v,klass)=>'<div class="'+klass+'"><i>'+label+'</i><b class="'+(v?'':'empty')+'">'+(v?fmt(v[lane]):'—')+'</b></div>'
    html('registers',regs.map((v,i)=>field('R'+i,v,s?.write===i?'dst':s?.read.includes(i)?'src':'')).join('')+
      out.map((v,i)=>field('C'+i,v,s?.op==='W'&&s.mem[1]===i?'dst':'')).join(''))
    effect=s?.note??'Nothing has issued. All four registers and both output rows are empty.'
    if(s?.op==='M'){
      const prev=f[pos-2].regs,[a,b,z]=s.read.map(i=>prev[i][lane])
      effect='Lane '+lane+' writes R'+s.write+' with '+fmt(a)+' × '+fmt(b)+' + '+fmt(z)+' = '+fmt(s.value[lane])+'.'
    }
  }else{
    const field=(label,v)=>'<div class="fact"><i>'+label+'</i><b>'+esc(v)+'</b></div>'
    html('registers',field('Reads',s?.read.map(regName).join(', ')||'—')+
      field('Writes',s?.write.map(regName).join(', ')||'—')+
      field('Effect',s?.note??'Initial state')+field('Value',s?.value?fmt(s.value[lane]):'—'))
    effect=s?s.text:'Waiting at PC 0. The grid gives each warp one independent output tile.'
  }
  put('explain',effect)
  $('first').disabled=$('prev').disabled=pos===0
  $('end').disabled=$('next').disabled=pos===f.length
  html('ribbon',f.map((r,i)=>'<i class="'+r.op+(i>=pos?' unseen':'')+'"></i>').join(''))
  const values=s?.value
  put('vector',values?s.op==='W'?'Output row '+s.mem[1]:'Values written by this instruction':'No vector write at this step')
  $('lanes').classList.toggle('large',!!values?.some(x=>x>=1000))
  html('lanes',list(32,i=>'<button data-lane="'+i+'" title="Lane '+i+'" aria-pressed="'+(i===lane)+'"><span>'+i+'</span><strong>'+(values?values[i]:'—')+'</strong></button>').join(''))
  html('counters',stat('Loads',s?.loads??0)+stat('MACs',s?.macs??0)+stat('Read sectors',s?.rd??0)+stat('Write sectors',s?.wr??0))
  const query=new URLSearchParams({plan:pick('variant'),k,level:pick('level'),step:pos,lane})
  const changes=[]
  const base=input(k)
  for(let j=0;j<k;j++){
    if(xy.A[0][j]!==base.A[0][j])changes.push([j,-1,xy.A[0][j]])
    for(let l=0;l<32;l++)if(xy.B[j][l]!==base.B[j][l])changes.push([j,l,xy.B[j][l]])
  }
  if(changes.length)query.set('edits',JSON.stringify(changes))
  $('permalink').href='?'+query+'#machine'
}
function wire(){
  if(modes.includes(q.get('plan')))$('variant').value=q.get('plan')
  if(q.get('level')==='sass')$('level').value='sass'
  if(Number.isInteger(+q.get('lane')))lane=fit(+q.get('lane'),0,31)
  alterK(counts.includes(+q.get('k'))?+q.get('k'):8)
  try{
    const edits=JSON.parse(q.get('edits')??'[]')
    if(Array.isArray(edits))for(const edit of edits){
      if(!Array.isArray(edit)||edit.length!==3||!edit.every(Number.isInteger))continue
      const [j,l,v]=edit
      if(j<0||j>=k||l< -1||l>=32||v<0||v>255)continue
      if(l<0)xy.A[0][j]=v;else xy.B[j][l]=v
    }
  }catch{}
  interpret(q.has('step')&&Number.isInteger(+q.get('step'))?+q.get('step'):undefined)
  for(const id of ['variant','level'])listen(id,'change',()=>interpret())
  listen('depth','change',()=>{alterK(num('depth'));interpret()})
  listen('position','input',draw)
  click('prev',()=>go(num('position')-1));click('next',()=>go(num('position')+1))
  click('first',()=>go(0));click('end',()=>go(f.length))
  click('code',e=>{const b=e.target.closest('button');if(b){go(+b.dataset.step);$('code').querySelector('.selected')?.focus({preventScroll:true})}})
  click('lanes',e=>{
    const b=e.target.closest('button')
    if(b){lane=+b.dataset.lane;editFields();draw();$('lanes').children[lane].focus({preventScroll:true})}
  })
  listen('term','change',editFields)
  click('apply',()=>{
    if(!$('a').reportValidity()||!$('b').reportValidity())return
    const j=num('term')
    xy.A[0][j]=num('a');xy.B[j][lane]=num('b');interpret(num('position'))
  })
  click('default',()=>{alterK(k);interpret(num('position'))})
}
function focusK(depth){
  if(k!==depth)alterK(depth)
  $('level').value='sass';$('variant').value='reuse';interpret()
  $('machine').scrollIntoView({block:'start'})
}
function bar(label,color,value,limit,detail){
  return '<div class="bargrid"><span>'+label+'</span><div class="bartrack"><i class="barfill '+color+'" style="width:'+100*value/limit+'%"></i></div><strong>'+detail+'</strong></div>'
}
function compareK(){
  const d=num('compilerK'),x=input(d)
  const rows=modes.map(mode=>{
    const p=program(d,mode),a=compiled(p.sass,x).at(-1)
    return [p.isa.length,p.sass.length,a.loads,a.rd]
  })
  html('compileBars',rows.map((r,i)=>bar(names[i],modes[i],r[1],rows[0][1],r[1]+' SASS')).join(''))
  html('compileTable',rows.map((r,i)=>'<tr><td>'+names[i]+'</td>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''))
}
let clocks
function clockExamples(){
  const x=input(8)
  const [old,kept]=modes.slice(0,2).map(m=>compiled(program(8,m).sass,x))
  clocks=['ld','mad'].map((_,j)=>list(41,i=>{
    const args=j?[0,i]:[i,0]
    const a=issue(old,...args).t,b=issue(kept,...args).t
    return {a,b,saved:a-b}
  }))
}
function delay(){
  const n=num('price'),mem=pick('class')==='ld',r=clocks[mem?0:1]
  const {a,b,saved}=r[n]
  put('priceLabel',n)
  const metric=(t,v,cls='')=>'<div><span>'+t+'</span><strong class="'+cls+'">'+v+'</strong></div>'
  html('tickScores',metric('Load B twice',a+' ticks')+metric('Reuse B',b+' ticks')+metric('Advantage',!saved?'Tie':Math.abs(saved)+(saved>0?' · reuse':' · reload'),saved<0?'miss':'accent'))
  const min=-5,max=20,X=i=>52+684*i/40,Y=v=>19+(max-v)*5.65
  const line=(x,y,u,v,style)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" '+style+'/>'
  const label=(x,y,t,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+t+'</text>'
  let g=''
  for(const v of [-5,0,5,10,15,20]){
    g+=line(52,Y(v),736,Y(v),'stroke="'+(v===0?'#718c85':'#dce3de')+'"')
    g+=label(39,Y(v)+4,v,'end')
  }
  for(let i=0;i<=40;i+=4)g+=label(X(i),181,i)
  for(let i=1;i<=40;i++)g+=line(X(i-1),Y(r[i-1].saved),X(i),Y(r[i].saved),'stroke="'+(r[i].saved<0?'#ac531b':'#006a62')+'" stroke-width="3" stroke-linecap="round"')
  g+=line(X(n),10,X(n),163,'stroke="#617b75" stroke-dasharray="4,3"')
  g+='<circle cx="'+X(n)+'" cy="'+Y(saved)+'" r="6" fill="#153333" stroke="white" stroke-width="2"/>'
  g+=label(392,204,'Additional issue ticks per '+(mem?'global load':'integer multiply-add'))
  html('ranking','<svg viewBox="0 0 760 214" role="img" aria-label="Saved issue ticks from zero to forty extra ticks">'+g+'</svg>')
  $('ranking').firstElementChild.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
    $('price').value=fit(Math.round((p.x-52)*40/684),0,40);delay()
  }
  put('clocklaw',mem?'With only global loads delayed, reuse wins throughout the plot. The proof extends beyond the right edge.':
    n===16?'Both schedules issue EXIT on the same tick. Move one tick in either direction to change the winner.':
    n<16?'Reuse wins at this delay. The two schedules meet at 16.':'Reloading wins here. The dependency chain in the reuse program more than offsets its smaller instruction count.')
}
function selectSample(j){
  selected=historyData[j]
  const [n,t,d,a,b,c]=selected
  put('chosenCase','K = '+n+' · '+fmt(t)+' tiles · '+d+' threads per block')
  html('measures',[a,b,c].map((v,i)=>bar(names[i],modes[i],v,Math.max(a,b,c),v.toFixed(4)+' µs')).join(''))
  const diff=100*(Math.max(b,c)/Math.min(b,c)-1)
  put('control','Reload / reuse = '+(a/b).toFixed(4)+'×. The two control medians differ by '+diff.toFixed(2)+'%, '+(diff>3?'above':'within')+' the 3% margin.')
  for(const button of document.querySelectorAll('#hardware button'))button.setAttribute('aria-pressed',String(+button.dataset.ix===j))
}
function hardware(){
  const rows=historyData,tiles=Array.from(new Set(rows.map(v=>v[1]))).sort((a,b)=>a-b)
  const h0=tiles.map(v=>'<th scope="colgroup" colspan="2">'+fmt(v)+'</th>').join('')
  const h1=tiles.map(()=>'<th scope="col">128</th><th scope="col">512</th>').join('')
  const cell=(n,t,d)=>{
    const j=rows.findIndex(([k,x,y])=>k===n&&x===t&&d===y)
    const ratio=rows[j][3]/rows[j][4],scale=fit((ratio-1)/.29,0,1),dark=scale>.615
    const style=ratio<=1.03?'background:#eef0eb;color:#43524e':
      'background:hsl(169,43%,'+(91-74*scale)+'%);color:'+(dark?'#fff':'#0e3431')
    const name='K '+n+', '+t+' tiles, '+d+' threads, ratio '+ratio.toFixed(4)
    return '<td><button data-ix="'+j+'" style="'+style+'" title="'+name+'" aria-label="'+name+'">'+ratio.toFixed(3)+'</button></td>'
  }
  const body=counts.map(n=>'<tr><th scope="row">'+n+'</th>'+tiles.map(t=>cell(n,t,128)+cell(n,t,512)).join('')+'</tr>').join('')
  html('hardware','<table class="heat"><thead><tr><th>Tiles</th>'+h0+'</tr><tr><th>K</th>'+h1+'</tr></thead><tbody>'+body+'</tbody></table>')
  click('hardware',e=>{const b=e.target.closest('button');if(b)selectSample(+b.dataset.ix)})
  const choose=score=>selectSample(rows.reduce((ix,r,j)=>score(r)>score(rows[ix])?j:ix,0))
  click('largest',()=>choose(r=>r[3]/r[4]));click('noise',()=>choose(r=>Math.max(r[4],r[5])/Math.min(r[4],r[5])))
  click('replayCase',()=>focusK(selected[0]))
  selectSample(rows.findIndex(r=>r[0]===8&&r[1]===9472&&r[2]===128))
}
async function getFile(name){
  const r=await fetch(name+'.json')
  if(!r.ok)throw Error('Could not load '+name)
  return r.json()
}
async function init(){
  if(q.has('op')&&q.has('t')&&q.has('d')){
    location.replace('timing.html'+location.search+'#run');return
  }
  ops=await getFile('instructions')
  wire()
  opts('compilerK',counts,8);compareK()
  listen('compilerK','change',compareK)
  click('toSass',()=>focusK(num('compilerK')))
  clockExamples();delay();listen('class','change',delay);listen('price','input',delay)
  for(const btn of document.querySelectorAll('[data-d]'))btn.onclick=()=>{$('price').value=btn.dataset.d;delay()}
  put('live','Running locally')
  const links=[...document.querySelectorAll('.rail a:not(.back)')]
  function rail(){
    const at=links.filter(el=>document.querySelector(el.hash).getBoundingClientRect().top<=140).at(-1)??links[0]
    links.forEach(el=>el.toggleAttribute('aria-current',el===at))
  }
  rail();window.addEventListener('scroll',rail,{passive:true})
  try{historyData=await getFile('comparisons');hardware()}
  catch(e){put('hardware','The comparison table is unavailable. The interpreter can run independently.')}
}
init().catch(e=>{
  $('failure').hidden=false;put('failure',e.message+'. Reload the page or use the Lean download.')
  put('live','Interpreter unavailable')
})
