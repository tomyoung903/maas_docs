// Category plot. Each intervention has its own column. No interpolation
// between repeated or overlapping passes is implied.
export function graph(root,records,active,showChanges,onPick){
  const W=Math.max(244,Math.floor(root.getBoundingClientRect().width||800)),H=245
  const left=50,right=W-9,top=20,bottom=W>=794?234:210
  root.closest(".card").classList.toggle("wideChart",W>=794)
  const step=(right-left)/23,x=i=>left+(i+.5)*step
  const points=records.flatMap(v=>v.forecast==null?[v.lo,v.hi]:[v.lo,v.hi,v.forecast])
  let min=Math.min(0,...points),max=Math.max(1,...points)
  const unit=Math.max(1,10**(Math.floor(Math.log10(max-min))-1))
  const round=Math.ceil((max-min)/(unit*4))*unit
  min=Math.floor(min/round)*round;max=Math.ceil(max/round)*round
  const y=t=>bottom-(bottom-top)*(t-min)/(max-min)
  const svg=['<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Measured and simulated '+(showChanges?'changes':'times')+' in microseconds by scratch history. Exact values in the table below.">']
  const line=(x1,y1,x2,y2,color,width=1)=>svg.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'"/>')
  const text=(x,y,s,anchor='middle',cls='')=>svg.push('<text class="'+cls+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+s+'</text>')
  if(active>=0)svg.push('<rect x="'+(x(active)-step/2)+'" y="'+(top-4)+'" width="'+step+'" height="'+(bottom-top+8)+'" fill="#58a6ff20" rx="3"/>')
  for(let v=min;v<=max;v+=round){
    line(left,y(v),right,y(v),v===0?'#526477':'#2a3745')
    text(left-8,y(v)+4,Number((v/1000).toFixed(3)),'end')
  }
  for(const j of [12,14,17,20])line(x(j)-step/2,top,x(j)-step/2,bottom,'#394859')
  const radius=Math.min(4,step*.26)
  for(const [j,p]of records.entries()){
    const px=x(j)
    line(px,y(p.lo),px,y(p.hi),'#57c6bd',1.7)
    svg.push('<circle cx="'+px+'" cy="'+y(p.v)+'" r="'+radius+'" fill="#59d2cb" stroke="#13212e" stroke-width="0.8"/>')
    if(p.forecast!=null){
      const cy=y(p.forecast),r=radius+1
      svg.push('<path d="M '+px+' '+(cy-r)+' l '+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+' Z" fill="#6ab1ff" stroke="#001d38"/>')
    }
    if(W<794&&(step>29||j===active||(step>20&&j%2===0&&Math.abs(j-active)>1)||(step<=20&&(j===0||j===6||j===11||j===16||j===21)&&Math.abs(j-active)>=3)))
      text(px,bottom+20,p.short,'middle',j===active?'active':'')
    svg.push('<g class="pick" data-pick="'+j+'"><title>'+p.title+'</title><rect x="'+(px-step/2)+'" y="'+top+'" width="'+step+'" height="'+(bottom-top)+'" fill="transparent"/></g>')
  }
  svg.push('</svg>')
  root.innerHTML=svg.join('')
  root.onclick=e=>{const cell=e.target.closest('[data-pick]');if(cell)onPick(Number(cell.dataset.pick))}
}
