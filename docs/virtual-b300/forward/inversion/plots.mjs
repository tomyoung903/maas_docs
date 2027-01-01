import {D,H,ns,ceil} from './dual.mjs'
export {D,H,ns,ceil}
const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
export const f=n=>format.format(n)
export const sign=n=>(n<0?'−':n>0?'+':'')+f(Math.abs(n))
export const c=n=>n<0?'teal':n>0?'orange':'muted'
export const word=(v,s)=>f(v)+' '+s+(v===1?'':'s')
const round=x=>Math.round(x*100)/100
const graph={left:65,right:863,bottom:238,top:25,width:893,height:271}
export function axes(xlo,xhi,ylo,yhi,xticks,units){
 const {left,right,bottom,top,width,height}=graph
 const x=v=>round(left+(v-xlo)*(right-left)/(xhi-xlo))
 const y=v=>round(bottom-(v-ylo)*(bottom-top)/(yhi-ylo))
 const axis='<path d="M'+left+' '+top+'V'+bottom+'H'+right+'"/>'
 const ys=[0,1,2,3,4].map(i=>ylo+(yhi-ylo)*i/4)
 const horiz=ys.map(t=>'<path d="M'+left+' '+y(t)+'H'+right+'"/><text x="'+(left-10)+'" y="'+(y(t)+4)+'" text-anchor="end">'+f(t)+'</text>').join('')
 const vert=xticks.map(t=>'<text x="'+x(t)+'" y="'+(bottom+21)+'" text-anchor="middle">'+f(t)+'</text>').join('')
 const start='<svg viewBox="0 0 '+width+' '+height+'" focusable="false" aria-hidden="true"><g class="axes">'+axis+horiz+vert+'<text x="'+left+'" y="14">'+units+'</text></g>'
 const end='</svg>'
 const rule=(value,className)=>'<path class="'+className+'" d="M'+x(value)+' '+top+'V'+bottom+'"/>'
 const point=(i,v,col)=>'<circle class="'+col+'" cx="'+x(i)+'" cy="'+y(v)+'" r="4.8"/>'
 const line=(points,col)=>'<path class="series '+col+'" d="M'+points.map(([i,v])=>x(i)+','+y(v)).join('L')+'"/>'
 return {x,y,rule,point,line,start,end}
}
export const xpos=(box,event,low,high)=>{
 const {left,right,width}=graph,b=box.getBoundingClientRect()
 return Math.max(low,Math.min(high,Math.round(low+((event.clientX-b.left)*width/b.width-left)*(high-low)/(right-left))))
}
function series(run,total){
 const points=[[0,0]]
 let prev=0,active=0,peak=0
 for(const [t,r,w,l,h]of run.rows){
    if(h===active)continue
    if(active/D>prev&&active/D<t)points.push([active/D,0])
    points.push([t,Math.max(0,active/D-t)])
    const debt=h/D-t
    points.push([t,debt]);peak=Math.max(peak,debt)
    active=h;prev=t
 }
 points.push([active/D,0],[total,0])
 return {points,peak}
}
const ceil4=(n,p)=>4*p*Math.ceil(n/(4*p))
export function traceChart(a,b){
 const total=Math.max(a.ticks,b.ticks)
 const z=series(a,total),w=series(b,total)
 const high=ceil4(Math.max(z.peak,w.peak,1),10)
 const ticks=[0,1,2,3,4,5].map(i=>Math.round(i*total/5))
 const g=axes(0,total,0,high,ticks,'HBM ticks left')
 const html=g.start+g.rule(a.origin[0],'onset blue')+g.rule(b.origin[0],'onset teal')+
    g.line(z.points,'blue')+g.line(w.points,'teal')+g.rule(0,'cursorLine')+g.end
 return {html,total,left:g.x(0),position:g.x}
}
export function inspect(run,t){
 let h=0,r=0,w=0
 for(const row of run.rows){
    if(row[0]>t)break
    r+=row[1];w+=row[2];h=row[4]
 }
 return {r,w,debt:Math.max(0,ceil(h)-t)}
}
export function getLines(rows,n){
 const line=(d,miss)=>rows.filter(z=>z[0]===n&&z[2]===d&&z[3]===d&&z[4]===miss).map(z=>z[5])
 const sets=[line(294,0),line(434,0),line(434,1)]
 if(!sets.every(y=>y.length===64&&y.every(t=>t>0)))throw Error('The slot sweep is incomplete.')
 return sets
}
export function sweepChart(sets,k,zoom){
 const start=zoom?6:1
 const all=sets.flatMap(a=>a.slice(start-1))
 const low=Math.floor((Math.min(...all)-30)/100)*100
 const high=low+ceil4(Math.max(...all)-low+10,25)
 const g=axes(start,64,low,high,[start, ...[8,16,24,32,40,48,56,64].filter(i=>i>start)],'Grid time · ticks')
 const cols=['blue','teal','orange']
 let figure=g.start+g.rule(k,'cursorLine')
 for(let i=0;i<3;i++){
    const q=sets[i];figure+=g.line(q.slice(start-1).map((v,j)=>[j+start,v]),cols[i])
 }
 for(let i=0;i<3;i++)figure+=g.point(k,sets[i][k-1],cols[i])
 return figure+g.end
}
