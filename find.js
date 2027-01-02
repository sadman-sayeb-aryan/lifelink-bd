// Find blood on one screen: blood group, hospital, phone. Donors show on the map before sending.
(()=>{const f=document.getElementById("fReq");if(!f)return;
const T=(e,b)=>bn?b:e,el=(tag,props)=>Object.assign(document.createElement(tag),props),E=f.elements,KEY="findDraft";
const tx=(tag,en,b,props={})=>{const x=el(tag,{textContent:T(en,b),...props});x.dataset.en=en;x.dataset.bn=b;return x};
document.head.append(el("style",{textContent:`#fReq{display:block}#fReq>*{margin-bottom:12px}#fReq input:not([type=checkbox]),#fReq select{width:100%;box-sizing:border-box}
.qh{display:block;font-weight:800;margin:4px 0 8px}.bg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.bg button{min-width:0;min-height:52px;margin:0;padding:0;font-size:18px;font-weight:800;background:var(--card,#fff);color:inherit;border:2px solid #C6282833;border-radius:14px;box-shadow:none}.bg button[aria-pressed=true]{background:#C3142D;border-color:#C3142D;color:#fff}
.dkm{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.dkm button{flex:1;width:auto;min-width:0;min-height:44px;margin:0;padding:0 4px;white-space:nowrap}#fReq label:has(#xr){display:none}.dnote{margin:8px 0 0;font-weight:700}
.maplibregl-map button.dmark{display:grid;place-items:center;width:36px;min-width:36px;height:36px;min-height:36px;margin:0;padding:0;border-radius:99px;border:3px solid #fff;background:#168653;color:#fff;font:800 14px/1 inherit;box-shadow:0 3px 10px #0006;cursor:pointer}
.defs{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#C6282814;border-radius:14px;padding:10px 14px;font-size:14px;font-weight:600}.defs button{width:auto;margin:0;flex:none}
.more{display:grid;gap:12px;margin-top:10px}.more[hidden]{display:none}.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button{width:auto;margin:0}
#fReq .send{width:100%;min-height:58px;font-size:18px;font-weight:800;background:#B3001B;color:#fff;border-radius:14px}#fReq .again{width:100%;margin:8px 0 0}.again[hidden]{display:none}
.stp{display:grid;gap:12px}.stp[hidden]{display:none}.stp>*{margin:0}.steps{display:grid;grid-template-columns:1fr 1fr;gap:8px}.steps button{width:auto;margin:0;min-height:44px;padding:6px;font-size:14px}#fReq #map{height:230px!important}.main+aside,#fReq~aside{display:none}.picked{display:flex;justify-content:space-between;gap:10px;align-items:center;border:1px solid #C6282855;border-radius:14px;padding:10px 14px}.picked button{width:auto;margin:0;flex:none}.sos{width:100%;min-height:46px;font-size:15px;font-weight:800;background:#b3001b;color:#fff;border:0;border-radius:14px;margin:0 0 8px}.note{border:1px solid #C6282855;border-left:6px solid #C62828;border-radius:12px;padding:12px}`}));
const box=n=>E[n].closest("label"),mapWrap=document.getElementById("map").parentNode,submit=f.querySelector("button:not([type=button])"),submitWrap=submit.parentNode;

// 1. blood group: eight big buttons; nothing is chosen for the person
E.group.prepend(new Option("",""));E.group.value="";E.group.required=true;
const grid=el("div",{className:"bg"}),groupBox=el("div");grid.setAttribute("role","group");
for(const g of G){const b=el("button",{type:"button",textContent:g});b.onclick=()=>{E.group.value=g;changed()};grid.append(b)}
const gsel=box("group");gsel.style.cssText="position:absolute;opacity:0;pointer-events:none;height:1px;overflow:hidden";
groupBox.append(tx("span","Blood group needed","যে রক্তের গ্রুপ দরকার",{className:"qh"}),grid,gsel);
const paintGroup=()=>[...grid.children].forEach(b=>b.setAttribute("aria-pressed",b.textContent===E.group.value));

// 2. hospital and map, with matching donors around it
const hospHead=tx("span","Hospital","হাসপাতাল",{className:"qh"});
const dnote=el("p",{className:"dnote"}),dkm=el("div",{className:"dkm"});dnote.setAttribute("role","status");
for(const k of[3,5,10,15]){const b=el("button",{type:"button",textContent:k+" km"});b.dataset.km=k;b.onclick=()=>{const x=document.getElementById("xr");if(x){x.value=k;x.onchange?.()}km=k;changed();donors(true)};dkm.append(b)}
let km=15;const paintKm=()=>{const x=document.getElementById("xr");if(x)km=+x.value;[...dkm.children].forEach(b=>{b.className=+b.dataset.km===km?"":"alt";b.setAttribute("aria-pressed",+b.dataset.km===km)})};
mapWrap.append(dnote,dkm);

// 3. phone
const phone=el("input",{name:"myphone",type:"tel",inputMode:"tel",autocomplete:"tel",maxLength:17,placeholder:"01XXXXXXXXX",required:true}),phoneBox=el("label");
phoneBox.append(tx("span","Your mobile number","আপনার মোবাইল নম্বর",{className:"qh"}),phone);
const clean=v=>String(v||"").replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s-]/g,"").replace(/^\+?88(?=01)/,"");
let savedPhone="";
window.savePhone=async()=>{const p=clean(phone.value);if(!/^01[3-9]\d{8}$/.test(p))throw new Error(T("Enter a mobile number like 01712345678.","01712345678-এর মতো মোবাইল নম্বর দিন।"));
 if(p!==savedPhone){const {error}=await db.from("contacts").upsert({user_id:user.id,phone:p});if(error)throw error;savedPhone=p}hasPhone=true};

