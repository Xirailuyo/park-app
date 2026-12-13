{
const joyOf=x=>JOY[x.id!=null?x.id:x.n]||null;
const joyF=x=>{const j=joyOf(x);return .4+.12*(j?j[0]:3.5)};
const joyTag=x=>{const j=joyOf(x);if(!j)return '<span class="tag joy" title="No published rating">Rating n/a</span>';const v=j[0]%1?j[0].toFixed(1):j[0];return `<span class="tag joy ${j[0]>=4.5?"top":""}" title="${j[1]=="g"?"TouringPlans reader rating":"TouringPlans expert rating"}">★ ${v} ${j[1]=="g"?"guests":"experts"}</span>`};
const RATE=["Skip","Maybe","Like","Must"];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const localDate=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const fmt=h=>{h=((h%24)+24)%24;let H=Math.floor(h),M=Math.round((h-H)*60);if(M==60){H++;M=0}return ((H+11)%12+1)+":"+pad(M)+(H<12?" AM":" PM")};
const toH=s=>{const m=String(s).trim().match(/^(\d{1,2}):?(\d{2})?\s*([ap])?/i);if(!m)return null;let h=+m[1]+(+(m[2]||0))/60;if(m[3]&&/p/i.test(m[3])&&h<12)h+=12;if(m[3]&&/a/i.test(m[3])&&h>=12)h-=12;return h};
let S={v:1,ts:0,rate:{},live:{},done:{},plan:{},park:{},loc:{},hours:{usf:[9,21],ioa:[9,21],epic:[9,21]},showT:{},showR:{},who:"both",names:["You","Partner"]};
try{const j=JSON.parse(localStorage.getItem("pdh1")||"null");if(j&&j.v==1)S=Object.assign(S,j)}catch(e){}
if(S.who=="split")S.who="both";
if(!S.names)S.names=["You","Partner"];
const NM=()=>esc(S.names[1]||"Partner");
const today=localDate(new Date());
const cur={day:DAYS.some(d=>d[0]==today)?today:"2027-01-15",tab:"next",time:null,feed:"",editShow:null};
let db=null,dbReady=false,saveT=null;
function save(){S.ts=Date.now();try{localStorage.setItem("pdh1",JSON.stringify(S))}catch(e){}
 if(db&&dbReady){clearTimeout(saveT);saveT=setTimeout(()=>{db.doc("state/main").set(JSON.parse(JSON.stringify(S))).catch(()=>{})},1200)}}
const park=()=>S.park[cur.day]||DEFPARK[cur.day]||"usf";
const P=()=>PARKS[park()];
const isReal=()=>cur.time==null;
function nowH(){if(!isReal())return cur.time;const d=new Date();return d.getHours()+d.getMinutes()/60}
function defaultTime(){if(cur.day!=today)cur.time=cur.day=="2027-01-14"?19:10}
const rate=(r)=>S.rate[r.id]||[r.me,r.co];
const srate=(s)=>S.showR[s.n]||[s.me,s.co];
function dowF(r,day){const w=new Date(day+"T12:00:00").getDay();const t=T[r.id];if(!t)return 1;const i={5:0,6:1,0:2,1:3}[w];return i==null?1:t.d[i]}
const holiday=(day,pk)=>{const h=HOL[day];return h?(pk?h[pk]:1.1):1};
function typ(r,h,day=cur.day){const t=T[r.id];if(!t)return null;let x=Math.max(8,Math.min(21,h))-8,i=Math.floor(x),f=x-i;const a=t.h[i],b=t.h[Math.min(13,i+1)];return Math.max(5,Math.round((a+(b-a)*f)*dowF(r,day)*holiday(day,r.park)/5)*5)}
function live(r){const L=(S.live[cur.day]||{})[r.id];if(!L)return null;const age=(Date.now()-L[1])/60000;return {w:L[0],sr:L[2],age,fresh:age<45,src:L[3]}}
function walk(a,b){if(a==b)return 0;const p=P();if(p.hub)return(a==p.hub||b==p.hub)?6:11;const ids=p.lands.map(l=>l[0]),i=ids.indexOf(a),j=ids.indexOf(b),n=ids.length,d=Math.abs(i-j);return Math.min(d,n-d)*4}
const landName=id=>(P().lands.find(l=>l[0]==id)||[,""])[1];
function hours(){return S.hours[park()]||[9,21]}
function look(r){const h=nowH(),[o,c]=hours(),T0=typ(r,h),L=live(r);const W=L&&L.fresh?L.w:T0;let later=[],best=[99,h];for(let x=Math.ceil(h+.01);x<=c-1;x++){const v=typ(r,x);later.push(v);if(v<best[0])best=[v,x]}
 const avg=later.length?later.reduce((a,b)=>a+b,0)/later.length:W;let flag=0;if(L&&L.fresh&&T0){if(L.w<=T0-10&&L.w<=T0*.75)flag=1;else if(L.w>=T0+10&&L.w>=T0*1.3)flag=-1}
 return {T0,W,L,avg,best,flag}}
function prefOf(p,who){const[me,co]=p;if(who=="me")return me;if(who=="co")return co;return(me==0||co==0)?0:(me+co)/2}
const wt=p=>p<=0?0:.4*p*p+.6*p;
function openNow(){const h=nowH(),[o,c]=hours();return h>=o-.5&&h<c}
function ridesHere(){return RIDES.filter(r=>r.park==park())}
const isDone=r=>(S.done[cur.day]||[]).includes(r.id);
function nextTimes(s){const ts=(S.showT[s.n]||s.t).split(",").map(toH).filter(x=>x!=null);return ts}
function picks(who){const h=nowH(),here=S.loc[park()]||P().lands[0][0],out=[];
 for(const r of ridesHere()){if(r.closed||isDone(r))continue;const p=prefOf(rate(r),who);if(p<1)continue;const L=look(r);let W=L.W,sr=false;
  const wk=walk(here,r.land),rel=Math.max(-.6,Math.min(.8,(L.avg-L.W)/Math.max(L.avg,15)));
  out.push({type:"ride",r,W,sr,wk,L,score:wt(p)*joyF(r)*(1+rel)*60/(W+wk+r.dur+10)})}
 for(const s of SHOWS.filter(s=>s.park==park())){const p=prefOf(srate(s),who);if(p<1)continue;const wk=walk(here,s.land);const nt=nextTimes(s).find(t=>(t-h)*60>=wk+3);if(nt==null)continue;const mins=Math.round((nt-h)*60);if(mins>60)continue;out.push({type:"show",s,nt,mins,wk,score:wt(p)*joyF(s)*1.25*60/(mins+s.dur+10)})}
 return out.sort((a,b)=>b.score-a.score)}
function why(x){if(x.type=="show")return `Starts at ${fmt(x.nt)}, in ${x.mins} min. ${x.wk?`About a ${x.wk} min walk.`:"You're in this area."}`;
 const L=x.L,parts=[];parts.push(L.L&&L.L.fresh?`Posted ${L.L.w} min, typical now ~${L.T0}.`:`Typical now ~${L.T0} min.`);
 if(L.best[0]<99&&L.best[0]<=L.W-15&&L.best[0]<=L.W*.7)parts.push(`Usually drops to ~${L.best[0]} by ${fmt(L.best[1])}.`);else if(L.avg>L.W+5)parts.push(`Usually ~${Math.round(L.avg/5)*5} for the rest of the day, so now is a good time.`);
 if(x.wk)parts.push(`${x.wk} min walk to ${landName(x.r.land)}.`);const j=joyOf(x.r);if(j&&j[0]>=4.5)parts.push(`${j[1]=="g"?"Guests":"Experts"} rate it ${j[0]%1?j[0].toFixed(1):j[0]} of 5.`);return parts.join(" ")}
function flagTag(L){return L.flag==1?'<span class="tag good">Better than usual</span>':L.flag==-1?'<span class="tag bad">Worse than usual</span>':""}
function pickCard(x,i){if(x.type=="show")return `<div class="card pick"><div class="row" style="justify-content:space-between"><h3>${esc(x.s.n)}</h3><span class="tag">Show</span></div><p class="mut" style="margin:4px 0 0">${esc(landName(x.s.land))} ${joyTag(x.s)}</p><p>${esc(why(x))}</p></div>`;
 const r=x.r;return `<div class="card pick"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>${esc(r.n)}</h3><p class="mut" style="margin:2px 0 0">${esc(landName(r.land))} · ${KIND[r.k]}</p></div><div style="text-align:right"><div class="big">${x.W}</div><div class="mut">min</div></div></div><p style="margin:8px 0">${esc(why(x))} ${flagTag(x.L)} ${joyTag(x.r)}</p><div class="row"><button class="btn" data-done="${r.id}">Done, next</button><button class="btn alt" data-go="${r.land}">I'm in ${esc(landName(r.land))}</button></div></div>`}
function bestTimes(){const [o,c]=hours();const list=ridesHere().filter(r=>!r.closed&&prefOf(rate(r),S.who)>=2).sort((a,b)=>prefOf(rate(b),"both")-prefOf(rate(a),"both")).slice(0,6);
 return list.map(r=>{let lo=[999,o],hi=[0,o];for(let x=o;x<c;x+=.5){const v=typ(r,x);if(v<lo[0])lo=[v,x];if(v>hi[0])hi=[v,x]}return `<div class="show"><span><b>${esc(r.n)}</b></span><span class="mut">Lowest ~${lo[0]} around ${fmt(lo[1])} · peak ~${hi[0]} at ${fmt(hi[1])}</span></div>`}).join("")}
function timeBar(){const real=isReal();return `<div class="bar"><label>Time<input type="time" id="tm" value="${pad(Math.floor(nowH()))}:${pad(Math.round((nowH()%1)*60)%60)}"></label>${real?'<span class="tag">Live clock</span>':`<button class="btn alt" id="nowb">Use live clock</button>`}<label>I'm in<select id="loc">${P().lands.map(l=>`<option value="${l[0]}" ${(S.loc[park()]||P().lands[0][0])==l[0]?"selected":""}>${esc(l[1])}</option>`).join("")}</select></label></div>`}
function whoSeg(){const o=[["both","Both"],["me","You"],["co",S.names[1]||"Partner"]];return `<div class="seg" role="group" aria-label="Who">${o.map(([k,v])=>`<button data-who="${k}" aria-pressed="${S.who==k}">${esc(v)}</button>`).join("")}</div>`}
function vNext(){const [o,c]=hours();let h=`${timeBar()}${whoSeg()}`;
 if(!openNow())h+=`<div class="card"><b>${esc(P().n)} is set to open ${fmt(o)} to ${fmt(c)}.</b> <span class="mut">Picks below use the time you set. Change hours in Setup once the park posts them.</span></div>`;
 {const ps=picks(S.who).slice(0,4);h+=ps.length?ps.map(pickCard).join(""):`<div class="card">Nothing left that matches the ratings. Check the Waits tab.</div>`}
 h+=`<h2 class="land">Best times today for your favorites</h2><p class="note">From history for ${esc(DAYS.find(d=>d[0]==cur.day)[1])}, January.</p>${bestTimes()}`;
 return h}
function spark(r){const [o,c]=hours(),h=nowH();let bars="",mx=1;const v=[];for(let x=o;x<c;x++){const t=typ(r,x);v.push([x,t]);mx=Math.max(mx,t)}
 return `<div class="spark" aria-hidden="true">${v.map(([x,t])=>`<i class="${Math.floor(h)==x?"now":""}" style="height:${Math.round(t/mx*100)}%"></i>`).join("")}</div>`}
function vWaits(){let h=`${timeBar()}<p class="note">${esc(cur.feed||"Type the posted wait from the official park app and the page compares it with the usual wait for this hour.")}</p><div class="row" style="margin-bottom:8px"><a class="btn alt" href="https://queue-times.com/en-US/parks/${P().qt}/stats/2026?hide_archived=true">This park's wait history</a><button class="btn alt" id="rf">Refresh live waits</button><button class="btn alt" id="clr">Clear today's posted waits</button></div>`;
 for(const [lid,ln] of P().lands){const rs=ridesHere().filter(r=>r.land==lid);if(!rs.length)continue;h+=`<h2 class="land">${esc(ln)}</h2>`;
  for(const r of rs){const p=rate(r);if(r.closed){h+=`<div class="ride done"><div><div class="n">${esc(r.n)}</div><div class="mut">${esc(r.note)}</div></div></div>`;continue}
   const L=look(r);const lv=L.L;h+=`<div class="ride ${isDone(r)?"done":""}"><div><div class="n">${esc(r.n)}</div><div class="mut">${KIND[r.k]} · ${esc(r.note)}${T[r.id]&&T[r.id].est?" · typical is an estimate":""}</div><div style="margin-top:4px">Typical now <b>~${L.T0}</b>${lv?` · posted <b>${lv.w}</b> <span class="mut">${Math.round(lv.age)} min ago${lv.src?" (feed)":""}</span>`:""} ${flagTag(L)}${joyTag(r)}</div></div>
   <label class="mut" style="text-align:center">Posted<br><input type="number" inputmode="numeric" min="0" max="300" data-live="${r.id}" value="${lv?lv.w:""}" placeholder="${L.T0}"></label>${spark(r)}
   <div class="rate" style="grid-column:1/-1"><button data-rate="${r.id}" data-i="0">You: ${RATE[p[0]]}</button><button data-rate="${r.id}" data-i="1">${NM()}: ${RATE[p[1]]}</button><button data-done="${r.id}">${isDone(r)?"Undo done":"Mark done"}</button></div></div>`}}
 return h}
function vShows(){const h0=nowH();let h=`${timeBar()}<p class="note">Times are the December schedule. January runs a similar pattern; check the official app each morning and tap Edit to fix any.</p>`;
 for(const s of SHOWS.filter(s=>s.park==park())){const ts=nextTimes(s);const nx=ts.find(t=>t>=h0);const p=srate(s);
  h+=`<div class="show"><div><b>${esc(s.n)}</b><div class="mut">${esc(landName(s.land))} · ${s.dur} min ${joyTag(s)}</div></div><div class="rate"><button data-srate="${esc(s.n)}" data-i="0">You: ${RATE[p[0]]}</button><button data-srate="${esc(s.n)}" data-i="1">${NM()}: ${RATE[p[1]]}</button><button data-edit="${esc(s.n)}">Edit times</button></div>
  ${cur.editShow==s.n?`<input type="text" data-showt="${esc(s.n)}" value="${esc(S.showT[s.n]||s.t)}" style="width:100%" aria-label="Times, comma separated, 24-hour">`:`<div class="times">${ts.map(t=>`<span class="${t===nx?"next":t<h0?"past":""}">${fmt(t)}</span>`).join("")}</div>`}</div>`}
 if(park()=="epic")h+=`<p class="note">Universal Celestial Goodnight runs near closing in Celestial Park when scheduled.</p>`;return h}
function vPlan(){const d=cur.day;if(!S.plan[d]||(S.plan[d].length&&S.plan[d].every(i=>i.s)&&S.plan[d][0].t!=(STARTERS[d]||STARTER)[0].split("|")[0]))S.plan[d]=(STARTERS[d]||STARTER).map(x=>{const[t,x2]=x.split("|");return{t,x:x2,s:1}});const items=S.plan[d];
 let h=`<div class="bar"><label>Park this day<select id="pk">${Object.entries(PARKS).map(([k,v])=>`<option value="${k}" ${park()==k?"selected":""}>${esc(v.n)}</option>`).join("")}</select></label></div>`;
 if(items.some(i=>i.s))h+=`<p class="note">From your trip plan. Edit any line; your changes are kept.</p>`;
 h+=`<div class="plan"><ul>${items.map((it,i)=>`<li><input type="text" data-pt="${i}" value="${esc(it.t)}" aria-label="Time"><input type="text" data-px="${i}" value="${esc(it.x)}" aria-label="What"><button class="x" data-pdel="${i}" aria-label="Remove">✕</button></li>`).join("")}</ul></div><button class="btn" id="padd">Add a line</button>`;return h}
function vSetup(){let h=`<h2 class="land">Names</h2><div class="bar"><label>Partner's name<input type="text" id="nm" maxlength="20" value="${NM()}" autocomplete="off"></label></div><p class="note">Saved only on this phone.</p><h2 class="land">Park hours</h2><p class="note">Set these once Universal posts January hours. The picks and the best-time lists use them.</p>`;
 for(const [k,v] of Object.entries(PARKS)){const [o,c]=S.hours[k];h+=`<div class="bar"><b style="min-width:120px">${esc(v.s)}</b><label>Opens<input type="time" data-ho="${k}" value="${pad(o)}:00" step="3600"></label><label>Closes<input type="time" data-hc="${k}" value="${pad(c)}:00" step="3600"></label></div>`}
 h+=`<h2 class="land">How the numbers work</h2><p>Typical waits come from Queue-Times.com history for each ride, by hour and weekday, scaled to how January compares with the rest of the year. Saturday and Sunday are raised 20 to 25% at Studios and Islands (15% at Epic) and Monday 10% for the Martin Luther King Jr. weekend, because on that weekend in 2026 Saturday and Sunday were among the busiest days of the year at Studios and Islands. A few small rides have no hourly history and use an estimate; they say so.</p><p>${cur.ok?"Live waits load from ThemeParks.wiki every 5 minutes while this page is open. You can type over any of them.":"Live waits can't load in this copy, so type the posted wait you see in the official Universal Orlando app."} The page then marks it better or worse than usual and re-ranks the picks. Posted waits count for 45 minutes.</p><p>Picks also weigh how much people enjoy each ride or show (★ out of 5). Guest scores are TouringPlans reader ratings from its 2025 awards (Dec 23, 2025) and its 2026 lowest-rated list (Dec 8, 2026). Expert scores are TouringPlans authors' ratings from its attraction pages, read Dec 12 to 13, 2026, and fill in where no guest score is published. A 5-star ride counts about a third more than a 3-star one, so your own Must, Like and Skip still matter most.</p><p>You two ride together, so picks never suggest single rider or splitting up. Plain outdoor coasters and thrill rides start as Skip for both of you; themed rides, including themed coasters, stay in.</p>
 <h2 class="land">Your ratings and plan</h2><div class="row"><button class="btn alt" id="cpy">Copy my data</button><button class="btn alt" id="rst">Reset ratings to defaults</button></div><p class="note" id="sv"></p>`;return h}
function render(){const p=P();document.title="Park day helper";$("#sub").textContent=`${p.n} · ${DAYS.find(d=>d[0]==cur.day)[1]} January 2027${holiday(cur.day)>1?" · holiday weekend":""}`;
 $("#days").innerHTML=DAYS.map(([d,l])=>`<button class="chip" data-day="${d}" aria-pressed="${d==cur.day}">${l}</button>`).join("");
 $("#parks").innerHTML=Object.entries(PARKS).map(([k,v])=>`<button class="chip" data-park="${k}" aria-pressed="${park()==k}">${v.s}</button>`).join("");
 for(const b of document.querySelectorAll("#tabs button"))b.setAttribute("aria-selected",b.dataset.t==cur.tab);
 $("#m").innerHTML={next:vNext,waits:vWaits,shows:vShows,plan:vPlan,setup:vSetup}[cur.tab]()}
function setLive(id,w){const d=cur.day;S.live[d]=S.live[d]||{};if(w===""||w==null)delete S.live[d][id];else S.live[d][id]=[Math.max(0,Math.min(300,+w)),Date.now()];save()}
document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b)return;const D=b.dataset;
 if(D.day){cur.day=D.day;cur.time=cur.day==today?null:(cur.time??10)}
 else if(D.park){S.park[cur.day]=D.park;save();feed().then(render)}
 else if(D.t)cur.tab=D.t;
 else if(D.who){S.who=D.who;save()}
 else if(D.done){const id=+D.done,arr=S.done[cur.day]=S.done[cur.day]||[];const i=arr.indexOf(id);i<0?arr.push(id):arr.splice(i,1);save()}
 else if(D.go){S.loc[park()]=D.go;save()}
 else if(D.rate){const r=RIDES.find(r=>r.id==+D.rate),p=rate(r).slice();p[+D.i]=(p[+D.i]+1)%4;S.rate[r.id]=p;save()}
 else if(D.srate){const s=SHOWS.find(s=>s.n==D.srate),p=srate(s).slice();p[+D.i]=(p[+D.i]+1)%4;S.showR[s.n]=p;save()}
 else if(D.edit){cur.editShow=cur.editShow==D.edit?null:D.edit}
 else if(D.pdel){S.plan[cur.day].splice(+D.pdel,1);save()}
 else if(b.id=="padd"){S.plan[cur.day].push({t:"",x:""});save()}
 else if(b.id=="nowb"){cur.time=null}
 else if(b.id=="rf"){feed().then(render)}
 else if(b.id=="clr"){delete S.live[cur.day];save()}
 else if(b.id=="rst"){S.rate={};S.showR={};save()}
 else if(b.id=="cpy"){const t=JSON.stringify(S);navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>{$("#sv").textContent="Copied."},()=>{$("#sv").textContent="Copy isn't allowed here."});return}
 else return;
 render()});
