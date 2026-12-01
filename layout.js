// Precomputes skill tree node positions (force-relaxed chains). Output: layout.json
const fs=require('fs');
const src=fs.readFileSync(process.argv[2]||__dirname+'/../index.html','utf8');
const region=src.slice(src.indexOf('//@ECON-START'),src.indexOf('//@ECON-END'));
const E=new Function('S',region+';return{NL,PNL,LINES,NODES,N,PN}')({sk:{},pk:{}});
const out={};
function lay(list,rows,SC,MIN,iters){
 const P={};const order=rows.map(r=>E.LINES[r[0]]);
 for(const line of order){
  let start,dir;
  if(!line.par.length){P[line.nodes[0].id]=[0,0];continue}
  const pn=E.NODES[line.nodes[0].par[0]];const pp=P[pn.id];
  // direction: from parent anchor to this anchor (original coords), fall back to outward
  let dx=line.x-E.LINES[line.par[0]].x,dy=line.y-E.LINES[line.par[0]].y;
  if(Math.hypot(dx,dy)<1e-6){dx=line.x;dy=line.y}
  // blend with outward-from-center direction so chains fan out
  const ox=line.x,oy=line.y,ol=Math.hypot(ox,oy)||1;let d=Math.hypot(dx,dy);dx=dx/d*0.6+ox/ol*0.4;dy=dy/d*0.6+oy/ol*0.4;d=Math.hypot(dx,dy);dx/=d;dy/=d;
  let x=pp[0]+dx*1.3,y=pp[1]+dy*1.3;
  line.nodes.forEach((n,i)=>{const a=Math.sin(i*0.9)*0.35;const cx=dx*Math.cos(a)-dy*Math.sin(a),cy=dx*Math.sin(a)+dy*Math.cos(a);if(i>0){x+=cx*1.05;y+=cy*1.05}P[n.id]=[x+line.x*SC*0.15,y+line.y*SC*0.15]});
 }
 const ids=list.map(n=>n.id),edges=[];for(const n of list)for(const p of n.par)edges.push([n.id,p]);
 const root=ids[0];
 for(let it=0;it<iters;it++){
  const F={};for(const id of ids)F[id]=[0,0];
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=P[ids[i]],b=P[ids[j]];let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||0.01;
   if(d<MIN){const f=(MIN-d)*0.5;dx/=d;dy/=d;F[ids[i]][0]-=dx*f;F[ids[i]][1]-=dy*f;F[ids[j]][0]+=dx*f;F[ids[j]][1]+=dy*f}
   else if(d<MIN*2.2){const f=0.012/(d*d);dx/=d;dy/=d;F[ids[i]][0]-=dx*f;F[ids[i]][1]-=dy*f;F[ids[j]][0]+=dx*f;F[ids[j]][1]+=dy*f}}
  for(const[a,b]of edges){const pa=P[a],pb=P[b];let dx=pb[0]-pa[0],dy=pb[1]-pa[1],d=Math.hypot(dx,dy)||0.01;const L=1.08,f=(d-L)*0.25;dx/=d;dy/=d;F[a][0]+=dx*f;F[a][1]+=dy*f;F[b][0]-=dx*f;F[b][1]-=dy*f}
  const damp=it<iters*0.7?1:0.5;
  for(const id of ids){if(id===root)continue;P[id][0]+=F[id][0]*damp;P[id][1]+=F[id][1]*damp}
 }
 let md=9;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=P[ids[i]],b=P[ids[j]];md=Math.min(md,Math.hypot(a[0]-b[0],a[1]-b[1]))}
 console.error(list.length,'nodes, min dist',md.toFixed(2));
 for(const id of ids)out[id]=[+P[id][0].toFixed(2),+P[id][1].toFixed(2)];
}
lay(E.NL,E.N,1,1.12,900);lay(E.PNL,E.PN,1,1.12,900);
fs.writeFileSync(__dirname+'/layout.json',JSON.stringify(out));
fs.writeFileSync(__dirname+'/layout_edges.json',JSON.stringify(E.NL.concat(E.PNL).flatMap(n=>n.par.map(p=>[n.id,p,n.br]))));