// everything else is filled in, and tucked under More options
const local=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16),soon=()=>local(new Date(Date.now()+3*36e5));
const more=el("div",{className:"more",hidden:true}),defs=el("div",{className:"defs"}),defText=el("span"),toggle=tx("button","More options","আরও অপশন",{type:"button",className:"alt"}),extra=el("div");
toggle.setAttribute("aria-expanded","false");
const openMore=on=>{more.hidden=!on;toggle.setAttribute("aria-expanded",on)};toggle.onclick=()=>openMore(more.hidden);
defs.append(defText,toggle);extra.append(defs,more);
const chips=el("div",{className:"chips"});
for(const[en,b,h]of[["Now","এখনই",.5],["In 3 hours","৩ ঘণ্টায়",3],["In 12 hours","১২ ঘণ্টায়",12],["Tomorrow","আগামীকাল",24]]){const c=tx("button",en,b,{type:"button",className:"alt"});c.onclick=()=>{E.when.value=local(new Date(Date.now()+h*36e5));changed()};chips.append(c)}
const top=[box("hospital"),box("other")];const hl=top[0].firstChild;if(hl?.nodeType===3){const t=el("span",{className:"qh",textContent:T("Hospital","হাসপাতাল")});t.dataset.en="Hospital";t.dataset.bn="হাসপাতাল";hl.replaceWith(t)}
const tail=[...f.children].filter(c=>c!==submitWrap&&c!==mapWrap&&!top.includes(c)&&c!==gsel&&c!==box("component")&&c!==box("units")&&c!==box("backups")&&c!==box("place")&&c!==box("when"));
more.append(box("component"),box("units"),box("backups"),chips,box("when"),box("place"),...tail);
const ok=el("input",{type:"checkbox",required:true,name:"checked"}),okl=el("label",{className:"check"});okl.append(ok,tx("span"," I confirmed the blood group with the hospital"," হাসপাতাল থেকে রক্তের গ্রুপ নিশ্চিত করেছি"));
submit.className="send";submit.textContent=T("Find blood now","এখনই রক্ত খুঁজুন");submit.dataset.en="Find blood now";submit.dataset.bn="এখনই রক্ত খুঁজুন";
const again=tx("button","↻ Use my last request again","↻ আগের অনুরোধটি আবার ব্যবহার করুন",{type:"button",className:"alt again",hidden:true});
submitWrap.append(tx("p","Your number is shown only to donors who accept.","শুধু রাজি হওয়া দাতারাই আপনার নম্বর দেখবেন।",{className:"sub"}));
// two short steps: what is needed and where, then who to call and send
const one=el("div",{className:"stp"}),two=el("div",{className:"stp",hidden:true}),bar=el("div",{className:"steps"}),picked=el("div",{className:"picked"}),pickedText=el("b"),change=tx("button","Change","বদলান",{type:"button",className:"alt"});
const tabs=[tx("button","1. Blood and hospital","১. রক্ত ও হাসপাতাল",{type:"button"}),tx("button","2. Confirm and send","২. নিশ্চিত করে পাঠান",{type:"button"})];bar.append(...tabs);
const next=tx("button","Continue","পরবর্তী",{type:"button",className:"send"});
let step=1;
function missing(){if(!E.group.value)return T("Choose the blood group.","রক্তের গ্রুপ বাছুন।");if(!E.hospital.value||(E.hospital.value==="other"&&!E.other.value.trim()))return T("Choose the hospital.","হাসপাতাল বাছুন।");return ""}
function go(n,quiet){if(n===2){const m=missing();if(m){if(!quiet)say(m);n=1}}
 step=n;one.hidden=n!==1;two.hidden=n!==2;tabs.forEach((b,i)=>{b.className=i===n-1?"":"alt";b.setAttribute("aria-current",i===n-1?"step":"false")});
 pickedText.textContent=`${E.group.value} · ${E.hospital.value==="other"?E.other.value:E.hospital.value}`;
 if(n===1)setTimeout(()=>window.fmap?.resize())}
