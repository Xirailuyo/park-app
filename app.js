// Park day helper. Answers two questions: what's on today's plan, and what to do right now.
// Everything you mark, rate or type is kept on this phone only (localStorage). Your location
// is read only when you allow it, is used on the phone to work out walking times, and is never
// stored or sent anywhere. The only network calls are to ThemeParks.wiki for waits and hours.
{
// ---------- small helpers
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const localDate=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const fmt=h=>{h=((h%24)+24)%24;let H=Math.floor(h),M=Math.round((h-H)*60);if(M==60){H++;M=0}return ((H+11)%12+1)+":"+pad(M)+(H<12?" AM":" PM")};
const clock=t=>{const d=new Date(t);return fmt(d.getHours()+d.getMinutes()/60)};
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?"just now":m==1?"1 min ago":m<90?m+" min ago":Math.round(m/60)+" hours ago"};
const toH=s=>{const m=String(s).trim().match(/^(\d{1,2}):?(\d{2})?\s*([ap])?/i);if(!m)return null;let h=+m[1]+(+(m[2]||0))/60;if(m[3]&&/p/i.test(m[3])&&h<12)h+=12;if(m[3]&&/a/i.test(m[3])&&h>=12)h-=12;return h};
const RATE=["Skip","Maybe","Like","Must"];
const TYPE={ride:"Ride",show:"Show",food:"Food",see:"Walk-around"};
const PARKNAME=k=>k=="cw"?"CityWalk":PARKS[k].s;
const catOf=it=>it&&it.cat?CAT[it.cat]||null:null;
function norm(s){return String(s).toLowerCase().replace(/[™®'’.:!,&()\-]/g," ").replace(/\b(the|harry potter and|universal|illumination s|starring jimmy fallon)\b/g," ").replace(/\s+/g," ").trim()}
const short=n=>n.replace(/^Universal /,"").split(":")[0];

// ---------- everything you can do, in one list
for(const r of RIDES){r.key="r"+r.id;r.type="ride";r.grp=r.k=="walk"||r.k=="meet"?"see":"ride";r.geo=GEO[r.id];r.cat=CATOF[r.id]||null}
for(const s of SHOWS){s.key="s:"+s.n;s.type="show";s.grp="show";s.geo=GEO[s.n]||GEO[CATOF[s.n]]||null;s.cat=CATOF[s.n]||null}
for(const f of FOOD){f.type="food";f.grp="food";f.n=CAT[f.cat]?CAT[f.cat].n:f.cat}
for(const x of EXTRA)x.grp="see";
const ITEMS=[...RIDES,...SHOWS,...EXTRA,...FOOD];
const BYKEY={};for(const i of ITEMS)BYKEY[i.key]=i;
const ALIAS={6016:"hogwarts express king s cross station",6015:"hogwarts express hogsmeade station",13100:"ollivanders experience in diagon alley",13098:"ollivanders experience in hogsmeade",6001:"high in sky seuss trolley train ride",5997:"one fish two fish red fish blue fish"};

// ---------- saved state (this phone only)
let S={v:2,ts:0,want:{},wts:{want:3,soon:2,near:2,now:1},grp:"all",liveShow:{},rate:{},live:{},done:{},pdone:{},park:{},area:{},hours:{usf:[9,21],ioa:[9,21],epic:[9,21]},sched:{},showT:{},showR:{},names:["You","Partner"]};
try{const j=JSON.parse(localStorage.getItem("pdh1")||"null");
 if(j&&j.v==2)S=Object.assign(S,j);
 else if(j&&j.v==1){for(const k of ["rate","live","hours","showT","showR","names"])if(j[k])S[k]=j[k];
  for(const [d,ids] of Object.entries(j.done||{}))for(const id of ids){(S.done["r"+id]=S.done["r"+id]||[]).push(d)}
  for(const [d,p] of Object.entries(j.park||{}))S.park[d]=[p,0];
  S.area=j.loc||{}}}catch(e){}
if(!S.names)S.names=["You","Partner"];
for(const k of ["want","liveShow"])if(!S[k])S[k]={};if(!S.wts)S.wts={want:3,soon:2,near:2,now:1};if(!S.grp)S.grp="all";
for(const [a,b] of [["f:hooligans","f:maccone"],["f:sirene","f:crepe"],["f:greeneggs","f:tots"]])if(S.done[a]){S.done[b]=S.done[a];delete S.done[a]}
function save(){S.ts=Date.now();try{localStorage.setItem("pdh1",JSON.stringify(S))}catch(e){}}
const NM=()=>esc(S.names[1]||"Partner");

// ---------- which day, which park, what time
const today=localDate(new Date());
const isTrip=d=>DAYS.some(x=>x[0]==d);
const DAYLIST=isTrip(today)?DAYS:[[today,"Today (test)"],...DAYS];
const dayLabel=d=>(DAYLIST.find(x=>x[0]==d)||[,d])[1];
const cur={open:null,tune:false,shown:6,day:today,tab:"now",time:null,more:"rides",q:"",filter:"all",editShow:null,pos:null,locating:false,locMsg:"",test:{},testing:false};
const isToday=()=>cur.day==today;
function nowH(){if(cur.time!=null)return cur.time;const d=new Date();return d.getHours()+d.getMinutes()/60}
function setDay(d){cur.day=d;const st=STEPS[d];cur.time=d==today?null:st&&st.length?Math.round(st[0][0]*4)/4:10}
// Live clock only on today with no time picked; anything else is a preview at the time picked
const clockLive=()=>cur.time==null&&isToday();
const atTxt=()=>clockLive()?"now":"at "+fmt(nowH());
const tmInput=()=>`<input type="time" id="tm" value="${pad(Math.floor(nowH()))}:${pad(Math.round((nowH()%1)*60)%60)}" aria-label="Time to preview">`;
function timeCard(){
 if(clockLive())return `<div class="card timec"><div class="row sb"><div><b>Live clock: ${fmt(nowH())}</b><div class="mut">${isTrip(today)?"Now means the real time right now.":`Test day. Your park days are January 14 to 18; today this runs on the real clock and today's live waits so you can check it works.`}</div></div><label class="mut c">Preview a time<br>${tmInput()}</label></div></div>`;
 return `<div class="card timec preview"><div class="row sb"><div><b>Previewing ${esc(isToday()?"today":dayLabel(cur.day))} at ${fmt(nowH())}</b><div class="mut">${isToday()?"You picked this time, so everything shows what the app would suggest then.":"Not today, so the app shows what it would suggest at this time. Change it to see another part of the day. On the day itself it follows the real clock."}</div></div><label class="mut c">Time<br>${tmInput()}</label></div>${isToday()?'<button class="btn alt sm" id="nowb">Back to the live clock</button>':""}</div>`}
setDay(today);
const steps=(d=cur.day)=>STEPS[d]||[];
function park(){const d=cur.day,m=S.park[d],p=cur.pos;let best=m?[m[0],m[1]]:null;
 if(isToday()&&p&&p.park&&Date.now()-p.t<30*60000&&(!best||p.t>best[1]))best=[p.park,p.t];
 if(best)return best[0];
 const st=steps(),h=nowH();let k=null;for(const s of st)if(s[0]<=h+.01)k=s[4];if(!k&&st.length)k=st[0][4];
 return k||DEFPARK[d]||"usf"}
const P=()=>PARKS[park()];
const landName=(id,pk=park())=>{const p=PARKS[pk];return p?((p.lands.find(l=>l[0]==id)||[,""])[1]):""};
function hours(pk=park()){const s=S.sched[pk]&&S.sched[pk].days&&S.sched[pk].days[cur.day];return s?[s[0],s[1]]:S.hours[pk]||[9,21]}
function hoursNote(pk=park()){const s=S.sched[pk]&&S.sched[pk].days&&S.sched[pk].days[cur.day];return s?`Universal's posted hours${s[2]!=null?`, early entry from ${fmt(s[2])}`:""}`:"your hours in More; Universal hasn't posted this day yet"}
const openNow=()=>{const h=nowH(),[o,c]=hours();return h>=o-.5&&h<c};

// ---------- waits
function dowF(r,day){const w=new Date(day+"T12:00:00").getDay();const t=T[r.id];if(!t)return 1;const i={5:0,6:1,0:2,1:3}[w];return i==null?1:t.d[i]}
const holiday=(day,pk)=>{const h=HOL[day];return h?(pk?h[pk]:1.1):1};
function typ(r,h,day=cur.day){const t=T[r.id];if(!t)return null;let x=Math.max(8,Math.min(21,h))-8,i=Math.floor(x),f=x-i;const a=t.h[i],b=t.h[Math.min(13,i+1)];return Math.max(5,Math.round((a+(b-a)*f)*dowF(r,day)*holiday(day,r.park)/5)*5)}
function live(r){const L=(S.live[cur.day]||{})[r.id];if(!L)return null;const age=(Date.now()-L[1])/60000;return {w:L[0],age,fresh:age<45,feed:!!L[3],st:L[4]||"OPERATING"}}
function look(r){const h=nowH(),[o,c]=hours(r.park),T0=typ(r,h)||15,L=live(r);const W=L&&L.fresh&&L.w!=null?L.w:T0;let later=[],best=[99,h];
 for(let x=Math.ceil(h+.01);x<=c-1;x++){const v=typ(r,x)||T0;later.push(v);if(v<best[0])best=[v,x]}
 const avg=later.length?later.reduce((a,b)=>a+b,0)/later.length:W;let flag=0;
 if(L&&L.fresh&&L.w!=null){if(L.w<=T0-10&&L.w<=T0*.75)flag=1;else if(L.w>=T0+10&&L.w>=T0*1.3)flag=-1}
 return {T0,W,L,avg,best,flag}}
const isDown=r=>{const L=live(r);return !!(L&&L.fresh&&L.st!="OPERATING")};

// ---------- ratings and enjoyment
// How much you want it, 1 to 5 (same scale as your ratings page). Your tap here wins, then the
// ratings page; anything unrated gets an estimate from how much people enjoy it, kept low for
// the plain outdoor coasters you said to drop.
const WANT=["","Skip it","Only if it's right there","Nice to do","Really want to","Must do"];
const wantId=it=>it.cat||it.key;
const joyOf=x=>JOY[x.id!=null?x.id:x.n]||null;
function want(it){const u=S.want[wantId(it)];if(u)return {v:u,src:"you"};
 if(it.cat&&RATED[it.cat])return {v:RATED[it.cat],src:"rated"};
 const c=catOf(it),j=joyOf(it),sc=c&&c.sc?c.sc:j?j[0]:3.6;let e=Math.max(1.5,Math.min(4,1+(sc-2.2)*1.2));
 if(it.me!=null){const o=(it.me==0||it.co==0)?0:(it.me+it.co)/2;if(o===0)e=Math.min(e,1.5);else if(o>=3)e=Math.max(e,4)}
 if(it.type=="food")e=Math.min(e,3);return {v:Math.round(e*2)/2,src:"est"}}
const wantTxt=w=>w.src=="est"?`Want ~${w.v} (guess)`:`Want ${w.v}${w.src=="you"?" (set here)":""}`;
const joyTag=x=>{const j=joyOf(x);if(!j)return "";const v=j[0]%1?j[0].toFixed(1):j[0];return `<span class="tag joy ${j[0]>=4.5?"top":""}" title="${j[1]=="g"?"TouringPlans reader rating":"TouringPlans expert rating"}">★ ${v} ${j[1]=="g"?"guests":"experts"}</span>`};

// ---------- done marks: {key: [days]}. Practice-day marks never affect park days.
const doneDays=k=>S.done[k]||[];
const doneToday=k=>doneDays(k).includes(cur.day);
const doneTrip=k=>doneDays(k).filter(d=>isTrip(d)&&d<cur.day);
// Done on any park day (or on the day shown) keeps it out of every recommendation for good.
const doneEver=k=>doneToday(k)||doneDays(k).some(isTrip);
function undoAll(k){const a=doneDays(k).filter(d=>d!=cur.day&&!isTrip(d));if(a.length)S.done[k]=a;else delete S.done[k];save()}
function toggleDone(k){const a=doneDays(k).slice(),i=a.indexOf(cur.day);i<0?a.push(cur.day):a.splice(i,1);if(a.length)S.done[k]=a;else delete S.done[k];save()}
const doneLabel=k=>{const a=doneDays(k).filter(d=>isTrip(d)||d==cur.day);return a.length?"Done "+a.map(d=>d==cur.day?(isToday()?"today":dayLabel(d)):dayLabel(d)).join(", "):""};

// ---------- where you are
function distM(a,b){const R=6371000,q=Math.PI/180,dLat=(b[0]-a[0])*q,dLng=(b[1]-a[1])*q*Math.cos((a[0]+b[0])/2*q);return R*Math.hypot(dLat,dLng)}
const walkMin=(a,b)=>(!a||!b)?null:Math.max(1,Math.round(distM(a,b)*1.5/70)+1);
function nearest(g){let best=null;for(const i of ITEMS){if(!i.geo||!PARKS[i.park])continue;const d=distM(g,i.geo);if(!best||d<best.d)best={it:i,d}}return best}
function parkCentre(pk){const g=ITEMS.filter(i=>i.park==pk&&i.geo).map(i=>i.geo);return [g.reduce((a,b)=>a+b[0],0)/g.length,g.reduce((a,b)=>a+b[1],0)/g.length]}
function landCentre(pk,land){const g=ITEMS.filter(i=>i.park==pk&&i.land==land&&i.geo).map(i=>i.geo);return g.length?[g.reduce((a,b)=>a+b[0],0)/g.length,g.reduce((a,b)=>a+b[1],0)/g.length]:parkCentre(pk)}
function here(){const pk=park(),p=cur.pos;
 if(isToday()&&p&&!p.override&&p.park==pk&&Date.now()-p.t<20*60000)return {geo:p.g,gps:true,label:p.near?`Near ${short(BYKEY[p.near].n)}`:"In the park",land:p.near?BYKEY[p.near].land:null};
 const land=S.area[pk]||P().lands[0][0];return {geo:landCentre(pk,land),gps:false,label:landName(land),land}}
const walk=it=>walkMin(here().geo,it.geo)??6;
function locate(quiet){if(!navigator.geolocation){cur.locMsg="This browser can't share your location. Pick your area instead.";render();return}
 cur.locating=true;cur.locMsg="";if(!quiet)render();
 navigator.geolocation.getCurrentPosition(p=>{const before=park();const g=[p.coords.latitude,p.coords.longitude],n=nearest(g),inPark=n&&n.d<350;
  cur.pos={g,t:Date.now(),acc:Math.round(p.coords.accuracy||0),park:inPark?n.it.park:null,near:inPark?n.it.key:null};
  if(inPark&&n.it.land)S.area[n.it.park]=n.it.land;
  if(!inPark){let bp=null;for(const k of Object.keys(PARKS)){const d=distM(g,parkCentre(k));if(!bp||d<bp[1])bp=[k,d]}
   cur.locMsg=`You're about ${bp[1]>=1500?Math.round(bp[1]/1000)+" km":Math.round(bp[1]/10)*10+" m"} from ${PARKS[bp[0]].n}, so walking times use the area you pick below.`}
  cur.locating=false;save();render();if(park()!=before)refresh()},
 e=>{cur.locating=false;cur.locMsg=e.code==1?"Location is blocked for this site. You can allow it in the browser's site settings, or pick your area below.":"The phone couldn't get a location fix just now. Pick your area below, or try again.";render()},
 {enableHighAccuracy:true,timeout:15000,maximumAge:60000})}

// ---------- the plan
function stepDone(i,d=cur.day){const s=steps(d)[i];return (S.pdone[d]||[]).includes(i)||(s&&s[3].length>0&&s[3].every(k=>doneDays(k).includes(d)))}
function nowIdx(){const st=steps(),h=nowH();let k=-1;st.forEach((s,i)=>{if(s[0]<=h+.01)k=i});return k}
function planNow(){const st=steps();if(!st.length)return null;let i=Math.max(0,nowIdx());while(i<st.length&&stepDone(i))i++;if(i>=st.length)return null;return {i,s:st[i],later:st[i][0]>nowH()+.01}}
function itemStatus(it){if(doneToday(it.key))return "done";if(doneEver(it.key))return doneLabel(it.key).toLowerCase();if(it.type=="ride"){if(it.closed)return "closed";if(isDown(it))return "down now";return look(it).W+" min"}
 if(it.type=="show"){const n=nextShow(it);return n==null?"":fmt(n)}return ""}
function ichip(k){const it=BYKEY[k];if(!it)return "";const st=itemStatus(it),d=doneToday(k);return `<button class="ichip ${d?"is-done":""}" data-done="${esc(k)}" aria-pressed="${d}" title="${d?"Tap to undo":"Tap when done"}">${d?"✓ ":""}${esc(short(it.n))}${st&&!d?` <span class="mut">${esc(st)}</span>`:""}</button>`}

// ---------- shows
function showTimes(s){const L=(S.liveShow[cur.day]||{})[s.n];if(L&&L.length&&!S.showT[s.n])return L;const raw=S.showT[s.n]||s.t;if(raw=="close")return [hours(s.park)[1]-.25];if(raw=="feed")return [];return raw.split(",").map(toH).filter(x=>x!=null)}
const liveTimes=s=>!!((S.liveShow[cur.day]||{})[s.n]||[]).length&&!S.showT[s.n];
function nextShow(s,minLead=0){const h=nowH();return showTimes(s).find(t=>(t-h)*60>=minLead)}

// ---------- options for the next hour
const WTS=[["want","How much we want it"],["soon","Soon (short wait or starts soon)"],["near","Close by"],["now","Better now than later"]];
const LVL=["Off","Low","Med","High"];
const GRPS=[["all","Everything"],["ride","Rides"],["show","Shows"],["food","Food"],["see","Things to see"]];
const gauss=(h,c,w)=>Math.exp(-Math.pow((h-c)/w,2));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function option(it,h,ctx){
 if(it.closed||doneEver(it.key))return null;
 const W=want(it);if(W.v<=1)return null;
 const [o,c]=hours(it.park=="cw"?ctx.pk:it.park);
 const wk=it.park=="cw"?15:walk(it);let wait=0,start=h+wk/60,end,timing=.5,x={it,W,wk};
 if(it.type=="ride"){if(isDown(it)&&!ctx.allDown)return null;const L=look(it);wait=L.W;x.L=L;x.wait=wait;
  timing=.5+.5*clamp((L.avg-L.W)/Math.max(L.avg,15),-1,1);end=h+(wk+wait+it.dur)/60;if(h+wk/60>c-.05)return null}
 else if(it.type=="show"){const nt=nextShow(it,wk+3);if(nt==null)return null;start=nt;end=nt+it.dur/60;x.nt=nt;if((nt-h)*60>180)return null;
  const left=showTimes(it).filter(t=>t>=nt).length;timing=left<=1?1:left==2?.75:.5}
 else if(it.type=="food"){wait=it.meal?10:5;end=h+(wk+wait+it.dur)/60;
  timing=it.meal?Math.max(gauss(h,12.25,1.1),gauss(h,18.4,1.2)):.45+.25*gauss(h,15.5,1.5);if(it.meal&&timing<.25)timing*=.5;if(h+wk/60>c-.25)return null}
 else{end=h+(wk+it.dur)/60;if(h+wk/60>c-.25)return null}
 const T=Math.round((end-h)*60),startIn=Math.round((start-h)*60);
 x.T=T;x.startIn=startIn;x.end=end;x.inHour=it.type=="show"?startIn<=60:T<=75;
 const comp={want:Math.pow((W.v-1)/4,1.3),soon:it.type=="show"?clamp(1-(startIn-5)/75,0,1):clamp(1-(T-15)/90,0,1),near:Math.exp(-wk/12),now:timing};
 let num=0,den=0;for(const [k] of WTS){const w=+S.wts[k]||0;num+=w*comp[k];den+=w}
 let sc=den?num/den:comp.want;
 // Want also scales the whole score, so something you'd only do if it's right there can't beat a must-do just by being close
 sc*=1-(+S.wts.want/3)*.8*(1-comp.want);
 x.plan=ctx.boost.has(it.key);if(x.plan)sc+=.12;

 if(!x.inHour)sc*=.55;
 // A line much shorter than usual is a deal: give it a real bump, bigger the better the deal
 if(x.L&&x.L.flag==1){const d=clamp((x.L.T0-x.L.W)/Math.max(x.L.T0,15),0,.7);sc*=1.25+.6*d;x.deal=Math.round(x.L.T0-x.L.W)}
 if(it.type=="food")sc*=it.meal?.35+.65*timing:.8;
 x.sc=sc;x.comp=comp;return x}
function options(){const h=nowH(),pk=park(),pn=planNow(),boost=new Set(pn?pn.s[3]:[]);
 const parkRides=RIDES.filter(r=>r.park==pk&&!r.closed),allDown=parkRides.length>0&&parkRides.every(isDown);
 const ctx={pk,boost,allDown},out=[];
 for(const it of ITEMS){if(!(it.park==pk||(it.park=="cw"&&pk!="epic")))continue;if(S.grp!="all"&&it.grp!=S.grp)continue;const x=option(it,h,ctx);if(x)out.push(x)}
 out.sort((a,b)=>b.sc-a.sc);
 // In Everything, keep food from crowding out the rest: at most two food spots in the first eight
 if(S.grp=="all"){const top=[],rest=[];let f=0;for(const x of out){if(x.it.type=="food"&&top.length<8){if(f<2){f++;top.push(x)}else rest.push(x)}else if(top.length<8)top.push(x);else rest.push(x)}
  out.length=0;out.push(...top,...rest.sort((a,b)=>b.sc-a.sc))}
 return {list:out,allDown}}
function flagTag(L){return !L?"":L.flag==1?'<span class="tag good">Shorter than usual</span>':L.flag==-1?'<span class="tag bad">Longer than usual</span>':""}
const hm=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"");
function whyLine(x){const it=x.it,p=[],c=x.comp;
 if(x.plan)p.push("on your plan for now");
 if(x.W.v>=4.5)p.push(x.W.src=="est"?"people love it":"a must for you");else if(x.W.v>=4)p.push(x.W.src=="est"?"highly rated by visitors":"you really want it");
 if(it.type=="ride"&&x.L){const L=x.L;if(L.flag==1)p.push(`line is ${x.deal} min shorter than usual right now`);else if(L.best[0]<99&&L.best[0]<=L.W-15&&L.best[0]<=L.W*.7)p.push(`line often drops to ~${L.best[0]} by ${fmt(L.best[1])}`);else if(L.avg>L.W+5)p.push("line is usually longer later")}
 if(it.type=="show"&&c.now>=1)p.push("last showing today");
 if(it.type=="food"&&it.meal&&c.now>.6)p.push("good time to eat");
 if(x.wk<=4&&it.park!="cw")p.push("right near you");
 if(!x.inHour)p.push(it.type=="show"?"starts more than an hour from now":"takes more than an hour");
 const s=p.join(", ");return s?s[0].toUpperCase()+s.slice(1)+".":""}
function firstSentence(t){const m=String(t||"").match(/^.*?[.!?](\s|$)/);return m?m[0].trim():String(t||"")}
function kindTxt(it){const c=catOf(it);if(it.type=="food")return it.meal?"Meal":"Snack or treat";if(c&&c.t)return c.t.ty;if(c&&c.f&&c.f!="Show"&&c.f!="Food")return c.f;return it.type=="ride"?KIND[it.k]:TYPE[it.grp]}
function wantBtns(it){const w=want(it),id=wantId(it);return `<div class="wantrow" role="group" aria-label="How much you want it">${[1,2,3,4,5].map(n=>`<button data-want="${esc(id)}" data-v="${n}" aria-pressed="${w.src!="est"&&Math.round(w.v)==n}" title="${esc(WANT[n])}">${n}</button>`).join("")}<span class="mut">${esc(w.src=="est"?"Not rated: guess "+w.v:WANT[Math.round(w.v)])}</span></div>`}
function details(it,x){const c=catOf(it),t=c&&c.t;let h=`<div class="det">`;
 if(c&&c.d)h+=`<p>${esc(c.d)}</p>`;else if(it.note)h+=`<p>${esc(it.note)}</p>`;
 if(t)h+=`<dl class="facts"><dt>Thrill</dt><dd>${t.th}/5 · ${esc(t.ty)}</dd><dt>Indoor?</dt><dd>${esc(t.wh)}</dd><dt>Height</dt><dd>${esc(t.h)}</dd><dt>Motion sickness</dt><dd>${esc(t.sk)}</dd><dt>What it does</dt><dd>${esc(t.st)}</dd></dl>${t.why?`<p class="mut">${esc(t.why)}</p>`:""}`;
 if(c&&c.b)h+=`<p><b>What people say:</b> ${esc(c.b)}</p>`;
 if(it.type=="ride"&&!it.closed){const L=x&&x.L||look(it);h+=`<p class="mut">Usually ~${L.T0} min at this hour${L.best[0]<99?`; shortest later today ~${L.best[0]} at ${fmt(L.best[1])}`:""}. Ride lasts about ${it.dur} min.</p>`}
 if(it.type=="show"){const ts=showTimes(it);h+=`<p class="mut">${ts.length?`${liveTimes(it)?"Today's times from Universal's feed":"Usual times"}: ${ts.map(fmt).join(", ")}`:"Times are in the official app on the day"}. About ${it.dur} min.</p>`}
 if(it.type=="food"&&it.note)h+=`<p class="mut">${esc(it.note)}</p>`;
 if(c&&c.st=="check")h+=`<p class="note warn">Check in the official app that it's open.</p>`;
 if(it.park=="cw")h+=`<p class="mut">At CityWalk, outside the park gates. Walk time is a rough guess.</p>`;
 h+=`<div class="lab">How much do you want it?</div>${wantBtns(it)}`;
 if(c&&c.u&&/^https:\/\/(www\.|blog\.)?universalorlando\.com\//.test(c.u))h+=`<p><a href="${esc(c.u)}" target="_blank" rel="noopener noreferrer">More on Universal's site</a></p>`;
 return h+`</div>`}
function optCard(x,top){const it=x.it,open=cur.open==it.key;
 const big=it.type=="ride"?`<div class="big">${x.wait}</div><div class="mut">min wait</div>`:it.type=="show"?`<div class="big">${fmt(x.nt).replace(/ [AP]M/,"")}</div><div class="mut">starts</div>`:`<div class="big">${x.wk}</div><div class="mut">min walk</div>`;
 const tags=[];if(x.L&&x.L.flag)tags.push(flagTag(x.L));tags.push(`<span class="tag ${x.W.src=="est"?"":"good"}">${esc(wantTxt(x.W))}</span>`);
 if(it.type!="food"||it.park=="cw")tags.push(`<span class="tag">${x.wk} min walk</span>`);
 tags.push(`<span class="tag">Done by ${fmt(x.end)}</span>`);
 const th=catOf(it)&&catOf(it).t;if(th)tags.push(`<span class="tag">Thrill ${th.th}/5</span>`);
 if(x.L&&x.L.L&&x.L.L.fresh&&x.L.L.w!=null)tags.push(`<span class="tag">Live wait</span>`);else if(it.type=="ride")tags.push(`<span class="tag">Usual wait</span>`);
 if(x.plan)tags.push(`<span class="tag sr">On your plan</span>`);

 const desc=catOf(it)&&catOf(it).d?firstSentence(catOf(it).d):(it.note||"");
 return `<div class="card opt ${top?"pick":""}"><div class="row sb top"><div><${top?"h3":"b"}>${esc(it.n)}</${top?"h3":"b"}><div class="mut">${esc(landName(it.land,it.park)||PARKNAME(it.park))} · ${esc(kindTxt(it))}</div></div><div class="right">${big}</div></div>
 <div class="tags">${tags.join("")}</div>${desc?`<p class="m0">${esc(desc)}</p>`:""}<p class="mut m0 why">${esc(whyLine(x))}</p>
 ${open?details(it,x):""}<div class="row"><button class="btn ${top?"":"alt"} sm" data-done="${esc(it.key)}">We did it</button><button class="btn alt sm" data-open="${esc(it.key)}" aria-expanded="${open}">${open?"Less":"Details and rating"}</button></div></div>`}
function tuneCard(){const summ=WTS.map(([k,l])=>`${l.split(" (")[0]}: ${LVL[S.wts[k]]}`).join(" · ");
 let h=`<section class="card tune"><div class="row sb top"><div><div class="lab">What matters right now</div>${cur.tune?"":`<div class="mut">${esc(summ)}</div>`}</div><button class="btn alt sm" id="tuneb" aria-expanded="${!!cur.tune}">${cur.tune?"Done":"Change"}</button></div>`;
 if(cur.tune){h+=WTS.map(([k,l])=>`<div class="wrow"><span>${esc(l)}</span><div class="seg sm" role="group" aria-label="${esc(l)}">${LVL.map((v,i)=>`<button data-w="${k}" data-v="${i}" aria-pressed="${S.wts[k]==i}">${v}</button>`).join("")}</div></div>`).join("")+
  `<p class="note tiny">High on "How much we want it" keeps your must-dos near the top even when they're further away. Your location changes "Close by".</p><button class="link" id="wreset">Back to the usual mix</button>`}
 h+=`<div class="chips2 mt">${GRPS.map(([k,v])=>`<button class="gchip" data-grp="${k}" aria-pressed="${S.grp==k}">${v}</button>`).join("")}</div></section>`;return h}
function liveLine(){const t=cur.test[park()];
 if(!t)return `<p class="note">Live waits: checking… <button class="link" data-t="live">Open the live test</button></p>`;
 if(!t.ok)return `<p class="note warn">Live waits didn't load (${esc(t.err)}), so these use typical waits. <button class="link" data-t="live">Open the live test</button></p>`;
 return `<p class="note">Live waits for ${esc(P().s)}: ${t.matched} rides, updated ${clock(t.t)}. <button class="link" data-t="live">Open the live test</button></p>`}
function timeRow(){return `<div class="bar small"><label>Time used<input type="time" id="tm" value="${pad(Math.floor(nowH()))}:${pad(Math.round((nowH()%1)*60)%60)}"></label>${cur.time==null?'<span class="tag">Live clock</span>':(isToday()?'<button class="btn alt sm" id="nowb">Use live clock</button>':"")}</div>`}
function vNow(){let h=timeCard();const pk=park(),hr=here();
 if(!isToday())h+=`<p class="note">Previews use typical waits. On the day, the app uses live waits and your location.</p>`;
 h+=`<section class="card where"><div class="row sb top"><div><div class="lab">Where you are</div><b>${esc(hr.label)}</b> <span class="mut">in ${esc(P().n)}</span>${hr.gps?`<div class="mut">From your location, ${ago(cur.pos.t)}</div>`:""}</div>${isToday()?`<button class="btn sm" id="locb" ${cur.locating?"disabled":""}>${cur.locating?"Finding you…":cur.pos?"Update":"Use my location"}</button>`:""}</div>
 ${cur.locMsg?`<p class="note">${esc(cur.locMsg)}</p>`:""}<label class="lab2">${hr.gps?"Not right? Pick your area":"Pick your area"}<select id="area">${P().lands.map(l=>`<option value="${l[0]}" ${hr.land==l[0]?"selected":""}>${esc(l[1])}</option>`).join("")}</select></label>
 ${isToday()?'<p class="note tiny">Your location stays on this phone. It is only used to work out walking times.</p>':""}</section>`;
 const pn=planNow();
 if(pn)h+=`<section class="card plannow"><div class="lab">${pn.later?(clockLive()?"Next on your plan":"Next on your plan after "+fmt(nowH())):"On your plan "+atTxt()}</div><div><b>${esc(pn.s[1])}</b> · ${esc(pn.s[2])}</div>${pn.s[3].length?`<div class="chips2">${pn.s[3].map(ichip).join("")}</div>`:""}<div class="row"><button class="btn alt sm" data-step="${pn.i}">Mark this step done</button><button class="link" data-t="plan">Whole day</button></div></section>`;
 else if(steps().length)h+=`<section class="card plannow"><div class="lab">Your plan</div><b>Every step for ${esc(dayLabel(cur.day))} is done.</b></section>`;
 const [o,c]=hours();if(!openNow())h+=`<p class="note warn">${esc(P().n)} is open ${fmt(o)} to ${fmt(c)} (${esc(hoursNote())}). These options are for ${clockLive()?"that time":"the time you picked"}.</p>`;
 h+=tuneCard();
 const {list,allDown}=options();
 if(allDown)h+=`<p class="note warn">The live feed shows every ride here closed right now, so these use typical waits.</p>`;
 const inH=list.filter(x=>x.inHour).length;
 h+=`<h2 class="land">${clockLive()?"Options for the next hour":"Options for the hour from "+fmt(nowH())}</h2><p class="note">${list.length?`${inH} fit in that hour, best first. ${list.length-inH?`${list.length-inH} more take longer or start later.`:""}`:""}</p>`;
 if(!list.length)h+=`<div class="card">Nothing left here${S.grp!="all"?" in this group":""} that you haven't done or marked Skip. Try Everything, Search, or another park.</div>`;
 else{const n=Math.min(list.length,cur.shown);h+=list.slice(0,n).map((x,i)=>optCard(x,i==0)).join("");
  if(list.length>n)h+=`<button class="btn alt w100" id="moreb">Show ${Math.min(8,list.length-n)} more (${list.length-n} left)</button>`;
  else if(n>6)h+=`<button class="link" id="lessb">Show fewer</button>`}
 const dn=ITEMS.filter(i=>doneEver(i.key));
 if(dn.length){h+=`<section class="card"><div class="row sb"><b>Done so far: ${dn.length}</b><button class="btn alt sm" id="donel" aria-expanded="${!!cur.showDone}">${cur.showDone?"Hide":"Show and undo"}</button></div>`+
  (cur.showDone?`<p class="note">These stay out of your options on every day. Undo brings one back.</p>`+dn.map(i=>`<div class="row sb dnrow"><span>${esc(i.n)} <span class="mut">${esc(doneLabel(i.key).replace(/^Done /,""))}</span></span><button class="btn alt sm" data-undoall="${esc(i.key)}">Undo</button></div>`).join(""):"")+`</section>`}
 h+=isToday()?liveLine():"";return h}

// ---------- plan view
function vPlan(){const st=steps(),d=cur.day;
 if(!st.length)return `<div class="card info"><b>${esc(dayLabel(d))} isn't one of your park days.</b> Pick a day above to see its plan.</div>`;
 const ni=nowIdx(),pks=[...new Set(st.map(s=>s[4]))].map(k=>PARKS[k].n).join(", then "),tagTxt=clockLive()?"Now":"At "+fmt(nowH());
 const win=i=>{const a=st[i][0],b=i+1<st.length?st[i+1][0]:hours(st[i][4])[1];return b>a+.01?`${fmt(a)} to ${fmt(b)}`:fmt(a)};
 let h=timeCard()+`<p class="note">${esc(pks)}. From your trip plan; times assume last January's hours. The highlighted step is the one for the time above. Tick a step when it's done; marking a ride, show or food done anywhere ticks it here too. Tap a tick again to undo it.</p><ol class="steps">`;
 st.forEach((s,i)=>{const dn=stepDone(i);h+=`<li class="step ${dn?"is-done":""} ${i==ni&&!dn?"is-now":""}"><button class="tick" data-step="${i}" aria-pressed="${dn}" aria-label="${dn?"Mark not done":"Mark done"}">${dn?"✓":""}</button><div><div><b>${win(i)}</b>${/\d/.test(s[1])?"":` <span class="mut">${esc(s[1])}</span>`}${i==ni&&!dn?` <span class="tag sr">${tagTxt}</span>`:""}</div><div>${esc(s[2])}</div>${s[3].length?`<div class="chips2">${s[3].map(ichip).join("")}</div>`:""}</div></li>`});
 h+=`</ol>`;
 return h}

// ---------- search
function matches(it,q){const c=catOf(it);const hay=norm([it.n,it.note||"",landName(it.land,it.park),it.park=="cw"?"citywalk":PARKS[it.park].n,TYPE[it.grp]||"",it.k?KIND[it.k]:"",c?c.f:"",c?c.d:"",c&&c.t?c.t.ty:""].join(" "));return q.split(" ").every(w=>hay.includes(w))}
function results(){const q=norm(cur.q);let list=q?ITEMS.filter(i=>matches(i,q)):ITEMS.filter(i=>i.park==park());
 if(cur.filter=="todo")list=list.filter(i=>!doneEver(i.key)&&!i.closed);else if(cur.filter=="done")list=ITEMS.filter(i=>doneDays(i.key).some(d=>isTrip(d)||d==cur.day)&&(!q||matches(i,q)));
 if(!list.length)return `<p class="note">${cur.filter=="done"?"Nothing marked done yet.":"Nothing matches. Try a shorter word, like kong or crepe."}</p>`;
 return list.map(it=>{let extra="";if(it.type=="ride"){if(it.closed)extra="Closed for refurbishment";else if(isDown(it))extra="Down right now";else{const L=live(it);extra=L&&L.fresh&&L.w!=null?`${L.w} min now`:`usually ~${look(it).T0} min`}}
  else if(it.type=="show"){const n=nextShow(it);extra=n!=null?`Next ${fmt(n)}`:""}else if(it.type=="food")extra=it.meal?"Meal":"Snack";
  const w=want(it),dl=doneLabel(it.key),dn=doneEver(it.key),open=cur.open==it.key;
  return `<div class="item ${dn?"is-done":""}"><div class="row sb top"><div><b>${esc(it.n)}</b><div class="mut">${esc(PARKNAME(it.park))}${it.land?" · "+esc(landName(it.land,it.park)):""} · ${esc(kindTxt(it))}${extra?" · "+esc(extra):""}</div><div class="mut">${esc(w.v<=1&&w.src!="est"?"Skip it (hidden from options)":wantTxt(w))}</div>${dl?`<div class="mut ok">${esc(dl)}</div>`:""}</div><button class="btn ${dn?"alt":""} sm" ${dn?"data-undoall":"data-done"}="${esc(it.key)}">${dn?"Undo":"Mark done"}</button></div>${open?details(it):""}<button class="link" data-open="${esc(it.key)}" aria-expanded="${open}">${open?"Less":"Details and rating"}</button></div>`}).join("")}
function vSearch(){return `<input type="search" id="q" value="${esc(cur.q)}" placeholder="Search rides, shows, food, or words like indoor" autocomplete="off" aria-label="Search rides, shows and food"><div class="seg mt" role="group" aria-label="Show">${[["all","All"],["todo","Not done"],["done","Done"]].map(([k,v])=>`<button data-filter="${k}" aria-pressed="${cur.filter==k}">${v}</button>`).join("")}</div><p class="note">${cur.q?"Searching all three parks and CityWalk.":`Showing ${esc(P().n)}. Type to search everywhere.`} Marks count for ${esc(isToday()?"today":dayLabel(cur.day))}; anything marked done on a park day stays out of your options for the rest of the trip.</p><div id="res">${results()}</div>`}

// ---------- live waits: fetch, and the test panel
async function fetchLive(pk){const p=PARKS[pk],t0=Date.now(),res={pk,t:t0,ok:false};const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);
 try{if(navigator.onLine===false)throw {msg:"the phone is offline"};
  const r=await fetch(`https://api.themeparks.wiki/v1/entity/${p.wiki}/live`,{signal:ac.signal,cache:"no-store"});
  if(!r.ok)throw {msg:"the server answered with error "+r.status};
  let j;try{j=await r.json()}catch(e){throw {msg:"the answer couldn't be read"}}
  const ents=(j.liveData||[]).filter(e=>e.entityType=="ATTRACTION");const idx=ents.map(e=>[norm(e.name),e]);
  const ours=RIDES.filter(r=>r.park==pk&&!r.closed);const day=today;S.live[day]=S.live[day]||{};
  let matched=0;const missing=[],sample=[];
  for(const rd of ours){const a=ALIAS[rd.id]||norm(rd.n);let m=idx.find(x=>x[0]==a);if(!m)m=idx.find(x=>x[0].includes(a)||a.includes(x[0]));
   const q=m&&m[1].queue,w=q&&q.STANDBY?q.STANDBY.waitTime:null;if(!m||(w==null&&!m[1].status)){missing.push(rd.n);continue}
   matched++;const old=S.live[day][rd.id];if(!(old&&!old[3]&&Date.now()-old[1]<15*60000))S.live[day][rd.id]=[w,Date.now(),null,1,m[1].status||"OPERATING"];
   sample.push([rd.n,w,m[1].status||""])}
  const shows=(j.liveData||[]).filter(e=>e.entityType=="SHOW"&&Array.isArray(e.showtimes)),sidx=shows.map(e=>[norm(e.name),e]);S.liveShow[day]=S.liveShow[day]||{};
  for(const sh of SHOWS.filter(x=>x.park==pk)){const a=norm(sh.n);const m=sidx.find(x=>x[0]==a)||sidx.find(x=>x[0].includes(a)||a.includes(x[0]));if(!m)continue;
   const ts=m[1].showtimes.map(t=>{const q=String(t.startTime||"").match(/T(\d{2}):(\d{2})/);return q?+q[1]+q[2]/60:null}).filter(x=>x!=null).sort((a,b)=>a-b);if(ts.length)S.liveShow[day][sh.n]=ts}
  for(const d of Object.keys(S.liveShow))if(d!=day&&!isTrip(d))delete S.liveShow[d];
  Object.assign(res,{ok:true,ms:Date.now()-t0,n:ents.filter(e=>e.queue&&e.queue.STANDBY&&e.queue.STANDBY.waitTime!=null).length,open:ents.filter(e=>e.status=="OPERATING").length,total:ents.length,matched,of:ours.length,missing,
   sample:sample.sort((a,b)=>(b[1]??-1)-(a[1]??-1)).slice(0,6)});save()}
 catch(e){res.err=e&&e.msg?e.msg:(e&&e.name=="AbortError")?"no answer within 8 seconds":"the request was blocked or there's no connection"}
 finally{clearTimeout(tm)}cur.test[pk]=res;return res}
async function fetchSched(pk){const s=S.sched[pk];if(s&&Date.now()-s.t<6*3600000)return;
 try{const r=await fetch(`https://api.themeparks.wiki/v1/entity/${PARKS[pk].wiki}/schedule`,{cache:"no-store"});if(!r.ok)return;const j=await r.json();const want=new Set([...DAYS.map(d=>d[0]),today]),days={};
  const hr=t=>{const m=String(t).match(/T(\d{2}):(\d{2})/);return m?+m[1]+m[2]/60:null};
  for(const e of j.schedule||[]){if(!want.has(e.date))continue;const x=days[e.date]=days[e.date]||[null,null,null];
   if(e.type=="OPERATING"){x[0]=hr(e.openingTime);x[1]=hr(e.closingTime)}else if(e.type=="EXTRA_HOURS"){const o=hr(e.openingTime);x[2]=x[2]==null?o:Math.min(x[2],o)}}
  for(const k of Object.keys(days))if(days[k][0]==null)delete days[k];S.sched[pk]={t:Date.now(),days};save()}catch(e){}}
async function testAll(){cur.testing=true;render();await Promise.all(Object.keys(PARKS).map(fetchLive));cur.testing=false;render()}
// Live waits next to the usual: at this hour today, across the day, at this hour on each park day, and about an hour from now
const r5=x=>Math.max(0,Math.round(x/5)*5);
function compare(r){const L=(S.live[today]||{})[r.id];if(!L||L[0]==null||!L[3])return null;const w=L[0],d=new Date(),h=d.getHours()+d.getMinutes()/60;
 const u=typ(r,h,today);if(u==null)return {r,w};const sd=S.sched[r.park]&&S.sched[r.park].days&&S.sched[r.park].days[today],[o,c]=sd?[sd[0],sd[1]]:(S.hours[r.park]||[9,21]);let sum=0,n=0;for(let x=Math.ceil(o);x<c;x++){sum+=typ(r,x,today);n++}
 const days=DAYS.filter(x=>x[0]!="2027-01-14").map(([dd,l])=>[l.split(" ")[0],typ(r,h,dd)]);
 const t1=h+1<c?typ(r,h+1,today):null,pred=t1==null?null:r5(t1+.6*(w-u));
 return {r,w,u,avg:n?r5(sum/n):null,days,pred,diff:w-u}}
function compareList(pk){const rows=RIDES.filter(r=>r.park==pk).map(compare).filter(Boolean).sort((a,b)=>b.w-a.w);if(!rows.length)return "";
 const all=cur.liveAll==pk,show=all?rows:rows.slice(0,6);
 let h=`<div class="cmp">${show.map(x=>{const r=x.r;if(x.u==null)return `<div class="cr"><div class="row sb"><b>${esc(short(r.n))}</b><b>${x.w} min</b></div></div>`;
  const tag=x.diff<=-10&&x.w<=x.u*.75?'<span class="tag good">Shorter than usual</span>':x.diff>=10&&x.w>=x.u*1.3?'<span class="tag bad">Longer than usual</span>':"";
  return `<div class="cr"><div class="row sb"><b>${esc(short(r.n))}</b><span><b>${x.w} min</b> now</span></div>
  <div class="cgrid"><span>Usual at this hour</span><b>${x.u}</b><span>Usual all day (average)</span><b>${x.avg??"?"}</b><span>In about 1 hour</span><b>${x.pred==null?"park closed by then":"~"+x.pred}</b></div>
  ${tag?`<div>${tag}</div>`:""}<div class="mut tiny">Usual at this hour on your park days: ${x.days.map(([l,v])=>`${esc(l)} ${v}`).join(" · ")}</div></div>`}).join("")}</div>`;
 if(rows.length>6)h+=`<button class="link" data-liveall="${all?"":pk}">${all?"Show fewer":`Show all ${rows.length} rides`}</button>`;
 return h}
function vLive(){let h=`<p>This checks the live wait feed for each park, right now. The waits come from <a href="https://themeparks.wiki/">ThemeParks.wiki</a>, which reads Universal's own wait times. The request names only the park, never you or your location.</p>
 <button class="btn" id="testall" ${cur.testing?"disabled":""}>${cur.testing?"Checking…":"Check all three parks now"}</button>
 <p class="note">Working means: each park says OK, the time is a few seconds ago, and a ride or two match what the official Universal app shows. Waits update about every 5 minutes, and this page reloads them every 5 minutes while it's open. Under each park: each ride's wait now next to its usual wait at this hour, its usual across the day, the usual at this hour on each of your park days, and a guess for about an hour from now (the usual change over the next hour, plus most of today's difference from usual). Usual waits come from January history.</p>`;
 for(const pk of Object.keys(PARKS)){const t=cur.test[pk],p=PARKS[pk];
  h+=`<div class="card"><div class="row sb"><h3>${esc(p.n)}</h3>${!t?'<span class="tag">Not checked yet</span>':t.ok?'<span class="tag good">OK</span>':'<span class="tag bad">Failed</span>'}</div>`;
  if(t){h+=`<p class="mut m0">Checked at ${clock(t.t)}${t.ok?`, answered in ${(t.ms/1000).toFixed(1)} s`:""}</p>`;
   if(!t.ok)h+=`<p>It didn't work: ${esc(t.err)}. Check the phone has signal or Wi-Fi, then try again.</p>`;
   else{h+=`<p class="m0">${t.n} rides have a posted wait; ${t.open} of ${t.total} are open right now.</p><p class="m0">Matched to this app's rides: ${t.matched} of ${t.of}.${t.missing.length?` No live wait for ${esc(t.missing.join(", "))}.`:""}</p>`;
    h+=compareList(pk);
    if(t.open==0)h+=`<p class="note">The park looks closed right now, so most rides show no wait. Try again during park hours.</p>`}}
  const s=S.sched[pk]&&S.sched[pk].days&&S.sched[pk].days[today];if(s)h+=`<p class="note m0">Today's hours: ${fmt(s[0])} to ${fmt(s[1])}${s[2]!=null?`, early entry from ${fmt(s[2])}`:""}.</p>`;
  h+=`</div>`}
 return h}

// ---------- more: every ride, shows, settings
function spark(r){const [o,c]=hours(r.park),h=nowH();let mx=1;const v=[];for(let x=o;x<c;x++){const t=typ(r,x)||0;v.push([x,t]);mx=Math.max(mx,t)}
 return `<div class="spark" aria-hidden="true">${v.map(([x,t])=>`<i class="${Math.floor(h)==x?"now":""}" style="height:${Math.round(t/mx*100)}%"></i>`).join("")}</div>`}
function mRides(){let h=`<p class="note">Every ride in ${esc(P().n)}, with the usual wait by hour. Tap Want to change how much you want it (1 to 5). If the live feed fails, you can type the wait from the official app.</p>`+timeRow();
 for(const [lid,ln] of P().lands){const rs=RIDES.filter(r=>r.park==park()&&r.land==lid);if(!rs.length)continue;h+=`<h2 class="land">${esc(ln)}</h2>`;
  for(const r of rs){if(r.closed){h+=`<div class="ride is-done"><div><div class="n">${esc(r.n)}</div><div class="mut">${esc(r.note)}</div></div></div>`;continue}
   const L=look(r),lv=L.L;h+=`<div class="ride ${doneEver(r.key)?"is-done":""}"><div><div class="n">${esc(r.n)}</div><div class="mut">${KIND[r.k]} · ${esc(r.note)}${T[r.id]&&T[r.id].est?" · usual wait is an estimate":""}</div><div class="mt4">Usually <b>~${L.T0}</b> now${lv&&lv.w!=null?` · posted <b>${lv.w}</b> <span class="mut">${Math.round(lv.age)} min ago${lv.feed?"":" (typed)"}</span>`:""} ${flagTag(L)}${joyTag(r)}</div></div>
   <label class="mut c">Posted<br><input type="number" inputmode="numeric" min="0" max="300" data-live="${r.id}" value="${lv&&lv.w!=null?lv.w:""}" placeholder="${L.T0}"></label>${spark(r)}
   <div class="rate" style="grid-column:1/-1"><button data-cyc="${esc(wantId(r))}">${esc(wantTxt(want(r)))}</button><button ${doneEver(r.key)?"data-undoall":"data-done"}="${r.key}">${doneEver(r.key)?"Undo done":"Mark done"}</button></div></div>`}}
 return h}
function mShows(){const h0=nowH();let h=`<p class="note">On the day, times come from Universal's live feed when it lists them. Otherwise these are December's usual times; tap Edit times to fix any.</p>`;
 for(const s of SHOWS.filter(s=>s.park==park())){const ts=showTimes(s),nx=ts.find(t=>t>=h0);
  h+=`<div class="show"><div><b>${esc(s.n)}</b><div class="mut">${esc(landName(s.land))} · ${s.dur} min ${joyTag(s)}</div></div><div class="rate"><button data-cyc="${esc(wantId(s))}">${esc(wantTxt(want(s)))}</button>${s.t!="close"&&s.t!="feed"?`<button data-edit="${esc(s.n)}">Edit times</button>`:""}</div>
  ${cur.editShow==s.n?`<input type="text" data-showt="${esc(s.n)}" value="${esc(S.showT[s.n]||s.t)}" class="w100" aria-label="Times, comma separated, 24-hour">`:s.t=="close"&&!liveTimes(s)?`<div class="mut">Near closing, when it runs</div>`:!ts.length?`<div class="mut">Times come from Universal's feed on the day</div>`:`<div class="times">${ts.map(t=>`<span class="${t===nx?"next":t<h0?"past":""}">${fmt(t)}</span>`).join("")}</div>`}</div>`}
 return h}
function mSettings(){let h=`<h2 class="land">Park hours</h2><p class="note">Used until Universal posts January hours. Once it does, the app picks them up by itself.</p>`;
 for(const [k,v] of Object.entries(PARKS)){const [o,c]=S.hours[k];h+=`<div class="bar"><b class="w120">${esc(v.s)}</b><label>Opens<input type="time" data-ho="${k}" value="${pad(o)}:00" step="3600"></label><label>Closes<input type="time" data-hc="${k}" value="${pad(c)}:00" step="3600"></label></div>`}
 h+=`<h2 class="land">Clear things</h2><div class="row"><button class="btn alt sm" id="clrtest">Clear today's test marks</button><button class="btn alt sm" id="clrdone">Clear all done marks</button><button class="btn alt sm" id="rst">Undo ratings changed here</button><button class="btn alt sm" id="clr">Clear typed waits for this day</button></div><p class="note" id="sv"></p>`;return h}
function mAbout(){return `<h2 class="land">How options are ranked</h2><p>Options lists what you can do in your park, best first. Each one gets four scores: how much you want it, how soon you'd be done (walk, wait and ride time, or when a show starts), how close it is, and whether now is a better time than later (shorter line than usual, last showing, meal time). A line much shorter than usual gets an extra bump and a Shorter than usual tag. The four sliders under What matters right now set how much each counts. Something on your plan for now gets a bump. Anything that takes more than about an hour, or a show starting more than an hour away, drops lower but still shows when you tap Show more.</p>
 <p>How much you want it is 1 to 5, the same scale as your ratings page: 1 skip it, 2 only if it's right there, 3 nice to do, 4 really want to, 5 must do. Your ratings page ratings are built in. Anything you haven't rated gets a guess from how much visitors enjoy it, kept low for the plain outdoor coasters you said to drop; it shows as "guess". Tap Details and rating on any option to set it. Anything at 1 stays out of options but is still in Search.</p>
 <p>Time: on today, the app follows the real clock, and the plan step for now is tagged Now. Pick another day, or pick a time, and it previews that time instead: the tag reads At and the time, and the box at the top says what time it is using.</p>
 <p>Anything you mark done stays out of your options from then on, on every park day. It still shows in Search, and Undo brings it back if you want a second go. Marks made on a day that isn't a park day only count for that day.</p>
 <p>Usual waits come from Queue-Times.com history for each ride, by hour and weekday, scaled for January, with Saturday and Sunday raised 20 to 25% at Studios and Islands (15% at Epic) and Monday 10% for the Martin Luther King Jr. weekend. Live waits and today's show times come from ThemeParks.wiki whenever the feed has them. Walks are estimated from map positions published by ThemeParks.wiki, about 1.5 times the straight-line distance at a steady walk.</p>
 <p>Descriptions, ride facts and what people say come from your ratings page, gathered December 2026 from TouringPlans, Theme Park Insider, fan blogs and Universal's own pages.</p>`}
function vMore(){return `<div class="seg" role="group" aria-label="Section">${[["rides","Rides"],["shows","Shows"],["settings","Settings"],["about","How it works"]].map(([k,v])=>`<button data-more="${k}" aria-pressed="${cur.more==k}">${v}</button>`).join("")}</div>`+({rides:mRides,shows:mShows,settings:mSettings,about:mAbout}[cur.more])()}

// ---------- render and events
function render(){const p=P();$("#sub").textContent=`${dayLabel(cur.day)} · ${p.n}${holiday(cur.day)>1?" · holiday weekend":""}`;
 $("#days").innerHTML=DAYLIST.map(([d,l])=>`<button class="chip" data-day="${d}" aria-pressed="${d==cur.day}">${l}</button>`).join("");
 $("#parks").innerHTML=Object.entries(PARKS).map(([k,v])=>`<button class="chip" data-park="${k}" aria-pressed="${park()==k}">${v.s}</button>`).join("");
 for(const b of document.querySelectorAll("#tabs button"))b.setAttribute("aria-selected",b.dataset.t==cur.tab);
 $("#m").innerHTML={now:vNow,plan:vPlan,search:vSearch,live:vLive,more:vMore}[cur.tab]();
 let tb=$("#toast");if(!tb){tb=document.createElement("div");tb.id="toast";tb.setAttribute("role","status");document.body.appendChild(tb)}
 const u=cur.undo&&BYKEY[cur.undo];tb.hidden=!u;tb.innerHTML=u?`<span>Marked <b>${esc(short(u.n))}</b> done.</span><button class="btn sm" data-undo="${esc(u.key)}">Undo</button>`:""}
function setLive(id,w){const d=cur.day;S.live[d]=S.live[d]||{};if(w===""||w==null)delete S.live[d][id];else S.live[d][id]=[Math.max(0,Math.min(300,+w)),Date.now()];save()}
function refresh(){if(cur.day==today)return fetchLive(park()).then(render);return Promise.resolve()}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b)return;const D=b.dataset;
 if(D.day){setDay(D.day);refresh()}
 else if(D.park){S.park[cur.day]=[D.park,Date.now()];save();fetchSched(D.park).then(render);refresh()}
 else if(D.t){cur.tab=D.t;try{scrollTo(0,0)}catch(x){}if(D.t=="live"&&!cur.testing&&Object.keys(PARKS).some(k=>!cur.test[k]||Date.now()-cur.test[k].t>120000)){testAll();return}}
 else if(D.done){const was=doneToday(D.done);toggleDone(D.done);clearTimeout(cur.undoT);
  if(!was){cur.undo=D.done;cur.undoT=setTimeout(()=>{cur.undo=null;if(!busy())render()},15000)}else cur.undo=null}
 else if(D.undoall){undoAll(D.undoall);clearTimeout(cur.undoT);cur.undo=null}
 else if(D.undo){if(doneToday(D.undo))toggleDone(D.undo);clearTimeout(cur.undoT);cur.undo=null}
 else if(b.id=="donel"){cur.showDone=!cur.showDone}
 else if(D.step!=null){const a=S.pdone[cur.day]=(S.pdone[cur.day]||[]).slice(),i=+D.step,j=a.indexOf(i);if(j>=0)a.splice(j,1);else if(stepDone(i)){/* done through its items */const s=steps()[i];for(const k of s[3])if(doneToday(k))toggleDone(k)}else a.push(i);save()}
 else if(D.filter){cur.filter=D.filter}
 else if(D.more){cur.more=D.more}
 else if(D.liveall!=null){cur.liveAll=D.liveall||null}
 else if(D.want){const v=+D.v;if(S.want[D.want]==v)delete S.want[D.want];else S.want[D.want]=v;save()}
 else if(D.cyc){const it=ITEMS.find(i=>wantId(i)==D.cyc),w=want(it);S.want[D.cyc]=Math.round(w.v)%5+1;save()}
 else if(D.open){cur.open=cur.open==D.open?null:D.open}
 else if(D.w){S.wts[D.w]=+D.v;save()}
 else if(D.grp){S.grp=D.grp;cur.shown=6;save()}
 else if(b.id=="tuneb"){cur.tune=!cur.tune}
 else if(b.id=="wreset"){S.wts={want:3,soon:2,near:2,now:1};save()}
 else if(b.id=="moreb"){cur.shown+=8}
 else if(b.id=="lessb"){cur.shown=6}
 else if(D.edit){cur.editShow=cur.editShow==D.edit?null:D.edit}
 else if(b.id=="locb"){locate();return}
 else if(b.id=="testall"){testAll();return}
 else if(b.id=="nowb"){cur.time=null}
 else if(b.id=="clr"){delete S.live[cur.day];save()}
 else if(b.id=="rst"){S.want={};save()}
 else if(b.id=="clrdone"){S.done={};S.pdone={};save()}
 else if(b.id=="clrtest"){for(const k of Object.keys(S.done)){S.done[k]=S.done[k].filter(d=>d!=today);if(!S.done[k].length)delete S.done[k]}delete S.pdone[today];save()}
 else return;
 render()});
