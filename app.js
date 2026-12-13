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
const TYPE={ride:"Ride",show:"Show",food:"Food"};
const PARKNAME=k=>k=="cw"?"CityWalk":PARKS[k].s;
function norm(s){return String(s).toLowerCase().replace(/[™®'’.:!,&()\-]/g," ").replace(/\b(the|harry potter and|universal|illumination s|starring jimmy fallon)\b/g," ").replace(/\s+/g," ").trim()}
const short=n=>n.replace(/^Universal /,"").split(":")[0];

// ---------- everything you can do, in one list
for(const r of RIDES){r.key="r"+r.id;r.type="ride";r.geo=GEO[r.id]}
for(const s of SHOWS){s.key="s:"+s.n;s.type="show";s.geo=GEO[s.n]}
for(const f of FOOD){f.type="food";f.geo=GEO[f.geo]||null}
const ITEMS=[...RIDES,...SHOWS,...FOOD];
const BYKEY={};for(const i of ITEMS)BYKEY[i.key]=i;
const ALIAS={6016:"hogwarts express king s cross station",6015:"hogwarts express hogsmeade station",13100:"ollivanders experience in diagon alley",13098:"ollivanders experience in hogsmeade",6001:"high in sky seuss trolley train ride",5997:"one fish two fish red fish blue fish"};

// ---------- saved state (this phone only)
let S={v:2,ts:0,rate:{},live:{},done:{},pdone:{},park:{},area:{},hours:{usf:[9,21],ioa:[9,21],epic:[9,21]},sched:{},showT:{},showR:{},names:["You","Partner"]};
try{const j=JSON.parse(localStorage.getItem("pdh1")||"null");
 if(j&&j.v==2)S=Object.assign(S,j);
 else if(j&&j.v==1){for(const k of ["rate","live","hours","showT","showR","names"])if(j[k])S[k]=j[k];
  for(const [d,ids] of Object.entries(j.done||{}))for(const id of ids){(S.done["r"+id]=S.done["r"+id]||[]).push(d)}
  for(const [d,p] of Object.entries(j.park||{}))S.park[d]=[p,0];
  S.area=j.loc||{}}}catch(e){}
if(!S.names)S.names=["You","Partner"];
function save(){S.ts=Date.now();try{localStorage.setItem("pdh1",JSON.stringify(S))}catch(e){}}
const NM=()=>esc(S.names[1]||"Partner");

// ---------- which day, which park, what time
const today=localDate(new Date());
const isTrip=d=>DAYS.some(x=>x[0]==d);
const DAYLIST=isTrip(today)?DAYS:[[today,"Today (test)"],...DAYS];
const dayLabel=d=>(DAYLIST.find(x=>x[0]==d)||[,d])[1];
const cur={day:today,tab:"now",time:null,more:"rides",q:"",filter:"all",editShow:null,pos:null,locating:false,locMsg:"",test:{},testing:false};
const isToday=()=>cur.day==today;
function nowH(){if(cur.time!=null)return cur.time;const d=new Date();return d.getHours()+d.getMinutes()/60}
function setDay(d){cur.day=d;cur.time=d==today?null:(d=="2027-01-14"?19.5:10)}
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
const rate=r=>S.rate[r.id]||[r.me,r.co];
const srate=s=>S.showR[s.n]||[s.me,s.co];
const pref=p=>(p[0]==0||p[1]==0)?0:(p[0]+p[1])/2;
const wt=p=>p<=0?0:.4*p*p+.6*p;
const joyOf=x=>JOY[x.id!=null?x.id:x.n]||null;
const joyF=x=>{const j=joyOf(x);return .4+.12*(j?j[0]:3.5)};
const joyTag=x=>{const j=joyOf(x);if(!j)return "";const v=j[0]%1?j[0].toFixed(1):j[0];return `<span class="tag joy ${j[0]>=4.5?"top":""}" title="${j[1]=="g"?"TouringPlans reader rating":"TouringPlans expert rating"}">★ ${v} ${j[1]=="g"?"guests":"experts"}</span>`};

// ---------- done marks: {key: [days]}. Practice-day marks never affect park days.
const doneDays=k=>S.done[k]||[];
const doneToday=k=>doneDays(k).includes(cur.day);
const doneTrip=k=>doneDays(k).filter(d=>isTrip(d)&&d<cur.day);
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
function itemStatus(it){if(doneToday(it.key))return "done";if(it.type=="ride"){if(it.closed)return "closed";if(isDown(it))return "down now";return look(it).W+" min"}
 if(it.type=="show"){const n=nextShow(it);return n==null?"":fmt(n)}return ""}
function ichip(k){const it=BYKEY[k];if(!it)return "";const st=itemStatus(it),d=doneToday(k);return `<button class="ichip ${d?"is-done":""}" data-done="${esc(k)}" aria-pressed="${d}" title="${d?"Tap to undo":"Tap when done"}">${d?"✓ ":""}${esc(short(it.n))}${st&&!d?` <span class="mut">${esc(st)}</span>`:""}</button>`}

// ---------- shows
function showTimes(s){const raw=S.showT[s.n]||s.t;if(raw=="close")return [hours(s.park)[1]-.25];return raw.split(",").map(toH).filter(x=>x!=null)}
function nextShow(s,minLead=0){const h=nowH();return showTimes(s).find(t=>(t-h)*60>=minLead)}

// ---------- what to do now
function picks(){const h=nowH(),pk=park(),pn=planNow(),boost=new Set(pn?pn.s[3]:[]),out=[];
 const parkRides=RIDES.filter(r=>r.park==pk&&!r.closed);const allDown=parkRides.length&&parkRides.every(isDown);
 for(const r of parkRides){if(doneToday(r.key))continue;const p=pref(rate(r));if(p<1)continue;if(!allDown&&isDown(r))continue;
  const L=look(r),wk=walk(r),rel=Math.max(-.6,Math.min(.8,(L.avg-L.W)/Math.max(L.avg,15)));let sc=wt(p)*joyF(r)*(1+rel)*60/(L.W+wk+r.dur+10);
  const again=doneTrip(r.key).length>0;if(again)sc*=.45;const plan=boost.has(r.key);if(plan)sc*=1.5;out.push({it:r,W:L.W,wk,L,sc,again,plan})}
 for(const s of SHOWS.filter(s=>s.park==pk)){if(doneToday(s.key))continue;const p=pref(srate(s));if(p<1)continue;const wk=walk(s);const nt=nextShow(s,wk+3);if(nt==null)continue;const mins=Math.round((nt-h)*60);if(mins>60)continue;
  const plan=boost.has(s.key);let sc=wt(p)*joyF(s)*1.25*60/(mins+s.dur+10);if(doneTrip(s.key).length)sc*=.45;if(plan)sc*=1.5;out.push({it:s,nt,mins,wk,sc,plan,again:doneTrip(s.key).length>0})}
 return {list:out.sort((a,b)=>b.sc-a.sc),allDown}}
function why(x){const it=x.it,parts=[];if(x.plan)parts.push("On your plan for now.");
 if(it.type=="show"){parts.push(`Starts at ${fmt(x.nt)}, in ${x.mins} min.`);parts.push(`About a ${x.wk} min walk.`);return parts.join(" ")}
 const L=x.L;parts.push(L.L&&L.L.fresh&&L.L.w!=null?`Posted ${L.L.w} min now; usually ~${L.T0} at this hour.`:`Usually ~${L.T0} min at this hour (no live wait).`);
 if(L.best[0]<99&&L.best[0]<=L.W-15&&L.best[0]<=L.W*.7)parts.push(`Often drops to ~${L.best[0]} by ${fmt(L.best[1])}.`);else if(L.avg>L.W+5)parts.push(`Usually ~${Math.round(L.avg/5)*5} for the rest of the day, so now is good.`);
 parts.push(`About a ${x.wk} min walk.`);if(x.again)parts.push(`You rode it ${doneTrip(it.key).map(dayLabel).join(", ")}.`);return parts.join(" ")}
function flagTag(L){return !L?"":L.flag==1?'<span class="tag good">Shorter than usual</span>':L.flag==-1?'<span class="tag bad">Longer than usual</span>':""}
function bigCard(x){const it=x.it;const right=it.type=="show"?`<div class="big">${x.mins}</div><div class="mut">min to start</div>`:`<div class="big">${x.W}</div><div class="mut">min wait</div>`;
 return `<div class="card pick"><div class="row sb top"><div><h3>${esc(it.n)}</h3><p class="mut m0">${esc(landName(it.land))} · ${it.type=="show"?"Show":KIND[it.k]}</p></div><div class="right">${right}</div></div><p>${esc(why(x))} ${flagTag(x.L)} ${joyTag(it)}</p><button class="btn" data-done="${esc(it.key)}">We did it</button></div>`}
function smallCard(x){const it=x.it;return `<div class="card alt2"><div class="row sb top"><div><b>${esc(it.n)}</b><div class="mut">${esc(it.type=="show"?`Show at ${fmt(x.nt)}`:`${x.W} min wait`)} · ${x.wk} min walk${x.plan?" · on your plan":""}${x.again?" · ridden before":""}</div></div><button class="btn alt sm" data-done="${esc(it.key)}">Done</button></div></div>`}
function foodHere(){const pk=park(),pn=planNow(),boost=new Set(pn?pn.s[3]:[]);
 return FOOD.filter(f=>f.park==pk&&!doneDays(f.key).some(d=>d==cur.day||isTrip(d))).map(f=>({f,wk:walk(f),plan:boost.has(f.key)})).sort((a,b)=>(b.plan-a.plan)||(a.wk-b.wk))}
function liveLine(){const t=cur.test[park()];
 if(!t)return `<p class="note">Live waits: checking… <button class="link" data-t="live">Open the live test</button></p>`;
 if(!t.ok)return `<p class="note warn">Live waits didn't load (${esc(t.err)}), so these use typical waits. <button class="link" data-t="live">Open the live test</button></p>`;
 return `<p class="note">Live waits for ${esc(P().s)}: ${t.matched} rides, updated ${clock(t.t)}. <button class="link" data-t="live">Open the live test</button></p>`}
function timeRow(){return `<div class="bar small"><label>Time used<input type="time" id="tm" value="${pad(Math.floor(nowH()))}:${pad(Math.round((nowH()%1)*60)%60)}"></label>${cur.time==null?'<span class="tag">Live clock</span>':(isToday()?'<button class="btn alt sm" id="nowb">Use live clock</button>':"")}</div>`}
function vNow(){let h="";const pk=park(),hr=here();
 if(!isToday())h+=`<div class="card info"><b>Planning ahead for ${esc(dayLabel(cur.day))}.</b> This uses typical waits at the time below. On the day, it uses the clock, live waits and your location.</div>`;
 else if(!isTrip(today))h+=`<div class="card info"><b>Test day.</b> Your park days are January 14 to 18. Today this runs on the real clock and today's live waits, so you can check it works.</div>`;
 h+=`<section class="card where"><div class="row sb top"><div><div class="lab">Where you are</div><b>${esc(hr.label)}</b> <span class="mut">in ${esc(P().n)}</span>${hr.gps?`<div class="mut">From your location, ${ago(cur.pos.t)}</div>`:""}</div>${isToday()?`<button class="btn sm" id="locb" ${cur.locating?"disabled":""}>${cur.locating?"Finding you…":cur.pos?"Update":"Use my location"}</button>`:""}</div>
 ${cur.locMsg?`<p class="note">${esc(cur.locMsg)}</p>`:""}<label class="lab2">${hr.gps?"Not right? Pick your area":"Pick your area"}<select id="area">${P().lands.map(l=>`<option value="${l[0]}" ${hr.land==l[0]?"selected":""}>${esc(l[1])}</option>`).join("")}</select></label>
 ${isToday()?'<p class="note tiny">Your location stays on this phone. It is only used to work out walking times.</p>':""}</section>`;
 const pn=planNow();
 if(pn)h+=`<section class="card plannow"><div class="lab">${pn.later?"Next on your plan":"On your plan now"}</div><div><b>${esc(pn.s[1])}</b> · ${esc(pn.s[2])}</div>${pn.s[3].length?`<div class="chips2">${pn.s[3].map(ichip).join("")}</div>`:""}<div class="row"><button class="btn alt sm" data-step="${pn.i}">Mark this step done</button><button class="link" data-t="plan">Whole day</button></div></section>`;
 else if(steps().length)h+=`<section class="card plannow"><div class="lab">Your plan</div><b>Every step for ${esc(dayLabel(cur.day))} is done.</b></section>`;
 const [o,c]=hours();if(!openNow())h+=`<p class="note warn">${esc(P().n)} is open ${fmt(o)} to ${fmt(c)} (${esc(hoursNote())}). These picks are for the time set below.</p>`;
 const {list,allDown}=picks();
 if(allDown)h+=`<p class="note warn">The live feed shows every ride here closed right now, so these picks use typical waits.</p>`;
 h+=`<h2 class="land">Go now</h2>`;
 h+=list.length?bigCard(list[0])+(list.length>1?`<h2 class="land">Also good</h2>${list.slice(1,3).map(smallCard).join("")}`:""):`<div class="card">Nothing left here that you both rate Maybe or better. Try Search, or switch park above.</div>`;
 const fd=foodHere();if(fd.length){const x=fd[0];h+=`<div class="card food"><div class="row sb top"><div><div class="lab">Food on your list${x.plan?", on the plan now":""}</div><b>${esc(x.f.n)}</b><div class="mut">${esc(x.f.note)} · ${x.wk} min walk</div></div><button class="btn alt sm" data-done="${esc(x.f.key)}">Done</button></div></div>`}
 h+=(isToday()?liveLine():"")+timeRow();return h}

// ---------- plan view
function vPlan(){const st=steps(),d=cur.day;
 if(!st.length)return `<div class="card info"><b>${esc(dayLabel(d))} isn't one of your park days.</b> Pick a day above to see its plan.</div>`;
 const ni=isToday()||cur.time!=null?nowIdx():-1,pks=[...new Set(st.map(s=>s[4]))].map(k=>PARKS[k].n).join(", then ");
 let h=`<p class="note">${esc(pks)}. From your trip plan; times assume last January's hours. Tick a step when it's done. Marking a ride, show or food done anywhere ticks it here too.</p><ol class="steps">`;
 st.forEach((s,i)=>{const dn=stepDone(i);h+=`<li class="step ${dn?"is-done":""} ${i==ni&&!dn?"is-now":""}"><button class="tick" data-step="${i}" aria-pressed="${dn}" aria-label="${dn?"Mark not done":"Mark done"}">${dn?"✓":""}</button><div><div><b>${esc(s[1])}</b>${i==ni&&!dn?' <span class="tag sr">Now</span>':""}</div><div>${esc(s[2])}</div>${s[3].length?`<div class="chips2">${s[3].map(ichip).join("")}</div>`:""}</div></li>`});
 h+=`</ol>`;
 const extra=FOOD.filter(f=>st.some(s=>s[4]==f.park)&&!st.some(s=>s[3].includes(f.key)));
 if(extra.length)h+=`<p class="note">Also on your food list here: ${extra.map(f=>`${esc(f.n)} (${esc(f.note.toLowerCase())})`).join("; ")}.</p>`;
 return h}

// ---------- search
function matches(it,q){const hay=norm([it.n,it.note||"",landName(it.land,it.park),it.park=="cw"?"citywalk":PARKS[it.park].n,TYPE[it.type],it.k?KIND[it.k]:""].join(" "));return q.split(" ").every(w=>hay.includes(w))}
function results(){const q=norm(cur.q);let list=q?ITEMS.filter(i=>matches(i,q)):ITEMS.filter(i=>i.park==park());
 if(cur.filter=="todo")list=list.filter(i=>!doneToday(i.key)&&!i.closed);else if(cur.filter=="done")list=ITEMS.filter(i=>doneDays(i.key).some(d=>isTrip(d)||d==cur.day)&&(!q||matches(i,q)));
 if(!list.length)return `<p class="note">${cur.filter=="done"?"Nothing marked done yet.":"Nothing matches. Try a shorter word, like kong or crepe."}</p>`;
 return list.map(it=>{let extra="";if(it.type=="ride"){if(it.closed)extra="Closed for refurbishment";else if(isDown(it))extra="Down right now";else{const L=live(it);extra=L&&L.fresh&&L.w!=null?`${L.w} min now`:""}
   const p=rate(it);if(pref(p)==0)extra+=(extra?" · ":"")+"You both have it as Skip"}
  else if(it.type=="show"){const n=nextShow(it);extra=n!=null?`Next ${fmt(n)}`:""}else extra=it.note;
  const dl=doneLabel(it.key),dn=doneToday(it.key);
  return `<div class="item ${dn?"is-done":""}"><div><b>${esc(it.n)}</b><div class="mut">${esc(PARKNAME(it.park))}${it.land?" · "+esc(landName(it.land,it.park)):""} · ${TYPE[it.type]}${extra?" · "+esc(extra):""}</div>${dl?`<div class="mut ok">${esc(dl)}</div>`:""}</div><button class="btn ${dn?"alt":""} sm" data-done="${esc(it.key)}">${dn?"Undo":"Mark done"}</button></div>`}).join("")}
function vSearch(){return `<input type="search" id="q" value="${esc(cur.q)}" placeholder="Search rides, shows and food" autocomplete="off" aria-label="Search rides, shows and food"><div class="seg mt" role="group" aria-label="Show">${[["all","All"],["todo","Not done"],["done","Done"]].map(([k,v])=>`<button data-filter="${k}" aria-pressed="${cur.filter==k}">${v}</button>`).join("")}</div><p class="note">${cur.q?"Searching all three parks and CityWalk.":`Showing ${esc(P().n)}. Type to search everywhere.`} Marks count for ${esc(isToday()?"today":dayLabel(cur.day))}; something done drops out of the picks for the rest of that day.</p><div id="res">${results()}</div>`}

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
function vLive(){let h=`<p>This checks the live wait feed for each park, right now. The waits come from <a href="https://themeparks.wiki/">ThemeParks.wiki</a>, which reads Universal's own wait times. The request names only the park, never you or your location.</p>
 <button class="btn" id="testall" ${cur.testing?"disabled":""}>${cur.testing?"Checking…":"Check all three parks now"}</button>
 <p class="note">Working means: each park says OK, the time is a few seconds ago, and a ride or two match what the official Universal app shows. Waits update about every 5 minutes, and this page reloads them every 5 minutes while it's open.</p>`;
 for(const pk of Object.keys(PARKS)){const t=cur.test[pk],p=PARKS[pk];
  h+=`<div class="card"><div class="row sb"><h3>${esc(p.n)}</h3>${!t?'<span class="tag">Not checked yet</span>':t.ok?'<span class="tag good">OK</span>':'<span class="tag bad">Failed</span>'}</div>`;
  if(t){h+=`<p class="mut m0">Checked at ${clock(t.t)}${t.ok?`, answered in ${(t.ms/1000).toFixed(1)} s`:""}</p>`;
   if(!t.ok)h+=`<p>It didn't work: ${esc(t.err)}. Check the phone has signal or Wi-Fi, then try again.</p>`;
   else{h+=`<p class="m0">${t.n} rides have a posted wait; ${t.open} of ${t.total} are open right now.</p><p class="m0">Matched to this app's rides: ${t.matched} of ${t.of}.${t.missing.length?` No live wait for ${esc(t.missing.join(", "))}.`:""}</p>`;
    if(t.sample.length)h+=`<div class="samp">${t.sample.map(([n,w,st])=>`<div><span>${esc(short(n))}</span><b>${w!=null?w+" min":st=="OPERATING"?"open, no wait posted":esc((st||"").toLowerCase()||"no wait")}</b></div>`).join("")}</div>`;
    if(t.open==0)h+=`<p class="note">The park looks closed right now, so most rides show no wait. Try again during park hours.</p>`}}
  const s=S.sched[pk]&&S.sched[pk].days&&S.sched[pk].days[today];if(s)h+=`<p class="note m0">Today's hours: ${fmt(s[0])} to ${fmt(s[1])}${s[2]!=null?`, early entry from ${fmt(s[2])}`:""}.</p>`;
  h+=`</div>`}
 return h}

// ---------- more: every ride, shows, settings
function spark(r){const [o,c]=hours(r.park),h=nowH();let mx=1;const v=[];for(let x=o;x<c;x++){const t=typ(r,x)||0;v.push([x,t]);mx=Math.max(mx,t)}
 return `<div class="spark" aria-hidden="true">${v.map(([x,t])=>`<i class="${Math.floor(h)==x?"now":""}" style="height:${Math.round(t/mx*100)}%"></i>`).join("")}</div>`}
function mRides(){let h=`<p class="note">Every ride in ${esc(P().n)}, with the usual wait by hour. Tap a rating to change it. If the live feed fails, you can type the wait from the official app.</p>`+timeRow();
 for(const [lid,ln] of P().lands){const rs=RIDES.filter(r=>r.park==park()&&r.land==lid);if(!rs.length)continue;h+=`<h2 class="land">${esc(ln)}</h2>`;
  for(const r of rs){const p=rate(r);if(r.closed){h+=`<div class="ride is-done"><div><div class="n">${esc(r.n)}</div><div class="mut">${esc(r.note)}</div></div></div>`;continue}
   const L=look(r),lv=L.L;h+=`<div class="ride ${doneToday(r.key)?"is-done":""}"><div><div class="n">${esc(r.n)}</div><div class="mut">${KIND[r.k]} · ${esc(r.note)}${T[r.id]&&T[r.id].est?" · usual wait is an estimate":""}</div><div class="mt4">Usually <b>~${L.T0}</b> now${lv&&lv.w!=null?` · posted <b>${lv.w}</b> <span class="mut">${Math.round(lv.age)} min ago${lv.feed?"":" (typed)"}</span>`:""} ${flagTag(L)}${joyTag(r)}</div></div>
   <label class="mut c">Posted<br><input type="number" inputmode="numeric" min="0" max="300" data-live="${r.id}" value="${lv&&lv.w!=null?lv.w:""}" placeholder="${L.T0}"></label>${spark(r)}
   <div class="rate" style="grid-column:1/-1"><button data-rate="${r.id}" data-i="0">You: ${RATE[p[0]]}</button><button data-rate="${r.id}" data-i="1">${NM()}: ${RATE[p[1]]}</button><button data-done="${r.key}">${doneToday(r.key)?"Undo done":"Mark done"}</button></div></div>`}}
 return h}
function mShows(){const h0=nowH();let h=`<p class="note">Times are December's schedule; January should be similar. Check the official app each morning and tap Edit times to fix any.</p>`;
 for(const s of SHOWS.filter(s=>s.park==park())){const ts=showTimes(s),nx=ts.find(t=>t>=h0),p=srate(s);
  h+=`<div class="show"><div><b>${esc(s.n)}</b><div class="mut">${esc(landName(s.land))} · ${s.dur} min ${joyTag(s)}</div></div><div class="rate"><button data-srate="${esc(s.n)}" data-i="0">You: ${RATE[p[0]]}</button><button data-srate="${esc(s.n)}" data-i="1">${NM()}: ${RATE[p[1]]}</button>${s.t!="close"?`<button data-edit="${esc(s.n)}">Edit times</button>`:""}</div>
  ${cur.editShow==s.n?`<input type="text" data-showt="${esc(s.n)}" value="${esc(S.showT[s.n]||s.t)}" class="w100" aria-label="Times, comma separated, 24-hour">`:s.t=="close"?`<div class="mut">Near closing, when it runs</div>`:`<div class="times">${ts.map(t=>`<span class="${t===nx?"next":t<h0?"past":""}">${fmt(t)}</span>`).join("")}</div>`}</div>`}
 return h}
function mSettings(){let h=`<h2 class="land">Names</h2><div class="bar"><label>Partner's name<input type="text" id="nm" maxlength="20" value="${NM()}" autocomplete="off"></label></div><p class="note">Saved only on this phone.</p><h2 class="land">Park hours</h2><p class="note">Used until Universal posts January hours. Once it does, the app picks them up by itself.</p>`;
 for(const [k,v] of Object.entries(PARKS)){const [o,c]=S.hours[k];h+=`<div class="bar"><b class="w120">${esc(v.s)}</b><label>Opens<input type="time" data-ho="${k}" value="${pad(o)}:00" step="3600"></label><label>Closes<input type="time" data-hc="${k}" value="${pad(c)}:00" step="3600"></label></div>`}
 h+=`<h2 class="land">Clear things</h2><div class="row"><button class="btn alt sm" id="clrtest">Clear today's test marks</button><button class="btn alt sm" id="clrdone">Clear all done marks</button><button class="btn alt sm" id="rst">Reset ratings</button><button class="btn alt sm" id="clr">Clear typed waits for this day</button></div><p class="note" id="sv"></p>`;return h}
function mAbout(){return `<h2 class="land">How picks work</h2><p>Go now ranks what's open in your park by how much you both like it, how much people enjoy it (★), the wait now compared with the rest of the day, the walk from where you are, and whether it's on your plan for now. Anything marked done today drops out; something done on an earlier park day ranks lower, so repeats still show up when lines are short.</p>
 <p>Usual waits come from Queue-Times.com history for each ride, by hour and weekday, scaled for January, with Saturday and Sunday raised 20 to 25% at Studios and Islands (15% at Epic) and Monday 10% for the Martin Luther King Jr. weekend. Live waits replace them whenever the feed has a fresh one (under 45 minutes old). Walks are estimated from map positions published by ThemeParks.wiki, about 1.5 times the straight-line distance at a steady walk.</p>
 <p>Enjoyment scores are TouringPlans reader ratings (guests) or author ratings (experts), read December 12 to 13, 2026. You two ride together, so picks never suggest single rider. Plain outdoor coasters and thrill rides start as Skip for both of you; themed rides stay in.</p>`}
function vMore(){return `<div class="seg" role="group" aria-label="Section">${[["rides","Rides"],["shows","Shows"],["settings","Settings"],["about","How it works"]].map(([k,v])=>`<button data-more="${k}" aria-pressed="${cur.more==k}">${v}</button>`).join("")}</div>`+({rides:mRides,shows:mShows,settings:mSettings,about:mAbout}[cur.more])()}

// ---------- render and events
function render(){const p=P();$("#sub").textContent=`${dayLabel(cur.day)} · ${p.n}${holiday(cur.day)>1?" · holiday weekend":""}`;
 $("#days").innerHTML=DAYLIST.map(([d,l])=>`<button class="chip" data-day="${d}" aria-pressed="${d==cur.day}">${l}</button>`).join("");
 $("#parks").innerHTML=Object.entries(PARKS).map(([k,v])=>`<button class="chip" data-park="${k}" aria-pressed="${park()==k}">${v.s}</button>`).join("");
 for(const b of document.querySelectorAll("#tabs button"))b.setAttribute("aria-selected",b.dataset.t==cur.tab);
 $("#m").innerHTML={now:vNow,plan:vPlan,search:vSearch,live:vLive,more:vMore}[cur.tab]()}
function setLive(id,w){const d=cur.day;S.live[d]=S.live[d]||{};if(w===""||w==null)delete S.live[d][id];else S.live[d][id]=[Math.max(0,Math.min(300,+w)),Date.now()];save()}
function refresh(){if(cur.day==today)return fetchLive(park()).then(render);return Promise.resolve()}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b)return;const D=b.dataset;
 if(D.day){setDay(D.day);refresh()}
 else if(D.park){S.park[cur.day]=[D.park,Date.now()];save();fetchSched(D.park).then(render);refresh()}
 else if(D.t){cur.tab=D.t;try{scrollTo(0,0)}catch(x){}if(D.t=="live"&&!cur.testing&&Object.keys(PARKS).some(k=>!cur.test[k]||Date.now()-cur.test[k].t>120000)){testAll();return}}
 else if(D.done){toggleDone(D.done)}
 else if(D.step!=null){const a=S.pdone[cur.day]=(S.pdone[cur.day]||[]).slice(),i=+D.step,j=a.indexOf(i);if(j>=0)a.splice(j,1);else if(stepDone(i)){/* done through its items */const s=steps()[i];for(const k of s[3])if(doneToday(k))toggleDone(k)}else a.push(i);save()}
 else if(D.filter){cur.filter=D.filter}
 else if(D.more){cur.more=D.more}
 else if(D.rate){const r=RIDES.find(r=>r.id==+D.rate),p=rate(r).slice();p[+D.i]=(p[+D.i]+1)%4;S.rate[r.id]=p;save()}
 else if(D.srate){const s=SHOWS.find(s=>s.n==D.srate),p=srate(s).slice();p[+D.i]=(p[+D.i]+1)%4;S.showR[s.n]=p;save()}
 else if(D.edit){cur.editShow=cur.editShow==D.edit?null:D.edit}
 else if(b.id=="locb"){locate();return}
 else if(b.id=="testall"){testAll();return}
 else if(b.id=="nowb"){cur.time=null}
 else if(b.id=="clr"){delete S.live[cur.day];save()}
 else if(b.id=="rst"){S.rate={};S.showR={};save()}
 else if(b.id=="clrdone"){S.done={};S.pdone={};save()}
 else if(b.id=="clrtest"){for(const k of Object.keys(S.done)){S.done[k]=S.done[k].filter(d=>d!=today);if(!S.done[k].length)delete S.done[k]}delete S.pdone[today];save()}
 else return;
 render()});
document.addEventListener("change",e=>{const t=e.target,D=t.dataset;
 if(t.id=="tm"){const v=toH(t.value);if(v!=null)cur.time=v}
 else if(t.id=="area"){const pk=park();S.area[pk]=t.value;S.park[cur.day]=[pk,Date.now()];if(cur.pos)cur.pos.override=true;save()}
 else if(t.id=="nm"){S.names[1]=t.value.trim().slice(0,20)||"Partner";save()}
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
