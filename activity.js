// My activity page (phone first). Uses the same database functions as before.
(()=>{const root=document.getElementById("act");if(!root||!db)return;
const PR={critical:["Critical","অতি জরুরি"],urgent:["Urgent","জরুরি"],normal:["Normal","সাধারণ"]},RANK={critical:0,urgent:1,normal:2};
const ST={open:["Looking for donors","দাতা খোঁজা হচ্ছে"],accepted:["Donor accepted","দাতা রাজি"],fulfilled:["Fulfilled","পূরণ হয়েছে"],cancelled:["Cancelled","বাতিল"],expired:["Expired","সময় শেষ"]};
const EV={backup_promoted:["Backup donor moved up","বিকল্প দাতা নিশ্চিত হলেন"],created:["Request created","অনুরোধ তৈরি"],donors_notified:["Donors notified","দাতাদের জানানো হয়েছে"],accepted:["Donor accepted","দাতা রাজি"],declined:["Donor declined","দাতা না বলেছেন"],withdrawn:["Donor withdrew","দাতা সরে গেছেন"],hospital_contacted:["Hospital contacted","হাসপাতালে যোগাযোগ"],on_way:["Donor on the way","দাতা আসছেন"],arrived:["Donor arrived","দাতা পৌঁছেছেন"],donation_confirmed:["Donation completed","রক্তদান সম্পন্ন"],request_updated:["Request updated","অনুরোধ হালনাগাদ"],request_fulfilled:["Request fulfilled","অনুরোধ পূরণ"],coordination_failed:["Did not work out","যোগাযোগ ব্যর্থ"],cancelled:["Request cancelled","অনুরোধ বাতিল"],closed:["Request closed","অনুরোধ বন্ধ"]};
const PAGE=10,open=new Set();let tab="",size=PAGE,seq=0,D=null;
let dirty=false,loaded=0;
const L=p=>t(...p);
const when=d=>new Date(d).toLocaleString(bn?"bn-BD":"en-BD",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
const tag=(c,x)=>`<span class="tag ${c}">${x}</span>`;
const B=(a,id,label,cls="",extra="")=>`<button type="button" class="${cls}" data-a="${a}" data-id="${id}" ${extra}>${label}</button>`;
const empty=(msg,href,label,icon="🩸")=>`<div class="box empty"><i aria-hidden="true">${icon}</i>${msg}${href?`<a class="btn wide" href="${href}">${label}</a>`:""}</div>`;
const more=(key,title,body)=>`<details data-k="${key}" ${open.has(key)?"open":""}><summary>${title}</summary><div class="in">${body}</div></details>`;
async function get(q){const {data,error}=await q;if(error)throw error;return data}
const soft=q=>q.then(r=>r.error?null:r.data);

async function fetchAll(uid){
 const [inc,rows,count,profile,hist,track,roles,trips]=await Promise.all([
  get(db.rpc("incoming_requests")),
  get(db.from("blood_requests").select("*").eq("requester",uid).order("created_at",{ascending:false}).limit(size+1)),
  get(db.rpc("my_donations")),
  soft(db.from("donor_profiles").select("*").eq("user_id",uid).maybeSingle()),
  soft(db.rpc("my_history")),soft(db.rpc("tracking")),soft(db.rpc("my_roles")),soft(db.rpc("trips"))]);
 const claims=await soft(db.rpc("pending_claims"))||[];
 const own=rows.slice(0,size),ids=[...new Set([...own.map(r=>r.id),...inc.map(r=>r.request_id)])];
 const extras=(ids.length&&await soft(db.rpc("request_extras",{ids})))||[];
 await Promise.all([...own.map(async r=>{
   r.active=r.status!=="cancelled"&&!r.fulfilled_at&&Date.parse(r.needed_by)>Date.now();
   // Fulfilled and recently expired requests can still have donations to confirm
   const recent=r.status!=="cancelled"&&Date.parse(r.needed_by)>Date.now()-7*864e5;
   const [s,c]=await Promise.all([recent?soft(db.rpc("request_status",{rid:r.id})):null,r.active?soft(db.rpc("coordination",{rid:r.id})):null]);
   r.s=s;r.co=c;
   r.state=r.status==="cancelled"?"cancelled":r.fulfilled_at||s?.status==="completed"?"fulfilled":Date.parse(r.needed_by)<=Date.now()?"expired":r.status;
   if(r.state==="fulfilled")r.active=false;
   r.confirm=(s?.accepted||[]).some(d=>!d.donated&&!d.waiting)&&!r.active&&r.state!=="cancelled"}),
  ...inc.map(async r=>{
   let q=encodeURIComponent(r.hospital+", "+r.area+", Bangladesh");
   if(r.my_response!=="declined"&&typeof H!=="undefined"&&!H.some(x=>x[0]===r.hospital)){const p=await soft(db.rpc("request_pin",{rid:r.request_id}));if(p)q=p.lat+","+p.lng}
   r.map="https://www.google.com/maps/search/?api=1&query="+q;
   if(r.my_response==="accepted")r.co=await soft(db.rpc("coordination",{rid:r.request_id}))})]);
 let admin=[];if(roles?.admin)admin=(await soft(db.rpc("admin_list")))||[];
 return {claims,trips:trips||[],inc,own,more:rows.length>size,count,profile,hist:hist||[],track:track||[],roles:roles||{},extras:Object.fromEntries(extras.map(x=>[x.id,x])),admin}}

// Time left until blood is needed; refreshed every 30 seconds
function left(iso){const m=Math.floor((Date.parse(iso)-Date.now())/6e4);if(m<0)return t("Time has passed","সময় পেরিয়ে গেছে");
 const d=Math.floor(m/1440),h=Math.floor(m%1440/60),x=m%60;
 return d?t(`${d}d ${h}h left`,`${d} দিন ${h} ঘণ্টা বাকি`):h?t(`${h}h ${x}m left`,`${h} ঘণ্টা ${x} মিনিট বাকি`):t(`${x} min left`,`${x} মিনিট বাকি`)}
const soon=iso=>Date.parse(iso)-Date.now()<3*36e5;
const due=iso=>`<div class="due ${soon(iso)?"hot":""}"><b data-due="${esc(iso)}">${left(iso)}</b><span>${t("Needed by","প্রয়োজন")} ${when(iso)}</span></div>`;
const steps=(names,done)=>`<ol class="steps" aria-label="${t("Progress","অগ্রগতি")}">${names.map((n,i)=>`<li class="${i<done?"done":i===done?"now":""}" ${i===done?'aria-current="step"':""}>${n}</li>`).join("")}</ol>`;
const prio=x=>x&&x.priority!=="normal"?"p-"+x.priority:"";

function top(){const p=D.profile;
 const waiting=D.inc.filter(r=>r.my_response==="pending").length,live=D.own.filter(r=>r.active||r.confirm).length;
 const tile=(k,n,l,hot)=>`<button type="button" class="tile ${hot?"hot":""}" data-a="go" data-id="${k}"><b>${n}</b><span>${l}</span></button>`;
 let h=`<div class="box hero">`;
 if(p){const last=p.last_donation?Date.parse(p.last_donation):0,next=last?last+120*864e5:0,wait=next>Date.now();
  h+=head(p.abo+p.rh,p.display_name,esc(p.area||""))+
  `<label class="sw">${t("Available to donate","রক্ত দিতে প্রস্তুত")}<input type="checkbox" id="avail" ${p.available&&!p.resume_on?"checked":""}></label>`+
  (wait?`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="120" aria-valuenow="${Math.floor((Date.now()-last)/864e5)}" aria-label="${t("Time since your last donation","শেষ রক্তদানের পর সময়")}"><i style="width:${Math.max(3,Math.min(100,(Date.now()-last)/(next-last)*100))}%"></i></div><p class="sub">${t("Alerts resume","বার্তা আবার আসবে")}: ${new Date(next).toLocaleDateString(bn?"bn-BD":"en-GB")}. ${t("The blood centre decides eligibility.","যোগ্যতা রক্তকেন্দ্র ঠিক করবে।")}</p>`:"")}
 else h+=`<h3>${t("Become a donor","রক্তদাতা হোন")}</h3><p class="sub">${t("Create a donor profile to get nearby requests.","কাছের অনুরোধ পেতে দাতা প্রোফাইল তৈরি করুন।")}</p><a class="btn wide" href="donor.html">${t("Create donor profile","প্রোফাইল তৈরি করুন")}</a>`;
 h+=`<div class="tiles">${tile("me",waiting,t("Waiting for you","আপনার অপেক্ষায়"),waiting)}${tile("mine",live,t("Active requests","চলমান অনুরোধ"))}${tile("past",D.count||0,t("Donations","রক্তদান"))}</div></div>`;
 const link=(href,icon,l,cls="")=>`<a class="${cls}" href="${href}"><i aria-hidden="true">${icon}</i>${l}</a>`;
 return h+`<nav class="quick" aria-label="${t("Shortcuts","শর্টকাট")}">${link("request.html?emergency=1","🚨",t("Emergency","জরুরি"),"sos")}${link("request.html","🩸",t("Request blood","রক্ত চাই"))}${p?link("card.html","🪪",t("Donor ID","দাতা আইডি")):link("donor.html","❤️",t("Donate","রক্তদান"))}</nav>`}

function head(group,title,sub){return `<div class="head"><span class="grp">${esc(group)}</span><div><h3>${esc(title)}</h3><p class="sub">${sub}</p></div></div>`}
function notes(x){return (x?.patient?`<p>${t("Patient","রোগী")}: ${esc(x.patient)}</p>`:"")+(x?.note?`<p>${esc(x.note)}</p>`:"")}
const priority=x=>x&&x.priority!=="normal"?tag(x.priority,L(PR[x.priority])):"";

function incoming(r){const id=r.request_id,x=D.extras[id],mine=D.track.find(v=>v.request_id===id&&v.mine),a=r.my_response;
 let h=`<article class="box ${a==="pending"?"wait":""} ${a==="declined"?"old":prio(x)}">`+head(r.abo+r.rh,r.hospital,`${esc(r.area)} · ${r.distance_km} km`)+
 `<div class="tags">${priority(x)}${a==="accepted"?tag("ok",t("You accepted","আপনি রাজি")):a==="declined"?tag("off",t("You declined","আপনি না বলেছেন")):""}</div>
 ${a==="declined"?"":due(r.needed_by)}<p class="sub">${r.units} ${t(+r.units===1?"unit":"units","ব্যাগ")}</p>`+notes(x);
 if(a==="pending")h+=`<p class="sub">${t("Accepting shares your name and phone with the requester.","রাজি হলে আপনার নাম ও ফোন অনুরোধকারী দেখবেন।")}</p><div class="row">${B("yes",id,t("I can donate","আমি দিতে পারব"))}${B("no",id,t("I can't","পারব না"),"alt")}</div>`;
 if(a==="accepted"){
  if(r.co?.my_role&&!r.co.closed)h+=`<p><b>${r.co.my_role==="backup"?t("You are a backup donor. Wait for a call before travelling.","আপনি বিকল্প দাতা। ফোন পাওয়ার পর রওনা দিন।"):t("You are a confirmed donor.","আপনি নিশ্চিত দাতা।")}</b></p>`;
  if(mine){if(r.co?.my_role!=="backup")h+=steps([t("Accepted","রাজি"),t("On the way","পথে"),t("Arrived","পৌঁছেছেন")],mine.progress==="arrived"?3:mine.progress?2:1);h+=`<div class="row">${!mine.progress&&r.co?.my_role!=="backup"?B("on_way",id,t("I'm on my way","আমি আসছি")):""}${mine.progress!=="arrived"&&r.co?.my_role!=="backup"?B("arrived",id,t("I have arrived","আমি পৌঁছেছি"),mine.progress?"":"alt"):""}</div>`}}
 const trip=a==="accepted"&&D.trips.find(v=>v.request_id===id&&v.mine);
 if(trip)h+=`<div class="row">${B("share",id,t("Share my location once","আমার অবস্থান একবার পাঠান"),"alt")}${trip.d_lat?B("stop",id,t("Stop sharing","শেয়ার বন্ধ"),"alt"):""}</div>`;
 if(a!=="declined")h+=`<a class="btn line wide" target="_blank" rel="noopener" href="${r.map}">${t("Get directions","দিকনির্দেশনা")}</a>`;
 return h+more("i"+id,t("More options","আরও"),`<div class="row">${a==="accepted"?B("no",id,t("Withdraw","সরে যান"),"alt"):""}${B("report",id,t("Report","রিপোর্ট"),"alt")}</div>`)+`</article>`}

function own(r){const x=D.extras[r.id],s=r.s,c=r.co;
 let h=`<article class="box ${r.confirm?"wait":""} ${r.active||r.confirm?prio(x):"old"}">`+head(r.abo+r.rh,r.hospital,`${esc(r.area)} · ${r.units} ${t("units","ব্যাগ")}`)+
 `<div class="tags">${tag(r.state==="accepted"||r.state==="fulfilled"?"ok":r.active?"urgent":"off",L(ST[r.state]))}${r.active?priority(x):""}</div>
 ${r.active?due(r.needed_by):`<p class="sub">${t("Needed by","প্রয়োজন")} ${when(r.needed_by)}</p>`}`;
 if(r.active||r.confirm){const ac=s?.accepted||[],ppl=c?.people||[],went=ppl.filter(p=>p.progress);
  h+=steps([t("Sent","পাঠানো"),t("Accepted","রাজি"),t("On the way","পথে"),t("Arrived","পৌঁছেছেন"),t("Received","পেয়েছেন")],ac.some(d=>d.donated)?5:went.some(p=>p.progress==="arrived")?4:went.length?3:ac.length?2:1)}
 if(c)h+=`<div class="stats"><div><b>${c.contacted}</b>${t("Contacted","যোগাযোগ")}</div><div><b>${c.confirmed}/${c.units}</b>${t("Confirmed","নিশ্চিত")}</div><div><b>${c.backup}/${c.backups_wanted}</b>${t("Backup","বিকল্প")}</div></div>`+`<div class="bar" aria-hidden="true"><i style="width:${Math.min(100,c.confirmed/(c.units||1)*100)}%"></i></div>`+(!c.closed&&c.confirmed>=c.units?`<p>${c.backup>=c.backups_wanted?t("Donors and backups are ready. New alerts are paused.","দাতা ও বিকল্প দাতা প্রস্তুত। নতুন বার্তা বন্ধ।"):t("Enough donors confirmed. Still looking for backup donors.","যথেষ্ট দাতা নিশ্চিত। বিকল্প দাতা খোঁজা হচ্ছে।")}</p>`:"");
 const order=(c?.people||[]).map(p=>p.id),waiting=(c?.people||[]).filter(p=>p.role==="backup").map(p=>p.id);
 [...(s?.accepted||[])].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id)).forEach(d=>{const p=(c?.people||[]).find(p=>p.id===d.id);
  h+=`<div class="person"><b>${esc(d.name)}</b> · ${d.distance_km} km<p class="sub">${p?(p.role==="backup"?t("Backup","বিকল্প")+" "+(waiting.indexOf(d.id)+1):t("Confirmed","নিশ্চিত"))+(p.progress?" · "+L(EV[p.progress]):"")+" · ":""}${t("Past donations","আগের রক্তদান")}: ${d.count}</p><div class="row">${d.phone?`<a class="btn" href="tel:${esc(d.phone)}">${t("Call","কল")} ${esc(d.phone)}</a>`:`<span class="sub">🔒 ${t("Number hidden after donation","রক্তদানের পর নম্বর গোপন")}</span>`}${d.donated||d.waiting?"":B("done",r.id,t("Blood received","রক্ত পেয়েছি"),"alt",`data-d="${esc(d.id)}"`)}</div>${d.donated?`<p>${t("Donation received ✓","রক্ত পাওয়া গেছে ✓")}</p>`:d.waiting?`<p>${t("Waiting for the donor to confirm.","দাতার নিশ্চিতকরণের অপেক্ষায়।")}</p>`:""}</div>`});
 D.trips.filter(v=>v.request_id===r.id&&!v.mine&&v.d_lat).forEach(v=>h+=`<a class="btn line wide" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${+v.d_lat},${+v.d_lng}">${t("Donor's shared location","দাতার পাঠানো অবস্থান")}</a>`);
 if(s?.accepted?.length)h+=`<p class="sub">${t("Blood will be tested at the hospital.","হাসপাতালে রক্ত পরীক্ষা করা হবে।")}</p>`;
 if(r.active){h+=B("radar",r.id,t("📍 See donors on the map","📍 ম্যাপে দাতা দেখুন"),"alt wide")+`<div class="row">${B("more",r.id,t("Notify more donors","আরও দাতাকে জানান"))}${c&&!(c.events||[]).some(e=>e.event==="hospital_contacted")?B("hospital",r.id,t("I called the hospital","হাসপাতালে জানিয়েছি"),"alt"):""}</div>`;
  h+=more("s"+r.id,t("Share request","শেয়ার করুন"),`<div class="row">${share(r).replace("<br>","")}</div>`);
  const opts=Object.keys(PR).map(k=>`<option value="${k}" ${k===(x?.priority||r.priority)?"selected":""}>${L(PR[k])}</option>`).join("");
  h+=more("e"+r.id,t("Edit or close","সম্পাদনা বা বন্ধ"),`<label>${t("Priority","অগ্রাধিকার")}<select name="priority">${opts}</select></label><label>${t("Units","ব্যাগ")}<input name="units" type="number" inputmode="numeric" min="1" max="10" value="${r.units}"></label><label>${t("Backup donors","বিকল্প দাতা")}<select name="backups">${[0,1,2,3].map(n=>`<option ${n===r.backups?"selected":""}>${n}</option>`).join("")}</select></label><label>${t("New needed-by time (optional)","নতুন সময় (ঐচ্ছিক)")}<input name="when" type="datetime-local"></label><div class="row">${B("save",r.id,t("Save","সংরক্ষণ"))}${B("full",r.id,t("Mark fulfilled","পূরণ হয়েছে"),"alt")}${B("cancel",r.id,t("Cancel request","বাতিল করুন"),"alt")}</div>`)}
 return h+more("d"+r.id,t("Details and timeline","বিবরণ ও টাইমলাইন"),`<p class="sub">ID ${r.id.slice(0,8)} · ${t("Created","তৈরি")} ${when(r.created_at)}</p>${s?`<p>${t("Notified","জানানো হয়েছে")}: ${s.notified} · ${t("Responses","সাড়া")}: ${s.responses}</p>`:""}${notes(x)}<div data-load="${r.id}"></div>${B("report",r.id,t("Report a problem","সমস্যা জানান"),"alt wide")}`)+`</article>`}

// Address, timeline and "did not work out" load only when Details is opened
async function details(el){const id=el.dataset.load;el.removeAttribute("data-load");
 const [d,c]=await Promise.all([soft(db.rpc("request_detail",{rid:id})),soft(db.rpc("coordination",{rid:id}))]);
 const ev=c?.events||d?.events||[];if(c?.expired_at)ev.push({event:"closed",at:c.expired_at});
 el.innerHTML=(d?.address?`<p>${esc(d.address)}</p>`:"")+(ev.length?`<ol>${ev.map(e=>`<li>${EV[e.event]?L(EV[e.event]):esc(e.event)}${e.n?` (${e.n})`:""}<small>${when(e.at)}</small></li>`).join("")}</ol>`:"")+
  (d?.accepted||[]).map(p=>B("fail",id,t("Did not work out with ","যোগাযোগ ব্যর্থ: ")+esc(p.name),"alt wide",`data-d="${esc(p.id)}"`)).join("")}

function settings(){const R=D.roles,acts={report:[["dismiss","Dismiss"],["block_requester","Block requester"]],donor:[["verify","Verify"],["block","Block"]],org:[["approve","Approve"],["block","Block"]],blocked:[["unblock","Unblock"]]};
 let h=(R.org?`<p><b>${esc(R.org.name)}</b>: ${R.org.approved?t("Verified organisation","যাচাইকৃত প্রতিষ্ঠান"):t("Waiting for approval","অনুমোদনের অপেক্ষায়")}</p>`:`<button type="button" class="alt wide" data-a="apply">${t("Register a hospital or blood bank","হাসপাতাল বা ব্লাড ব্যাংক নিবন্ধন")}</button>`);
 if(R.admin)h+=`<h2>Admin</h2>`+(D.admin.map(x=>`<div class="person"><b>${esc(x.kind)}</b>: ${esc(x.label)}<div class="row">${(acts[x.kind]||[]).map(a=>B("adm",x.id,a[1],"alt",`data-d="${a[0]}"`)).join("")}</div></div>`).join("")||"<p>Nothing to review.</p>");
 return more("settings",R.admin?t("Organisation and admin","প্রতিষ্ঠান ও অ্যাডমিন"):t("For hospitals and blood banks","হাসপাতাল ও ব্লাড ব্যাংকের জন্য"),h)}

function draw(){if(!D)return;
 const rank=r=>r.my_response==="pending"?0:r.my_response==="accepted"?1:2;
 const forMe=[...D.inc].sort((a,b)=>rank(a)-rank(b)||RANK[D.extras[a.request_id]?.priority||"normal"]-RANK[D.extras[b.request_id]?.priority||"normal"]);
 const live=D.own.filter(r=>r.active||r.confirm),past=D.own.filter(r=>!r.active&&!r.confirm);
 const waiting=D.inc.filter(r=>r.my_response==="pending").length,toConfirm=D.own.filter(r=>r.confirm).length;
 if(!tab)tab=waiting?"me":live.length?"mine":D.inc.length?"me":"mine";
 const seg=[["mine",t("My requests","আমার অনুরোধ"),live.length],["me",t("For me","আমার জন্য"),waiting],["past",t("History","ইতিহাস"),0]];
 let body;
 if(tab==="mine")body=live.map(own).join("")||empty(t("You have no active requests.","কোনো চলমান অনুরোধ নেই।"),"request.html",t("Request blood","রক্ত চাই"));
 else if(tab==="me")body=forMe.map(incoming).join("")||empty(t("No one needs your help right now.","এখন কোনো অনুরোধ নেই।"),null,null,"🤝");
 else{body=(D.hist.length?`<h2>${t("Your donations","আপনার রক্তদান")} (${D.hist.length})</h2>`+D.hist.map((x,i)=>`<div class="box given"><h3>${esc(x.hospital)}</h3><p class="sub">${new Date(x.created_at).toLocaleDateString(bn?"bn-BD":"en-GB")}</p>${D.profile?B("cert",i,t("Download certificate","সার্টিফিকেট ডাউনলোড"),"alt wide"):""}</div>`).join(""):"")+
   (past.length?`<h2>${t("Past requests","আগের অনুরোধ")}</h2>`+past.map(own).join(""):"")||empty(t("Nothing here yet.","এখনও কিছু নেই।"),null,null,"🕘");}
 if(D.more&&tab!=="me")body+=`<button type="button" class="alt wide" data-a="older">${t("Load older requests","আরও পুরোনো অনুরোধ")}</button>`;
 const asks=D.claims.map(c=>`<div class="box wait"><h3>${esc(c.hospital)}</h3><p>${t("The requester says you gave blood. Is that right?","অনুরোধকারী জানিয়েছেন আপনি রক্ত দিয়েছেন। ঠিক কি?")}</p><div class="row">${B("gave",c.request_id,t("Yes, I donated","হ্যাঁ, দিয়েছি"))}${B("notgave",c.request_id,t("No","না"),"alt")}</div></div>`).join("");
 const fresh=`<div class="fresh"><span>${t("Updated","হালনাগাদ")} ${new Date(loaded).toLocaleTimeString(bn?"bn-BD":"en-BD",{hour:"numeric",minute:"2-digit"})}</span><button type="button" class="alt" data-a="reload">↻ ${t("Refresh","রিফ্রেশ")}</button></div>`;
 root.innerHTML=top()+asks+(toConfirm&&tab!=="mine"?`<button type="button" class="wide" data-a="tab" data-id="mine" style="margin:0 0 8px">${t("Confirm a donation you received","পাওয়া রক্তদান নিশ্চিত করুন")}</button>`:"")+
  `<div class="seg" role="tablist">${seg.map(([k,l,n])=>`<button type="button" role="tab" aria-selected="${k===tab}" data-a="tab" data-id="${k}">${l}${n?`<i>${n}</i>`:""}</button>`).join("")}</div>${fresh}${body}${settings()}`;dirty=false;
 root.querySelectorAll("details[open] [data-load]").forEach(details)}

async function render(force){const n=++seq,uid=user?.id;
 if(!uid){D=null;tab="";size=PAGE;open.clear();root.innerHTML=empty(t("Sign in to see your requests and alerts.","অনুরোধ দেখতে লগইন করুন।"),"account.html",t("Sign in","লগইন"));return}
 if(!D)root.innerHTML='<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
 try{const data=await fetchAll(uid);if(n!==seq)return;D=data;loaded=Date.now();
  // Don't wipe a form while the person is typing in it
  if(!force&&root.contains(document.activeElement)&&document.activeElement.matches("input:not([type=checkbox]),select"))return;
  draw();focusAsked()}catch(x){if(n!==seq)return;say(x.message);if(!D)root.innerHTML=`<div class="box empty">${t("Could not load. Check your connection.","লোড হয়নি। ইন্টারনেট দেখুন।")}<button type="button" class="wide" data-a="reload">${t("Try again","আবার চেষ্টা")}</button></div>`}}

// opened from an alert: go straight to that request
let asked=new URLSearchParams(location.search).get("r");
function focusAsked(){if(!asked||!D)return;const mine=D.own.some(r=>r.id===asked),forMe=D.inc.some(r=>r.request_id===asked);
 if(!mine&&!forMe)return;tab=mine?"mine":"me";draw();const card=root.querySelector(`[data-id="${CSS.escape(asked)}"]`)?.closest("article");asked=null;card?.scrollIntoView({block:"center"});card?.classList.add("wait")}
root.addEventListener("toggle",e=>{const d=e.target,k=d.dataset?.k;if(!k)return;d.open?open.add(k):open.delete(k);if(d.open)d.querySelectorAll("[data-load]").forEach(details)},true);
root.addEventListener("change",async e=>{if(e.target.id!=="avail")return;const on=e.target.checked;const {error}=await (on?db.rpc("pause_until",{d:null}):db.from("donor_profiles").update({available:false}).eq("user_id",user.id));
 if(error){e.target.checked=!on;return say(error.message)}D.profile.available=on;if(on)D.profile.resume_on=null;say(t("Saved.","সংরক্ষিত।"))});
root.addEventListener("click",async e=>{const el=e.target.closest("[data-a]");if(!el)return;const {a,id,d}=el.dataset;
 if(a==="tab"){tab=id;return draw()}
 if(a==="go"){tab=id;draw();return root.querySelector(".seg")?.scrollIntoView({behavior:"smooth",block:"start"})}
 if(a==="older"){size+=PAGE;el.disabled=true;return render(true)}
 if(a==="reload")return render(true);
 if(a==="cert")return certificate(D.profile.display_name,D.hist[id]);
 let q,msg;
 if(a==="stop")q=()=>db.rpc("share_location",{rid:id,p_lat:null,p_lng:null});
 if(a==="share")return navigator.geolocation.getCurrentPosition(async g=>{const {error}=await db.rpc("share_location",{rid:id,p_lat:g.coords.latitude,p_lng:g.coords.longitude});say(error?error.message:t("Location sent.","অবস্থান পাঠানো হয়েছে।"));render(true)},()=>say(t("Location not allowed.","অবস্থানের অনুমতি নেই।")),{enableHighAccuracy:true});
 if(a==="yes"||a==="no")q=()=>db.rpc("respond_to_request",{rid:id,accept:a==="yes"});
 if(a==="on_way"||a==="arrived")q=()=>db.rpc("set_progress",{rid:id,step:a});
 if(a==="done"){if(!confirm(t("Confirm that this donor gave blood?","এই দাতা রক্ত দিয়েছেন?")))return;q=()=>db.rpc("confirm_donation",{rid:id,p_donor:d});msg=t("Sent. It counts once the donor confirms.","পাঠানো হয়েছে। দাতা নিশ্চিত করলে গণনা হবে।")}
 if(a==="gave"||a==="notgave"){q=()=>db.rpc("donor_confirm_donation",{rid:id,ok:a==="gave"});msg=a==="gave"?t("Thank you. Donation recorded.","ধন্যবাদ। রক্তদান সংরক্ষিত।"):t("Saved.","সংরক্ষিত।")}
 if(a==="radar")return window.openRadar?.(id);
 if(a==="more")q=()=>db.rpc("notify_more",{rid:id});
 if(a==="hospital")q=()=>db.rpc("hospital_contacted",{rid:id});
 if(a==="cancel"){if(!confirm(t("Cancel this request?","অনুরোধটি বাতিল করবেন?")))return;q=()=>db.rpc("cancel_request",{rid:id})}
 if(a==="full"){if(!confirm(t("Close this request as fulfilled?","অনুরোধটি পূরণ হয়েছে?")))return;q=()=>db.rpc("update_request",{rid:id,p_fulfilled:true});msg=t("Saved.","সংরক্ষিত।")}
 if(a==="save"){const f=el.closest(".in"),v=n=>f.querySelector(`[name=${n}]`).value;
  const n=+v("backups");q=async()=>{const u=await db.rpc("update_request",{rid:id,p_priority:v("priority"),p_units:+v("units"),p_needed_by:v("when")?new Date(v("when")).toISOString():null});return u.error?u:db.rpc("set_backups",{rid:id,n})};msg=t("Saved.","সংরক্ষিত।")}
 if(a==="fail"){if(!confirm(el.textContent+"?"))return;q=()=>db.rpc("fail_coordination",{rid:id,p_donor:d})}
 if(a==="report"){const why=prompt(t("What is wrong? (at least 5 characters)","কী সমস্যা? (কমপক্ষে ৫ অক্ষর)"));if(!why)return;q=()=>db.rpc("report_request",{rid:id,why});msg=t("Report sent.","রিপোর্ট পাঠানো হয়েছে।")}
 if(a==="apply"){const name=prompt(t("Organisation name","প্রতিষ্ঠানের নাম"));if(!name)return;q=()=>db.rpc("apply_org",{p_name:name})}
 if(a==="adm"){if(d.startsWith("block")&&!confirm("Block this user?"))return;q=()=>db.rpc("admin_act",{act:d,target:id})}
 if(!q)return;el.disabled=true;
 const {data,error}=await q();if(error){el.disabled=false;return say(error.message)}
 if(a==="more")msg=data+t(" more donors notified in the app."," জন দাতাকে জানানো হয়েছে।");
 if(msg)say(msg);document.activeElement?.blur();render(true)});

// Keep the countdowns current, and reload when the person comes back to the page
root.addEventListener("input",e=>{if(e.target.closest(".in"))dirty=true});
setInterval(()=>root.querySelectorAll("[data-due]").forEach(b=>{b.textContent=left(b.dataset.due);b.parentElement.classList.toggle("hot",soon(b.dataset.due))}),3e4);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&D&&!dirty&&Date.now()-loaded>6e4)render()});

// app.js calls load() on new notifications and language change
load=()=>render();
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{user=s?.user||null;render()},0));
})();
