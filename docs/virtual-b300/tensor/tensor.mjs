import {checkBoard,details,survive,masks,widths,warps,members,count,target,bytes,hits} from './bounds.mjs';
const $=id=>document.getElementById(id),fmt=(x,n=0)=>x.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const options=(seq,label=x=>x)=>seq.map(v=>`<option value="${v}">${label(v)}</option>`).join('');
const put=(id,s)=>{$(id).innerHTML=s};
const attr=(id,s)=>{$(id).textContent=s};
function share(m){return target.filter(q=>(q&m)===q).map(q=>'('+members(q)+')').join(' · ')}
const range=(label,ticks,cls,max)=>`<div class="band"><span>${label}</span><div><i style="width:${100*ticks/max}%" class="${cls}"></i></div><strong>${fmt(ticks)}</strong></div>`;
function start(data){
  const checked=Object.fromEntries(Object.entries(data.boards).map(([id,b])=>[id,checkBoard(b,data.tree.tree)]));
  const ids=Object.keys(checked);
  if(!ids.length||!ids.every(b=>['A','B'].includes(b)))throw Error('Missing board');
  const key=()=>$('board').value,board=()=>data.boards[key()],current=()=>checked[key()];
  put('board',options(ids,t=>'Board '+t));$('board').value=ids.includes('B')?'B':ids[0];
  $('board').disabled=ids.length===1;
  put('width',options(widths,w=>w+' words'));$('width').value='32';
  put('active',options(masks,m=>m+' · '+members(m)));
  let mask=255;
  function update(){
    const b=board(),w=Number($('width').value),m=mask,a=details(b,w,m),max=Math.max(a.total,a.pooled,a.local,a.mid);
    $('active').value=String(m);
    for(let i=0;i<8;i++){
      const on=Boolean(m>>i&1),control=$('warp'+i);
      control.setAttribute('aria-pressed',String(on));control.disabled=on&&count(m)===1;
      $('port'+(i%4)).classList.toggle('double',Boolean((m&1<<(i%4))&&(m&16<<(i%4))));
    }
    attr('masklabel',`Mask ${m} · ${a.active} of 8 warps active`);
    attr('pairline',a.busy===2?'Sharing under the four-path rule   '+share(m):'Each selected warp has a separate path under this rule.');
    put('comparison',range('Observed median',a.mid,'blue',max)+range('One path at 512',a.total,a.misses?'orange':'teal',max)+range('One path at 1,024',a.pooled,'teal',max)+range('Four paths at 256',a.local,'purple',max));
    put('seven',a.series.map((x,i)=>`<span class="${x<a.total?'orange':'blue'}" title="Pass ${i+1}">${fmt(x)}</span>`).join(''));
    put('verdict',`<b>${a.misses} of 7</b> runs finish before the shared 512-byte bound. The fastest takes <b>${fmt(a.first)}</b> ticks. With ${fmt(a.work)} counted bytes, that requires a mean delivery rate of <b>${fmt(a.work/a.first,2)} bytes per tick</b> across the SM.`);
    const parts=target.map(q=>count(q&m)*bytes);
    put('division',parts.map((u,i)=>`<li><span>Warps ${members(target[i])}</span><b>${fmt(u)} B</b></li>`).join(''));
    attr('timebound',`The busiest proposed path carries ${fmt(Math.max(...parts))} bytes. At 256 bytes per tick, the lower bound is ${fmt(a.local)} ticks.`);
  }
  function choose(m){if(m>=1&&m<=255){mask=m;update()}}
  for(const i of warps)$('warp'+i).onclick=()=>choose(mask^(1<<i));
  for(const e of document.querySelectorAll('[data-mask]'))e.onclick=()=>choose(Number(e.dataset.mask));
  $('width').onchange=update;
  $('active').onchange=()=>choose(Number($('active').value));
  function groups(){
    const k=Number($('rate').value),s=current(),v=survive(s,k),h=v.reduce((n,x)=>n+x,0),f=v.slice(0,4).reduce((n,x)=>n+x,0);
    attr('rval',fmt(k)+' B/tick per group');
    const lengths=warps.map(i=>i+1);
    const sizes=lengths.map(l=>s.results.filter(r=>r.k===l).length);
    put('groupbars',lengths.map((n,i)=>`<div class="band"><span>${n} group${n===1?'':'s'}</span><div><i class="${n===4?'teal':'blue'}" style="width:${100*v[i]/sizes[i]}%"></i></div><strong>${fmt(v[i])} / ${fmt(sizes[i])}</strong></div>`).join(''));
    let msg=f===1?'Only the proposed pairing survives among layouts with up to four groups.':f===0?'This rate rules out every layout with up to four groups.':`${fmt(f)} layouts with up to four groups pass. The data no longer pin down those pairs.`;
    put('rsummary',`<b>${fmt(h)} of 4,140</b> groupings pass every volume bound. ${msg}`);
    for(const e of document.querySelectorAll('[data-rate]'))e.setAttribute('aria-pressed',String(Number(e.dataset.rate)===k));
  }
  $('rate').oninput=groups;
  for(const e of document.querySelectorAll('[data-rate]'))e.onclick=()=>{$('rate').value=e.dataset.rate;groups()};
  function removal(){
    const s=current(),m=Number($('omit').value),[q,t,cap,reduced]=s.lost.find(row=>row[0]===m);
    const witness=board().widths[32][q-1][0];
    put('lost',`<b>Mask ${q}</b> selects warps ${members(q)}. Their ${fmt(count(q)*bytes)} bytes take ${fmt(witness)} ticks in the chosen run. Put those readers behind a common path. The lowest integer ceiling that passes is <b>${fmt(cap)} bytes per tick</b>. Remove every record with that mask and even <b>${fmt(reduced)}</b> passes.`);
    const samples=s.lost.map(([a,x,y,z])=>`<tr class="${q===a?'focus':''}"><th scope="row"><button data-pick="${a}">${a}</button></th><td>${members(a)}</td><td>${fmt(x)}</td><td>${fmt(y)}</td><td>${fmt(z)}</td></tr>`);
    put('records',samples.join(''));
    for(const e of document.querySelectorAll('[data-pick]'))e.onclick=()=>{$('omit').value=e.dataset.pick;removal();$('omit').focus({preventScroll:true})};
  }
  $('omit').onchange=removal;
  function tree(){
    const s=current(),i=Number($('layout').value);
    put('replies',s.histories[i].map(({m,v,left},r)=>`<tr><th>${r+1}</th><td>${m}</td><td>${members(m)}</td><td class="${v?'orange':'teal'}">${v?'Yes':'No'}</td><td>${left}</td></tr>`).join(''));
    attr('pathnote',i===s.i?'This is the proposed B300 pairing. Every width and pass follows this path if a window of at least 32,512 ticks is counted as a yes. A faster run excludes sharing under a 256-byte limit. A slower run cannot prove sharing.':'This is a hypothetical pairing. Each answer comes from the chosen layout.');
  }
  $('layout').onchange=tree;
  $('reset').onclick=()=>{$('layout').value=String(current().i);tree()};
  function refresh(){
    const b=board(),s=current();
    const selected=Number($('layout').value),removed=Number($('omit').value);
    put('layout',options(s.pairs.map((_,i)=>i),i=>s.pairs[i].map(m=>'('+members(m)+')').join(' ')));
    $('layout').value=String($('layout').dataset.active?selected:s.i);$('layout').dataset.active='1';
    put('omit',options(s.lost.map(r=>r[0]),v=>v+' · '+members(v)));$('omit').value=String(removed||15);
    attr('current','Board '+key()+' · '+fmt(b.summary.count)+' windows · '+fmt(b.summary.stable)+' stable');
    attr('kbad',fmt(s.bad));attr('kgap',fmt(s.low-s.high));
    attr('kpeak',fmt(b.peak[5]/b.peak[4],2));
    put('ranges',widths.map(w=>{const [a,c,d,e]=b.bounds[w],pair=b.pairs[w];
      return `<tr><th>${w}</th><td>${fmt(a)}–${fmt(c)}</td><td>${fmt(d)}–${fmt(e)}</td><td class="teal">${fmt(d-c)}</td><td>${pair.pairRobust} / 96</td></tr>`}).join(''));
    update();groups();removal();tree();
  }
  $('board').onchange=refresh;
  refresh();
  $('waiting').hidden=true;$('interactive').hidden=false;
  const entries=[...document.querySelectorAll('.rail a[href^="#"]')];
  function section(){let k=entries[0];for(const e of entries)if($(e.hash.slice(1)).getBoundingClientRect().top<112)k=e;
    for(const e of entries)if(e===k)e.setAttribute('aria-current','location');else e.removeAttribute('aria-current')}
  addEventListener('scroll',section,{passive:true});section();
}
fetch('tmem-results.json').then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()}).then(start).catch(e=>{
  $('waiting').textContent='Could not verify the measurement file. Reload to retry or use the offline archive below.';console.error(e)
});