const move=n=>{go(n);bar.scrollIntoView({behavior:"smooth",block:"start"})};
tabs[0].onclick=change.onclick=()=>move(1);tabs[1].onclick=next.onclick=()=>move(2);
picked.append(pickedText,change);
one.append(again,groupBox,...top,mapWrap,next);
two.append(picked,phoneBox,extra,okl,submitWrap);
f.append(bar,one,two);go(1,true);
f.addEventListener("keydown",e=>{if(e.key==="Enter"&&step===1&&e.target.tagName==="INPUT"&&e.target.id!=="psq"){e.preventDefault();move(2)}});
// a problem in a hidden field opens the step and section that holds it
f.addEventListener("invalid",e=>{if(two.contains(e.target)&&missing())return;go(one.contains(e.target)?1:2,true);if(more.contains(e.target))openMore(true)},true);

function summary(){const prio=document.getElementById("xp");
 defText.textContent=`${E.component.selectedOptions[0].text} · ${E.units.value} ${T("bag(s)","ব্যাগ")} · ${E.backups.value} ${T("backup donor(s)","জন বিকল্প")} · ${E.when.value?new Date(E.when.value).toLocaleString(bn?"bn-BD":"en-BD",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}):T("choose a time","সময় দিন")}${prio?` · ${prio.selectedOptions[0].text}`:""}`}

// donors on the map, one marker for each area (approximate, no names)
let marks=[],seq=0,wait,signed=false;
const clear=()=>{marks.forEach(m=>m.remove());marks=[]};
function ring(map,at){const draw=()=>{const data=window.radarCircle(at[0],at[1],km);if(map.getSource("qring"))return map.getSource("qring").setData(data);
  map.addSource("qring",{type:"geojson",data});map.addLayer({id:"qring-fill",type:"fill",source:"qring",paint:{"fill-color":"#C81932","fill-opacity":.08}});map.addLayer({id:"qring-line",type:"line",source:"qring",paint:{"line-color":"#C81932","line-width":2,"line-dasharray":[2,2]}})};
 if(!window.radarCircle)return;try{map.isStyleLoaded()?draw():map.once("idle",draw)}catch{}}
