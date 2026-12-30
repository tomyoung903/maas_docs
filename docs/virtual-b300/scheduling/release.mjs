// Each bit says whether the first block on this SM has the shorter loop.
const seq=n=>Array.from({length:n},(_,j)=>j)
export function parse(raw){
 const {first,orders}=raw
 const check=flag=>{if(!flag)throw new Error('Release test input mismatch')}
 check(first.length===148&&seq(148).every(i=>first.includes(i)))
 for(const [key,size] of [['directed',10],['separate',8]]){
    const a=orders[key]
    check(a.length===148&&new Set(a).size===148)
    check(a.every(v=>Number.isInteger(v)&&v>=1&&v<2**size))
    for(const i of seq(size))check(a.filter(x=>x>>i&1).length===74)
    if(size===10)for(const x of a){
       check(seq(10).filter(j=>x>>j&1).length===5)
       check(a.every(y=>x===y||(x&y)!==x))
    }
 }
 return (key,i,j)=>{
    check(Object.hasOwn(orders,key)&&first.includes(i)&&first.includes(j))
    const u=orders[key][i],v=orders[key][j],n=key==='directed'?10:8
    const bits=x=>seq(n).map(k=>(x>>k)&1)
    const a=bits(u),b=bits(v)
    return {i,j,first:first.indexOf(i),other:first.indexOf(j),n,a,b,
       held:seq(n).filter(k=>a[k]&&!b[k]),rev:seq(n).filter(k=>b[k]&&!a[k])}
 }
}
export function validate(plan,raw){
 const ok=b=>{if(!b)throw Error('Release observation mismatch')};
 const probe=parse(plan);
 ok(raw.seal==='0375de7e4909a2aec507657f793f910929f1c20e25344baf4e2d497992ecf5f1');
 ok(raw.forecasts.length===417);
 for(const [letter,s]of Object.entries(raw.boards)){
    ok(['A','B'].includes(letter)&&s.cases.length===2085&&s.n===2085&&s.outputs===64220160);
    const seen=Array(417).fill(0);
    let a=0,b=0,g=Infinity;
    for(const [k,t,gap]of s.cases){
      ok(Number.isInteger(k)&&k>=0&&k<417&&Number.isInteger(t)&&t>0&&gap>0);
      seen[k]++;g=Math.min(g,gap);
      const [ind,wave]=raw.forecasts[k];
      a+=Math.abs(t-ind)/t;b+=Math.abs(t-wave)/t
    }
    ok(seen.every(n=>n===5)&&g===s.strict&&s.all.exact.individual.verified===2085);
    ok(Math.abs(100*a/s.n-s.all.time.spanNs.mape)<1e-7&&Math.abs(100*b/s.n-s.all.time.waveNs.mape)<1e-7);
    ok(s.delay.reduce((a,[n,t])=>a+t,0)===193140);
    for(const key of ['directed','separate']){
       let gap=Infinity;
       const m=s.marks[key];
       ok(m.length===5);
       for(const pass of m){
          ok(pass.length===(key==='directed'?10:8));
          for(const [q,labels]of pass.entries()){
             ok(labels.length===148);
             let first=Infinity,last=0,picks=0;
             for(const [i,[a,b,c]]of labels.entries()){
                ok([a,b,c].every(x=>Number.isSafeInteger(x)&&x>=0)&&a<b);
                if(plan.orders[key][i]>>q&1){ok(b<c);last=Math.max(last,c);picks++}
                else {ok(c===0);first=Math.min(first,b)}
             }
             ok(picks===74&&last<first);gap=Math.min(gap,first-last)
          }
       }
       if(key==='directed')ok(gap===s.directed)
    }
 }
 return probe;
}
export function witness(s,key,x,run){
    return x.held.map(q=>{
        const samples=s.marks[key][run][q];
        const [start,done,reused]=samples[x.i],other=samples[x.j][1];
        return {q:q+1,start,done,reused,other,gap:other-reused}
    })
}
const commas=x=>x.toLocaleString('en-US'),micros=x=>(x/1000).toFixed(3);
function headline($,s){
 const r=s.all;
 const rate=t=>t.toFixed(2)+'%';
 const fraction=(z)=>commas(z.verified)+' / '+commas(r.n);
 $('cards').innerHTML=`<a href="#rf-panel"><span>Correct early sets</span><b class="teal">${commas(r.exact.individual.verified)} <i>of ${commas(r.n)}</i></b><small>${commas(r.observed)} early refills</small></a>
 <a href="#rf-accuracy"><span>Error with independent refill</span><b class="blue">${rate(r.time.spanNs.mape)}</b><small>Mean absolute percentage error</small></a>
 <a href="#rf-accuracy"><span>Error with a whole-wave wait</span><b class="purple">${rate(r.time.waveNs.mape)}</b><small>Same blocks and clock model</small></a>`;
 $('outcomes').innerHTML=[['Return one SM','individual'],['Wait for both in a pair','pair'],['Wait for the placement group','group'],['Wait for the whole wave','wave']].map(([label,k])=>{
   const z=r.exact[k];return `<tr><th scope="row">${label}</th><td>${fraction(z)}</td><td>${commas(z.misses)}</td></tr>`
 }).join('');
 $('clocks').innerHTML=[149,222,296].map(n=>{
   const v=s.grid[n];return `<tr><th scope="row">${n} blocks</th><td>${commas(v.n)}</td><td>${rate(v.time.spanNs.mape)}</td><td>${rate(v.time.waveNs.mape)}</td></tr>`
 }).join('');
 const g=s.directed;
 $('sensitive').textContent=`Across all five passes of the ten directed tests, even the latest early start precedes the first long end by at least ${micros(g)} µs. Every one of these comparisons stays strict with up to ${commas(Math.floor((g-1)/2))} ns of independent error per endpoint. At ${commas(Math.ceil(g/2))} ns a tie is possible. This is a sensitivity calculation. It does not measure actual clock skew.`;
 $('latency').textContent=`On the same SM, the next start marker followed the previous end marker by ${s.delay[0][0]} to ${s.delay.at(-1)[0]} ns across 193,140 replacements. These are interior markers. The gap also includes work in both blocks.`;
 $('ticks').innerHTML=[64,1024,2048].map((n,i)=>{
    const [l,m,h]=s.clock[n];return `<tr><th scope="row">${i===2?'Replacement':'Initial'}</th><td>${commas(n)}</td><td>${commas(32+136*n)}</td><td>${commas(l)}</td><td>${commas(m)}</td><td>${commas(h)}</td></tr>`
 }).join('')
}
function observe($,s,key,z){
 const list=witness(s,key,z,Number($('pass').value));
 $('witness').hidden=!list.length;
 if(!list.length)return;
 $('evidence').innerHTML=list.map(({q,done,reused,other,gap})=>`<tr><th scope="row">${q}</th><td>${micros(done)}</td><td>${micros(reused)}</td><td>${micros(other)}</td><td class="teal">${micros(gap)}</td></tr>`).join('');
 const w=list[0];
 $('case').textContent=`In test ${w.q}, SM ${z.i} starts another block ${micros(w.gap)} µs before SM ${z.j} reaches the long job’s end marker. A mandatory wait for that SM would prevent this start.`;
 const bar=(name,lo,hi,cls,text)=>`<div class="reflane"><span>${name}</span><div><i class="${cls}" style="left:${100*lo/w.other}%;width:${100*(hi-lo)/w.other}%"></i></div><b>${text}</b></div>`;
 $('timeline').innerHTML=bar('SM '+z.i+' · first',w.start,w.done,'blue','ends '+micros(w.done))+bar('SM '+z.i+' · next',w.reused,w.other,'teal','starts '+micros(w.reused))+bar('SM '+z.j+' · first',s.marks[key][Number($('pass').value)][w.q-1][z.j][0],w.other,'purple','ends '+micros(w.other));
}

