import {test,B,K,median} from './pair-test.mjs'
const $=id=>document.getElementById(id)
const put=(id,value)=>{$(id).innerHTML=value}
const int=v=>v.toLocaleString('en-US')
const pct=n=>n.toFixed(2)+'%'
const signed=n=>n<0?'−'+pct(-n):n>0?'+'+pct(n):'0%'
const us=n=>(n/1000).toFixed(3)+' µs'
const tab=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+x+'</td>':'<td style="text-align:left">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function study(data,observed){
  const {row,cards}=test(data,observed)
  const opts=xs=>xs.map(v=>'<option value="'+v+'">'+int(v)+'</option>').join('')
  put('batchSize',opts(B));put('edgeSize',opts(K));put('boardName',cards.map(c=>'<option value="'+c+'">Board '+c+'</option>').join(''))
  $('boardName').disabled=cards.length<2
  $('batchSize').value='72';$('edgeSize').value='384'
  $('sealName').textContent='Predictions frozen '+new Date(data.utc).toLocaleString('en-SG',{timeZone:'Asia/Singapore',hour12:false})+' SGT · SHA-256 '+data.seal
  function render(){
    const b=Number($('batchSize').value),t=Number($('edgeSize').value),mode=$('dimension').value
    const id=$('boardName').value,board=observed.boards[id],times=board.times,changes=board.changes
    const samples=new Map(board.rows.map(r=>[r.key,r.samples]))
    const group=[row(b,t-1),row(b,t),row(b,t+1)]
    const live=mode==='observed',key=live?'ns':mode
    const max=Math.max(1,...group.flatMap(x=>live?[...samples.get(x.key).flat(),...x.ns]:x[key]))*1.025
    const format=n=>key==='ns'?us(n):(n/1048576).toFixed(3)+' MiB'
    const delta=(a,b)=>a===b?'no change':(b>a?'+':'−')+format(Math.abs(b-a))
    const diff=i=>delta(group[1][key][i],group[2][key][i])
    const val=(x,i)=>median(samples.get(x.key)[i])
    const real=i=>delta(val(group[1],i),val(group[2],i))
    $('predictedKey').hidden=$('spanKey').hidden=!live
    put('forecastBars',group.map(x=>'<b>'+int(x.t)+' tokens</b>'+x[key].map((n,i)=>{
      const a=samples.get(x.key)[i],lo=Math.min(...a),hi=Math.max(...a)
      const width=k=>100*k/max+'%'
      const desc=(i?'Repeat':'First pass')+' · '+(live?'median '+us(median(a))+', range '+us(lo)+' to '+us(hi)+', model ':'model ')+format(n)
      const mark=live?'<i class="range" style="left:'+width(lo)+';width:'+width(hi-lo)+'"></i><i class="predict" style="left:'+width(n)+'"></i>':''
      return '<div role="img" title="'+desc+'" aria-label="'+desc+'" class="'+(live?'dataBar':'modelBar')+'"><i class="'+(i?'repeat':'first')+'" style="width:'+width(live?median(a):n)+'"></i>'+mark+'</div><span>'+format(live?median(a):n)+'</span>'
    }).join('')).join('<hr>'))
    const compare=live?' Board '+id+' measured <b class="blue">'+real(0)+'</b> and <b class="teal">'+real(1)+'</b>, respectively.':''
    put('forecastDetail','From '+int(t)+' to '+int(t+1)+' tokens a new tile begins. The model predicts <b class="blue">'+diff(0)+'</b> on the first pass and <b class="teal">'+diff(1)+'</b> on the repeat.'+compare)
    $('forecastTotal').textContent=live?'Each bar ends at the median. At '+int(t)+' tokens, the predicted time for both calls is '+us(group[1].ns[0])+'. The measured change on the repeat is '+signed(100*(val(group[1],1)/val(group[1],0)-1))+'.':'The bars show virtual quantities. No hardware traffic counters were used.'
    put('pairSamples',tab(['Tokens','Call','Model','Median','Minimum','Maximum','Error'],group.flatMap(x=>x.ns.map((n,i)=>{
      const a=samples.get(x.key)[i],m=median(a)
      return [int(x.t),i?'Repeat':'First',us(n),us(m),us(Math.min(...a)),us(Math.max(...a)),signed(100*(n/m-1))]
    }))))
    const all=times.all,c=changes.reuse
    put('boardResult','Board '+id+' · '+int(all.samples)+' timings')
    put('outcome','Predicted time fell below all 21 trials in <b>'+all.early+' of '+all.n+'</b> comparisons. The repeat was faster in <b>'+c.faster+' of '+c.n+'</b> pairs of medians. In '+c.clear+' pairs, the two ranges were disjoint. The median change was <b class="teal">'+signed(c.actualChange)+'</b>.')
    put('pairScores',tab(['Timing','Mean error','Median error','Worst error','Within 10%','Within 20%'],['all','first','repeat'].map((k,i)=>{
      const v=times[k]
      return [['Both','First pass','Repeat'][i],pct(v.mape),pct(v.medianAPE),pct(v.worst),v.within10+' / '+v.n,v.within20+' / '+v.n]
    })))
    put('pairChanges',tab(['Comparison','Model','Measured','Ratio error','Separated','Direction right¹'],['first_within','repeat_within','first_cross','repeat_cross','reuse'].map((k,i)=>{
      const v=changes[k]
      return [['Within tile · first','Within tile · repeat','Crossing · first','Crossing · repeat','Repeat vs first'][i],signed(v.forecastChange),signed(v.actualChange),pct(v.ratioMAPE),v.clear+' / '+v.n,v.strictCorrect+' / '+v.clear]
    })))
    const kind=$('feature').value,f=board.floors[kind]
    const info=x=>int(x[1])+' sequences at '+int(x[2])+' tokens ('+(x[3]?'repeat':'first pass')+')'
    const mark=x=>'<b>'+us(x[0])+'</b> for '+info(x)
    const [u,v]=f.ratio,[y,z]=f.rangeFloor
    const meaning={history:'the input shape alone',scalar:'the simulated tick count alone',time:'predicted nanoseconds alone',batch:'the tick count, sequence length and call order'}[kind]
    put('proofText','Using '+meaning+' gives '+f.groups+' groups. In the hardest group the measured medians span '+mark(f.low)+' to '+mark(f.high)+'. A shared answer must miss at least one by <b class="orange">'+pct(100*u/v)+'</b> ('+u+'/'+v+'). Even choosing the most favorable values inside the sample ranges leaves a worst error of at least '+pct(100*y/z)+'.')
  }
  for(const k of ['batchSize','edgeSize','dimension','feature','boardName'])$(k).onchange=render
  render()
  $('trialLive').hidden=false;$('trialLoading').hidden=true
}
Promise.all(['paired.json','results.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}))).then(([data,obs])=>study(data,obs)).catch(e=>{
  $('trialLoading').textContent='Could not verify the paired records. '+e.message+'. The original files are linked below.'
})
