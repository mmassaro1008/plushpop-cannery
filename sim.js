// Economy simulator: models a reasonably skilled player to estimate time to Golden Retirement.
const fs=require('fs');
const src=fs.readFileSync(process.argv[2]||__dirname+'/../index.html','utf8');
let region=src.slice(src.indexOf('//@ECON-START'),src.indexOf('//@ECON-END'));if(process.env.TKA)region=region.replace(/TK_A=[0-9.]+,TK_K=[0-9.]+/,'TK_A='+process.env.TKA+',TK_K='+process.env.TKK);
const S={money:0,day:1,sk:{core:1},pk:{p_core:1},runEarn:0};
const E=new Function('S',region+';return{quotaFor,N,PN,NODES,NL,PNL,lv,pl,costOf,avail,calc,get ST(){return ST},WEAP,CT,hpMul,valMul,buyTickets,exitReady,fmt}')(S);
const OVERHEAD=+process.env.OH||22, SKILL=+process.env.SKILL||1;
function income(){
 E.calc();const st=E.ST,d=S.day,lv=E.lv;
 const ws=[['pistol',3.2*1*0.7],['bubble',8.5*0.55*0.6],['shot',1.7*0.75*7*0.42],['beam',7*1.4*0.85]].filter(w=>w[0]==='pistol'||lv(E.WEAP[w[0]].need));
 let best=0;for(const[k,v]of ws)best=Math.max(best,k==='beam'?v:v*st.rate*(1+0.6*st.multi));
 const acc=1+0.04*(st.bsize-1)/0.3+0.05*st.aim;
 let dps=best*st.dmg*(1+st.crit*(st.critX-1))*acc*(1+0.25*st.pierce)*(1+0.12*st.splash*(1+0.4*st.chain))*SKILL;
 const fireFrac=st.twin?0.6+0.3*st.twin:0.58;dps*=fireFrac+(1-fireFrac)*st.auto;
 dps+=st.sentries*1.3*st.srate*0.55*st.sdmg*st.dmg*0.85;
 dps*=1+0.04*st.nova;
 const w=[[E.CT.pink,1]];if(st.mint)w.push([E.CT.mint,.55]);if(st.butter)w.push([E.CT.butter,.3]);if(st.grape)w.push([E.CT.grape,.26]);
 const tw=w.reduce((a,b)=>a+b[1],0);
 let hp=w.reduce((a,b)=>a+b[0].hp*b[1],0)/tw*E.hpMul(d),val=w.reduce((a,b)=>a+b[0].val*b[1]*(b[0].split?1.8:1),0)/tw;
 val=val*(1-st.shiny)+15*st.shiny;if(st.rainbow)val+=50*0.004;
 const T=st.shift,spawnR=st.spawn*(1+0.05*(d-1))*(1+0.15*st.horde+0.15*st.rain)*(1+st.syrup*0.3);
 const kills=Math.min(spawnR*0.95,dps/hp);
 const combo=Math.min(25,kills*2.2);const cm=1+Math.min(st.combo*combo,1.8);
 const collect=Math.min(0.96,0.62+0.03*lv('v_str')+0.03*lv('v_rad')+0.04*st.mag+0.04*st.bots+0.15*st.storm+0.02*lv('v_time'));
 let fluff=kills*T*st.stuff*collect;
 if(st.mama){const bh=150*E.hpMul(d)*(1+0.1*(d-1));if(dps*T*0.4>bh)fluff+=(34+st.stuff*6)*st.bossFl*4/val*collect}
 const thr=st.presses*(2.38*st.press)*T*1.3+st.cap;
 const cans=Math.min(fluff,thr);
 const per=val*E.valMul(d)*cm*st.comp*st.canV*st.label*(1+9*st.gold);
 return{earn:cans*per*(1+st.ot)*st.pmult,kills,hp,dps,T};
}
function buyCheapest(list,currency){let bought=0;for(;;){let b=null,bc=Infinity;for(const n of list){if(n.id==='p_exit'&&!E.exitReady())continue;const l=n.pres?E.pl(n.id):E.lv(n.id);if(l>=n.max||!E.avail(n))continue;const c=E.costOf(n);if(c<bc){bc=c;b=n}}
  if(!b||bc>S[currency])return bought;if(!b.pres){const t=E.buyTickets(b);S.tickets+=t;S.runTk+=t}S[currency]-=bc;(b.pres?S.pk:S.sk)[b.id]=(b.pres?E.pl(b.id):E.lv(b.id))+1;bought++}}
S.tickets=0;let time=0,runs=0,runStart=0,bestRate=0,shifts=0;const log=[];
function newRun(){S.money=[0,200,2e3,2e4,2e5,2e6][E.pl('p_cash')];S.day=1;S.runEarn=0;S.runTk=0;const keep=E.pl('p_keep');const old=S.sk;S.sk={core:1};
 if(keep)for(const k of['w_bubble','w_shot','w_beam','c_mint','c_butter','c_grape','c_mama'])if(old[k])S.sk[k]=1;
 const st=E.pl('p_staff');if(st)for(const k of['b_dmg','v_str','f_press','c_lure'])S.sk[k]=st;runStart=time;bestRate=0}
newRun();
let stuck=0;
while(time<(+process.env.MAXH||400)*3600){
 const r=income();S.money+=r.earn;S.runEarn+=r.earn;time+=r.T+OVERHEAD;shifts++;
 if(r.earn>=E.quotaFor(S.day)){S.day++;stuck=0}else stuck++;
 buyCheapest(E.NL,'money');buyCheapest(E.PNL,'tickets');if(E.pl('p_exit'))break;
 const tk=S.runTk;
 if(S.day>=10&&stuck>=(+process.env.STUCK||4)){runs++;log.push(`run ${runs}: ${((time-runStart)/3600).toFixed(2)}h day ${S.day} earn ${E.fmt(S.runEarn)} +${E.fmt(tk)}t total ${(time/3600).toFixed(1)}h`);buyCheapest(E.PNL,'tickets');if(E.pl('p_exit'))break;newRun()}
}
console.log(log.filter((_,i)=>i<6||i%5===0||i>log.length-4).join('\n'));
console.log('TOTAL hours',(time/3600).toFixed(1),'runs',runs,'shifts',shifts,'exit',E.pl('p_exit'),'tickets left',S.tickets);
const unmax=E.PNL.filter(n=>E.pl(n.id)<n.max).map(n=>n.id+':'+E.pl(n.id)+'/'+n.max);console.log('unmaxed',unmax.join(' '));
if(process.env.DIAG){S.sk={core:1};S.pk={p_core:1};S.money=0;S.day=1;S.runEarn=0;for(let i=0;i<120;i++){const r=income();S.money+=r.earn;S.runEarn+=r.earn;S.day++;buyCheapest(E.NL,'money');if(i%8==0)console.log('day',S.day,'earn',E.fmt(r.earn),'kills',r.kills.toFixed(2),'hp',E.fmt(r.hp),'dps',E.fmt(r.dps),'run',E.fmt(S.runEarn),'q',E.fmt(E.quotaFor(S.day)),'tk',S.tickets.toFixed(1))}}
{let tot=0;for(const n of E.PNL){if(n.id==='p_exit'||n.id==='p_core')continue;for(let l=0;l<n.max;l++)tot+=Math.round(n.cost*Math.pow(n.mul,l))}console.log('boardroom total (ex exit)',E.fmt(tot))}