async function donors(fit){if(!db)return;const mine=++seq;paintKm();
 if(!signed){clear();dnote.textContent=T("Sign in to see matching donors on the map.","ম্যাপে উপযুক্ত দাতা দেখতে লগইন করুন।");return}
 if(!E.group.value||!E.hospital.value){clear();dnote.textContent=T("Choose a blood group and hospital to see donors on the map.","ম্যাপে দাতা দেখতে রক্তের গ্রুপ ও হাসপাতাল বাছুন।");return}
 const p=P[E.place.value],at=window.pin||[p[2],p[3]],g=E.group.value;
 if(!hasPhone){clear();const b=el("button",{type:"button",className:"alt",textContent:T("Save my number and show donors","নম্বর সংরক্ষণ করে দাতা দেখুন")});b.onclick=async()=>{try{await window.savePhone();donors(true)}catch(x){say(x.message)}};
  dnote.textContent=T("To see donors before sending, save the mobile number you enter below. ","পাঠানোর আগে দাতা দেখতে নিচে দেওয়া মোবাইল নম্বর সংরক্ষণ করুন। ");dnote.append(b);return}
 const {data,error}=await db.rpc("donor_map",{p_abo:g.slice(0,-1),p_rh:g.slice(-1),p_component:E.component.value,p_lat:at[0],p_lng:at[1],p_km:km});
 if(mine!==seq)return;clear();if(error){dnote.textContent="";return}
 const total=data.reduce((n,a)=>n+a.n,0),map=window.fmap;
 dnote.textContent=total?T(`${total} matching donor(s) within ${km} km`,`${km} কিমির মধ্যে ${total} জন উপযুক্ত দাতা`)+": "+data.map(a=>`${a.area} (${a.n})`).join(", "):T(`No listed donor within ${km} km. Your request still alerts everyone who matches; also call a blood bank.`,`${km} কিমির মধ্যে তালিকার কোনো দাতা নেই। তবুও অনুরোধ পাঠালে মিলে যাওয়া সবাই বার্তা পাবেন; ব্লাড ব্যাংকেও কল করুন।`);
 if(!map)return;ring(map,at);
 marks=data.map(a=>{const e=el("button",{type:"button",className:"dmark",textContent:a.n});e.setAttribute("aria-label",`${a.area}: ${a.n}`);
  return new maplibregl.Marker({element:e}).setLngLat([+a.lng,+a.lat]).setPopup(new maplibregl.Popup({offset:20,closeButton:false}).setText(`${a.area} · ${a.n} ${T("donor(s), approximate","জন দাতা, আনুমানিক")}`)).addTo(map)});
 if(fit&&window.radarCircle){const b=new maplibregl.LngLatBounds();window.radarCircle(at[0],at[1],km).geometry.coordinates[0].forEach(c=>b.extend(c));map.fitBounds(b,{padding:20,duration:600})}}
// frame the circle only when the search itself changed, never while someone is moving the pin
let framed="";
function later(){clearTimeout(wait);wait=setTimeout(()=>{const key=[E.group.value,E.hospital.value,E.other.value,km,E.component.value].join("|"),fit=!!window.pinned&&key!==framed;if(fit)framed=key;donors(fit)},700)}

// draft (kept 2 hours on this device)
const fields=["group","component","units","backups","hospital","other","place","when"];
function save(){try{localStorage[KEY]=JSON.stringify({at:Date.now(),v:Object.fromEntries(fields.map(n=>[n,E[n].value]))})}catch{}}
function changed(){paintGroup();paintKm();summary();save();later()}
const own=e=>e.target!==ok&&e.target.id!=="psq";
f.addEventListener("input",e=>{if(own(e))changed()});f.addEventListener("change",e=>{if(own(e))changed()});f.addEventListener("pinmoved",()=>setTimeout(later));
function fill(v){E.group.value=v.group||"";E.component.value=v.component||"whole";E.units.value=v.units||1;E.backups.value=v.backups??"2";
 E.hospital.value=v.hospital||"";E.hospital.dispatchEvent(new Event("change"));E.other.value=v.other||"";E.place.value=v.place??0;E.place.dispatchEvent(new Event("change"));E.when.value=v.when&&new Date(v.when)>new Date()?v.when:soon()}