async function boot(){
 const $=id=>document.getElementById('rf-'+id)
 const row=(name,arr)=>'<tr><th scope="row">'+name+'</th>'+arr.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 const tag=(ok,name)=>'<span class="'+(ok?'teal':'muted')+'">'+name+'</span>'
 const label=x=>tag(x,x?'Short':'Long')
 const input=await fetch('release-plan.json')
 if(!input.ok)throw new Error('Missing inputs')
 const more=await fetch('release-results.json');if(!more.ok)throw Error('Missing observations');
 const raw=await more.json(),probe=validate(await input.json(),raw);
 const names=Object.keys(raw.boards);$('board').innerHTML=names.map(n=>'<option value="'+n+'">Board '+n+'</option>').join('');$('board').disabled=names.length===1;
 function show(){
   const slots=['i','j'].map(k=>Math.round(Math.min(147,Math.max(0,Number($(k).value)||0))))
   for(const [idx,k] of ['i','j'].entries())$(k).value=slots[idx]
   const z=probe($('test').value,...slots)
   const s=raw.boards[$('board').value];headline($,s);observe($,s,$('test').value,z)
   $('list').innerHTML='<thead>'+row('Test',seq(z.n).map(k=>k+1))+'</thead><tbody>'+
     row('SM '+z.i,z.a.map(label))+row('SM '+z.j,z.b.map(label))+
     row('Can test wait',seq(z.n).map(k=>z.held.includes(k)?tag(true,'Yes'):'·'))+'</tbody>'
   $('switch').disabled=z.i===z.j
   const describe=z.i===z.j?'Choose different SMs to test a dependency.':
     z.held.length?'If SM '+z.i+' must wait for SM '+z.j+', it cannot take another block early in '+(z.held.length===1?'test ':'tests ')+z.held.map(k=>k+1).join(', ')+'.':
     'The eight-test design separates this pair only in the opposite direction. Use ten tests to check both directions.'
   $('example').textContent=describe
   $('labels').textContent='Predicted initial mapping · block '+z.first+' → SM '+z.i+' and block '+z.other+' → SM '+z.j+'.'
 }
 for(const k of ['i','j','test','board','pass'])$(k).onchange=show
 $('switch').onclick=()=>{
    const i=$('i').value
    $('i').value=$('j').value;$('j').value=i;show()
 }
 show()
 $('panel').hidden=false;$('measured').hidden=false;$('accuracy').hidden=false
}
if(typeof document!=='undefined')boot().catch(()=>{
 document.getElementById('rf-status').textContent='The availability patterns could not be checked. Use the prediction archive below.'
})
