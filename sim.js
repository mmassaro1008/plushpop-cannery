// Economy simulator (individual upgrades, no quota, closing time). Usage: node sim2.js [file-with-econ-region]
const fs=require('fs');
const src=fs.readFileSync(process.argv[2]||__dirname+'/../index.html','utf8');
let region=src.slice(src.indexOf('//@ECON-START'),src.indexOf('//@ECON-END'));
if(process.env.TKK)region=region.replace(/TK_K=[0-9.]+/,'TK_K='+process.env.TKK);
for(const[k,e]of[['HPA','HPA'],['HPB','HPB'],['VALG','VALG'],['INF','INF']])if(process.env[e])region=region.replace(new RegExp(k+'=[0-9.]+'),k+'='+process.env[e]);
const S={money:0,day:1,sk:{core:1},pk:{p_core:1},tickets:0};
const E=new Function('S',region+';return{NL,PNL,LINES,NODES,lv,pl,costOf,avail,isOwned,calc,get ST(){return ST},CT,hpMul,valMul,buyTickets,exitReady,fmt,CLOSE_T,PRESS_T}')(S);
const OH=+process.env.OH||22,SKILL=+process.env.SKILL||1,IDLE=+process.env.IDLE||8;
function income(){
 E.calc();const st=E.ST,d=S.day,lv=E.lv;
 const ws=[['pistol',3.2*0.7,null],['bubble',8.5*0.55*0.6*st.bub,'w_bubble'],['shot',1.7*0.75*(7+st.shotx)*0.42,'w_shot'],['beam',7*1.4*0.85*st.beamx,'w_beam']].filter(w=>!w[2]||lv(w[2]));
 let best=0;for(const[k,v]of ws)best=Math.max(best,k==='beam'?v:v*st.rate*(1+0.6*st.multi));
 const acc=1+0.04*(st.bsize-1)/0.3+0.05*st.aim;
 let dps=best*st.dmg*(1+st.crit*(st.critX-1))*acc*(1+0.25*st.pierce)*(1+0.12*st.splash*(1+0.4*st.chain))*SKILL;
 const fireFrac=st.twin?0.6+0.3*st.twin:0.58;dps*=fireFrac+(1-fireFrac)*st.auto;
 dps+=st.sentries*1.3*st.srate*0.55*st.sdmg*st.dmg*0.85;dps*=1+0.04*st.nova;
 const w=[[E.CT.pink,1]];if(st.mint)w.push([E.CT.mint,.55]);if(st.butter)w.push([E.CT.butter,.3]);if(st.grape)w.push([E.CT.grape,.26]);
 const tw=w.reduce((a,b)=>a+b[1],0);
 let hp=w.reduce((a,b)=>a+b[0].hp*b[1],0)/tw*E.hpMul(d),val=w.reduce((a,b)=>a+b[0].val*b[1]*(b[0].split?1.8:1),0)/tw;
 val=val*(1-st.shiny)+15*st.goldhr*st.shiny;if(st.rainbow)val+=50*0.004;
 const T=st.shift,spawnR=st.spawn*(1+0.05*(d-1))*(1+0.15*st.horde+0.15*st.rain)*(1+st.syrup*0.3);
 const kills=Math.min(spawnR*0.95,dps/hp);
 const combo=Math.min(25,kills*2.2);const cm=1+Math.min(st.combo*combo,1.8);
 // collection: the closing rule costs some fluff (whatever is still on the ground at the whistle)
 const collect=Math.min(0.9,0.38+0.03*lv('v_str')+0.035*lv('v_rad')+0.03*lv('v_fan')+0.04*st.mag+0.03*st.bots*Math.sqrt(st.botspd*st.botr)+0.12*st.storm+0.02*lv('v_time'));
 let fluff=kills*T*st.stuff*collect;
 if(st.mama){const bh=150*E.hpMul(d)*(1+0.1*(d-1));const k=Math.min(st.mamas,Math.floor(dps*st.boss*T*0.4/bh));fluff+=k*(34+st.stuff*6)*st.bossFl*4/val*collect}
 // presses run during the shift and the closing countdown; the hopper buffers bursts but its leftovers are lost
 const thr=st.presses*(st.press/E.PRESS_T)*(T+st.closeT)*0.9*(1+st.dbl);
 const cans=Math.min(fluff,thr,fluff*Math.min(1,(st.cap+thr)/(fluff+1e-9)));
 const per=val*E.valMul(d)*cm*st.comp*st.canV*st.label*(1+9*st.gold);
 return{earn:cans*per*(1+st.ot)*st.pmult,T};
}
function buy(list,cur){let n=0;for(;;){let b=null,bc=Infinity;for(const x of list){if(E.isOwned(x)||!E.avail(x))continue;if(x.id==='p_exit'&&!E.exitReady())continue;const c=E.costOf(x);if(c<bc){bc=c;b=x}}
 if(!b||bc>S[cur])return n;S[cur]-=bc;if(!b.pres){const t=E.buyTickets(b);S.tickets+=t;S.runTk+=t;S.sk[b.id]=1}else S.pk[b.id]=1;n++;E.calc()}}
let time=0,runs=0,runStart=0,shifts=0,idle=0;const log=[];
function newRun(){E.calc();S.money=[0,200,2e3,2e4,2e5,2e6][E.pl('p_cash')];S.day=1;S.runTk=0;const keep=E.pl('p_keep'),old=S.sk;S.sk={core:1};
 if(keep)for(const k of['w_bubble','w_shot','w_beam','c_mint','c_butter','c_grape','c_mama'])if(old[k])S.sk[k]=1;
 const st=E.pl('p_staff');if(st)for(const k of['b_dmg','v_str','f_press','c_lure'])E.LINES[k].nodes.slice(0,st).forEach(n=>S.sk[n.id]=1);runStart=time;idle=0;E.calc()}
newRun();
while(time<(+process.env.MAXH||400)*3600){
 const r=income();if(!isFinite(r.earn)){console.log("NaN at day",S.day,Object.entries(E.ST).filter(([k,v])=>!isFinite(v)),Object.keys(S.sk).slice(-5));process.exit()}S.money+=r.earn;time+=r.T+E.ST.closeT+OH;shifts++;S.day++;
 if(process.env.TR&&S.day%10==0)console.log("d",S.day,"earn",E.fmt(r.earn),"own",Object.keys(S.sk).length,"tk",S.tickets.toFixed(1),"dmg",E.fmt(E.ST.dmg),"lab",E.fmt(E.ST.label));const nb=buy(E.NL,"money");buy(E.PNL,'tickets');if(E.pl('p_exit'))break;
 idle=nb?0:idle+1;
 if(S.day>=10&&idle>=IDLE){runs++;log.push(`run ${runs}: ${((time-runStart)/3600).toFixed(2)}h day ${S.day} +${S.runTk.toFixed(0)}t total ${(time/3600).toFixed(1)}h`);newRun()}
}
console.log(log.filter((_,i)=>i<4||i%6===0||i>log.length-3).join('\n'));
const rd=E.NL.filter(n=>!E.isOwned(n)).length;
console.log('TOTAL hours',(time/3600).toFixed(1),'runs',runs,'shifts',shifts,'exit',E.pl('p_exit'),'R&D unowned at end',rd);
if(process.env.DBG){S.sk={core:1};S.pk={p_core:1};S.day=1;S.money=0;E.calc();console.log(JSON.stringify(E.ST));for(let i=0;i<30;i++){const r=income();S.money+=r.earn;S.day++;buy(E.NL,'money');if(i%3==0)console.log(S.day,r.earn,S.money,Object.keys(S.sk).length)}}