E.when.value=soon();
try{const d=JSON.parse(localStorage[KEY]);if(Date.now()-d.at<72e5){fill(d.v);save();if(d.v.hospital)say(T("Your unsent request was restored. Check the map pin.","আগের অনুরোধটি ফিরিয়ে আনা হয়েছে। ম্যাপ দেখে নিন।"))}}catch{}
const warn=el("p",{className:"note",hidden:true});warn.append(tx("a","Sign in before sending. Your details will be kept.","পাঠাতে লগইন করুন। তথ্য সংরক্ষিত থাকবে।",{href:"account.html"}));
if(db){const rpc=db.rpc.bind(db);db.rpc=(n,a)=>{const q=rpc(n,a);return n!=="create_request"&&n!=="org_post"?q:q.then(r=>{if(!r.error)try{localStorage.removeItem(KEY)}catch{}return r})};
 f.before(warn);
 db.from("hospital_pins").select("*").then(({data})=>window.HP=Object.fromEntries((data||[]).map(x=>[x.name,[x.lat,x.lng]])));
 db.auth.getSession().then(async({data})=>{const u=data.session?.user;signed=!!u;warn.hidden=signed;phone.required=signed;later();if(!u)return;
  const [c,last]=await Promise.all([db.from("contacts").select("phone").eq("user_id",u.id).maybeSingle(),db.from("blood_requests").select("abo,rh,component,units,backups,hospital,area").eq("requester",u.id).order("created_at",{ascending:false}).limit(1).maybeSingle()]);
  if(c.data?.phone){savedPhone=c.data.phone;hasPhone=true;if(!phone.value)phone.value=c.data.phone;later()}
  const r=last.data;if(!r)return;again.hidden=false;
  again.onclick=()=>{const known=[...E.hospital.options].some(o=>o.value===r.hospital&&o.value!=="other"),place=Math.max(0,P.findIndex(p=>p[0]===r.area));
   fill({group:r.abo+r.rh,component:r.component,units:r.units,backups:String(r.backups??2),hospital:known?r.hospital:"other",other:known?"":r.hospital,place,when:soon()});
   const q=document.getElementById("psq");if(q){q.value=r.hospital;q.setCustomValidity("")}ok.checked=false;changed();go(2,true);say(known?T("Filled from your last request. Check it, then send.","আগের অনুরোধ থেকে পূরণ হয়েছে। দেখে পাঠান।"):T("Filled from your last request. Mark the hospital on the map.","আগের অনুরোধ থেকে পূরণ হয়েছে। ম্যাপে হাসপাতাল চিহ্নিত করুন।"));bar.scrollIntoView({behavior:"smooth",block:"start"})}})}
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(()=>{summary();later()}));
// Emergency mode: one tap fills in the urgent choices
const sos=tx("button","🚨 Emergency: I need blood now","🚨 জরুরি: এখনই রক্ত দরকার",{type:"button",className:"sos"}),on=el("p",{className:"note",hidden:true});
on.append(tx("span","Emergency mode is on: Critical, needed within 2 hours, 3 backup donors, 15 km search. Choose the blood group and hospital, then send. In danger, call ","জরুরি মোড চালু: অতি জরুরি, ২ ঘণ্টার মধ্যে, ৩ জন বিকল্প দাতা, ১৫ কিমি খোঁজ। রক্তের গ্রুপ ও হাসপাতাল বেছে পাঠান। বিপদে কল করুন "),el("a",{href:"tel:999",textContent:"999"}));
function emergency(){const x=document.getElementById("xp");if(x)x.value="critical";E.when.value=local(new Date(Date.now()+2*36e5));E.backups.value="3";const r=document.getElementById("xr");if(r){r.value="15";r.onchange?.()}km=15;E.group.value="";on.hidden=false;sos.hidden=true;changed();go(1,true);grid.scrollIntoView({block:"center"})}
sos.onclick=emergency;f.before(sos,on);
const q=new URLSearchParams(location.search);if(q.get("g")&&G.includes(q.get("g"))){E.group.value=q.get("g");if(P[q.get("a")]){E.place.value=q.get("a");E.place.dispatchEvent(new Event("change"))}save()}
paintGroup();paintKm();summary();later();if(q.get("emergency"))emergency()})();
