import {study,choice,modes,names,ops,clocks,timing,rows,widths,min,max,ceiling,proof,check} from './engine.mjs'
const $=id=>document.getElementById(id)
const num=x=>x.toLocaleString('en-US'), pct=x=>x.toFixed(2)+'%',us=v=>(v/1000).toFixed(3)+' µs'
const color=v=>v===0?'green':v<=3?'teal':v<=10?'orange':'rose'
function options(field,keys,format){
 $(field).replaceChildren(...keys.map(x=>new Option(format(x),x)))
}
function bind(ids,fn){for(const k of ids)$(k).addEventListener('change',fn)}
const value=id=>$(id).value
const bar=(title,t,v,scale,color,small='')=>`<div class="trackRow"><div>${title}</div><div class="track"><i class="${color}" style="width:${100*t/scale}%"></i></div><div class="number">${v}${small?'<small>'+small+'</small>':''}</div></div>`
function linkCap(){
 const n=+value('capcase')===130?80:72,d=ceiling(n),a=n===80?35809:25824
 $('capbars').innerHTML=bar('Model ceiling',d.ns,us(d.ns),a,'blue',num(d.tick)+' ticks')+bar('Fastest trial',a,us(a),a,'orange','21 observations')
 $('captext').textContent=num(d.work)+' local ticks + service for '+num(d.bytes)+' bytes. Even this upper limit leaves '+us(a-d.ns)+' unexplained at the nominal rates.'
}
function margin(v){
 const r=proof(v)
 $('allow').textContent=(v/100).toFixed(2)+'%'
 const top=Math.max(r.z,r.limit)
 $('conflictBars').innerHTML=bar('130 · most allowed',r.limit,us(r.limit),top,'blue','From 23 and 47')+
    bar('130 · least required',r.z,us(r.z),top,'orange','From 130 alone')
 $('contradiction').textContent=r.gap>0?'The requirements conflict by '+r.gap.toFixed(2)+' ns. No shared prices and startup meet this tolerance.':'The two limits overlap. These three inequalities alone no longer rule out the tolerance. Other constraints still apply.'
 $('inequalities').innerHTML='<code>s + 56,204 x ≤ '+r.a.toFixed(4)+' ns</code><code>s + 78,668,288 y ≤ '+r.b.toFixed(4)+' ns</code><code>s + 16,256 x + 160,440,320 y + 1 ≥ '+r.z.toFixed(4)+' ns</code><p>The greatest possible upper limit is '+r.local.toFixed(4)+' ns of local work + '+r.link.toFixed(4)+' ns of link service + 1 ns for rounding.</p>'
}
async function init(){
 const resp=await fetch('trials.json');check(resp.ok,'Cannot download measurements')
 const boards=study(await resp.json())
 options('board',boards.map(b=>b.id),b=>'Board '+b)
 options('mode',modes,k=>names[k])
 const params=new URLSearchParams(location.search)
 for(const id of ['board','mode','loss'])if([...$(id).options].some(o=>o.value===params.get(id)))$(id).value=params.get(id)
 let B=boards[0],index=0
 $('columns').innerHTML='<tr><th scope="col">M ↓ K →</th>'+widths.map(k=>'<th scope="col">'+num(k)+'</th>').join('')+'</tr>'
 function select(i){
    check(Number.isInteger(i)&&i>=0&&i<B.gs.length)
    index=i
    const g=B.gs[index],model=value('mode'),rule=clocks.includes(model)?model:'finite'
    const z=choice(g.c,model),pick=z.selected
    $('shape').textContent='M '+num(g.m)+'  ·  K '+num(g.k)+'  ·  N '+num(g.n)
    const url=new URL(location.href)
    url.search=new URLSearchParams({board:B.id,mode:model,loss:value('loss'),m:g.m,k:g.k}).toString()
    url.hash='decisions';$('share').href=url.href
    for(const b of $('choices').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.idx===i))
    const chosen='<b class="blue">'+names[pick.op]+'</b>'
    const current=z.loss===0?chosen+' matches the fastest median.':chosen+' took <b class="'+color(z.loss)+'">'+pct(z.loss)+' longer</b> than '+names[z.fastest.op]+'.'
    const conclusion=z.robust(3)?'Within 3% throughout the observed ranges.':z.possible(3)?'The 3% decision depends on the chosen trials.':'Outside 3% even at favorable endpoints.'
    $('verdict').innerHTML=current+' '+conclusion+' Possible loss ranges from '+pct(z.lo)+' to '+pct(z.hi)+'.'
    const t=max(g.c.flatMap(r=>[r.ns[rule],r.hi]))*1.02
    $('times').innerHTML=g.c.map(r=>{
       const left=r.lo*100/t,width=(r.hi-r.lo)*100/t
       return `<div class="trackRow"><div><b>${names[r.op]}</b><small>Case ${r.index}${r===pick?' · selected':''}</small></div><div class="track"><i class="blue bar" style="width:${100*r.ns[rule]/t}%"></i><i class="observed" style="left:${left}%;width:${width}%"></i><i class="point teal" style="left:${100*r.mid/t}%"></i></div><div class="number"><span class="blue">${us(r.ns[rule])}</span> / <span class="teal">${us(r.mid)}</span><small>${us(r.lo)} to ${us(r.hi)}</small></div></div>`
    }).join('')
    $('samples').innerHTML=g.c.map(r=>'<p><b>'+names[r.op]+'</b> · '+num(r.requested)+' B requested · '+num(r.bytes)+' B charged in the finite model, including '+num(r.extra)+' B of refetches. Trials in ns, in recorded order</p><code>'+r.ts.join(' · ')+'</code>').join('')
 }
 function buildMap(){
    const mode=value('mode'),metric=value('loss')
    const trio=['lo','loss','hi'],p=trio.indexOf(metric)
    const box=B.checks.find(a=>a.mode===mode)
    const k=2-p
    $('summary').innerHTML='<b>'+box.exact[k]+' of '+box.n+'</b> fastest &nbsp; · &nbsp; <b>'+box.near[k]+' within 3%</b> &nbsp; · &nbsp; '+pct(box.mean[p])+' mean loss &nbsp; · &nbsp; '+pct(box.worst[p])+' worst loss'
    $('choices').innerHTML=rows.map(m=>'<tr><th scope="row">'+num(m)+'</th>'+widths.map(k=>{
       const i=B.gs.findIndex(z=>z.m===m&&z.k===k)
       if(i<0)return '<td>—</td>'
       const z=choice(B.gs[i].c,mode),x=z[metric],desc=names[z.selected.op]+' · '+pct(x)+' loss'
       return `<td><button type="button" class="${color(x)}" data-idx="${i}" title="${desc}" aria-label="M ${m}, K ${k}, ${desc}">${x===0?'0%':x<0.1?'&lt;0.1%':x.toFixed(1)+'%'}</button></td>`
    }).join('')+'</tr>').join('')
    $('compare').innerHTML=B.checks.map(a=>{
       const col=(k,f=x=>x)=>'<td>'+f(a[k][1])+'<span>'+f(a[k][0])+' – '+f(a[k][2])+'</span></td>'
       return '<tr'+(a.mode===mode?' class="focus"':'')+'><th scope="row"><button type="button" data-mode="'+a.mode+'">'+names[a.mode]+'</button></th>'+col('exact')+col('near')+col('mean',pct)+col('worst',pct)+'</tr>'
    }).join('')
    select(index)
 }
 function accuracy(){
    const tag=value('subset'),group=B.report.groups[tag]
    $('clock').innerHTML=clocks.map(k=>{
       if(!group.n)return ''
       const z=group.results[k]
       return '<tr><th scope="row">'+names[k]+'</th><td>'+pct(z.mape)+'</td><td>'+pct(z.median)+'</td><td>'+pct(z.p90)+'</td><td>'+z.within10+' / '+group.n+'</td><td>'+z.beforeMin+' / '+group.n+'</td></tr>'
    }).join('')
    const a=group.vsSlots??{}
    $('timingNote').textContent='Across '+group.n+' inputs, limiting the cache improved absolute error on '+(a.improved||0)+', left '+(a.tie||0)+' unchanged and worsened '+(a.worse||0)+'. Errors use the median of 21 trials as the denominator.'
 }
 function load(m,k){
    B=boards.find(b=>b.id===value('board'))
    index=B.gs.findIndex(x=>x.m===m&&x.k===k)
    if(index<0)index=B.gs.findIndex(x=>x.m===512&&x.k===14336)
    if(index<0)index=0
    buildMap();accuracy()
 }
 $('choices').onclick=e=>{const a=e.target.closest('button');if(a)select(+a.dataset.idx)}
 $('compare').onclick=e=>{
    const a=e.target.closest('button');if(!a)return
    $('mode').value=a.dataset.mode;buildMap()
    $('interactive').scrollIntoView({block:'start'})
 }
 $('worst').onclick=()=>{
    const q=B.gs.map(g=>choice(g.c,value('mode'))[value('loss')])
    select(q.indexOf(max(q)))
 }
 $('prev').onclick=()=>select((index+B.gs.length-1)%B.gs.length)
 $('next').onclick=()=>select((index+1)%B.gs.length)
 bind(['board'],()=>load(B.gs[index].m,B.gs[index].k))
 bind(['mode','loss'],buildMap);bind(['subset'],accuracy)
 load(+params.get('m'),+params.get('k'))
 $('loading').hidden=true;$('interactive').hidden=false
}
$('capcase').onchange=linkCap;linkCap()
$('accuracy').oninput=()=>margin(+$('accuracy').value)
for(const [k,v]of [['target',300],['proved',348]])$(k).onclick=()=>{$('accuracy').value=v;margin(v)}
margin(348)
init().catch(e=>{$('loading').hidden=false;$('loading').textContent='Could not verify all prediction and trial records. '+e.message+'. Use the downloaded files for offline replay.'})