document.addEventListener("change",e=>{const t=e.target,D=t.dataset;
 if(t.id=="tm"){const v=toH(t.value);if(v!=null)cur.time=v}
 else if(t.id=="area"){const pk=park();S.area[pk]=t.value;S.park[cur.day]=[pk,Date.now()];if(cur.pos)cur.pos.override=true;save()}
 else if(D.live){setLive(+D.live,t.value)}
 else if(D.showt){S.showT[D.showt]=t.value;cur.editShow=null;save()}
 else if(D.ho||D.hc){const k=D.ho||D.hc,v=toH(t.value);if(v!=null){S.hours[k][D.ho?0:1]=Math.round(v);save()}}
 else return;render()});
document.addEventListener("input",e=>{if(e.target.id=="q"){cur.q=e.target.value;const r=$("#res");if(r)r.innerHTML=results()}});
const busy=()=>{const a=document.activeElement;return a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)};
let lastFeed=0;
async function tick(force){if(!force&&Date.now()-lastFeed<4.5*60000)return;lastFeed=Date.now();
 if(cur.day==today){await fetchLive(park());try{if(cur.pos&&navigator.permissions){const q=await navigator.permissions.query({name:"geolocation"});if(q.state=="granted")locate(true)}}catch(e){}}
 if(!busy())render()}
setInterval(()=>{if(cur.time==null&&!busy())render()},60000);
setInterval(()=>tick(),60000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")tick()});
render();
Promise.all(Object.keys(PARKS).map(fetchSched)).then(()=>{if(!busy())render()});
tick(true);
(async()=>{try{if(navigator.permissions&&navigator.geolocation){const q=await navigator.permissions.query({name:"geolocation"});if(q.state=="granted"&&isToday())locate(true)}}catch(e){}})();
}