document.addEventListener("change",e=>{const t=e.target,D=t.dataset;
 if(t.id=="tm"){const v=toH(t.value);if(v!=null)cur.time=v}
 else if(t.id=="loc"){S.loc[park()]=t.value;save()}
 else if(t.id=="nm"){S.names[1]=t.value.trim().slice(0,20)||"Partner";save();render()}
 else if(t.id=="pk"){S.park[cur.day]=t.value;save();feed().then(render)}
 else if(D.live){setLive(+D.live,t.value)}
 else if(D.showt){S.showT[D.showt]=t.value;cur.editShow=null;save()}
 else if(D.ho||D.hc){const k=D.ho||D.hc,v=toH(t.value);if(v!=null){S.hours[k][D.ho?0:1]=Math.round(v);save()}}
 else return;render()});
document.addEventListener("input",e=>{const t=e.target,D=t.dataset;if(D.pt!=null||D.px!=null){const i=+(D.pt??D.px),it=S.plan[cur.day][i];if(!it)return;it[D.pt!=null?"t":"x"]=t.value;delete it.s;save()}});
function norm(s){return String(s).toLowerCase().replace(/[™®'’.:!,&-]/g," ").replace(/\b(the|harry potter and|universal|starring jimmy fallon)\b/g," ").replace(/\s+/g," ").trim()}
async function feed(){const p=P();const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),6000);
 try{const r=await fetch(`https://api.themeparks.wiki/v1/entity/${p.wiki}/live`,{signal:ac.signal});if(!r.ok)throw 0;const j=await r.json();let n=0;const seen=[];
  for(const e of j.liveData||[]){const q=e.queue||{},w=q.STANDBY&&q.STANDBY.waitTime;if(w==null)continue;const key=norm(e.name);const rd=ridesHere().find(x=>{const a=norm(x.n);return a==key||key.includes(a)||a.includes(key)});if(!rd)continue;
   const d=today;S.live[d]=S.live[d]||{};const old=S.live[d][rd.id];if(old&&!old[3]&&Date.now()-old[1]<15*60000)continue;S.live[d][rd.id]=[w,Date.now(),q.SINGLE_RIDER&&q.SINGLE_RIDER.waitTime!=null?q.SINGLE_RIDER.waitTime:undefined,1];n++;if(seen.length<3)seen.push(`${rd.n} ${w} min`)}
  cur.ok=true;cur.feed=n?`Live waits loaded from ThemeParks.wiki for ${n} rides at ${fmt(nowH())}.`+(DAYS.some(x=>x[0]==today)?" You can still type over any of them.":` It works: right now ${seen.join(", ")}. These are today's waits, so they show in the lists only on your park days.`):"The live feed answered but has no waits posted right now (park closed?).";save()}
 catch(e){cur.ok=false;cur.feed="Live waits can't load inside this page. Type the posted wait from the official park app."}
 finally{clearTimeout(tm)}}
setInterval(()=>{const a=document.activeElement;if(isReal()&&!(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))render()},60000);
if(cur.day!=today)cur.time=10;
render();
feed().then(render);
setInterval(()=>{if(cur.ok)feed().then(()=>{const a=document.activeElement;if(!(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))render()})},5*60000);
(async()=>{try{if(!window.claude)return;db=await claude.use("db");if(!db)return;const sn=await db.doc("state/main").get();
 if(sn.exists){const d=sn.data();if(d&&d.v==1&&(d.ts||0)>(S.ts||0)){S=Object.assign(S,JSON.parse(JSON.stringify(d)));try{localStorage.setItem("pdh1",JSON.stringify(S))}catch(e){}render()}}
 dbReady=true;if(S.ts)save()}catch(e){}})();
}
