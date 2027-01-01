// Find blood upgrades: steps, draft, quick times, hospital search, donor count, review.
(()=>{const f=document.getElementById("fReq");if(!f)return;
const T=(e,b)=>bn?b:e,el=(tag,props)=>Object.assign(document.createElement(tag),props),E=f.elements,KEY="findDraft";
const tx=(tag,en,b,props={})=>{const x=el(tag,{textContent:T(en,b),...props});x.dataset.en=en;x.dataset.bn=b;return x};
document.head.append(el("style",{textContent:`#fReq{display:block}.fs{display:grid;gap:12px}.fs[hidden]{display:none}
.fbar{display:flex;gap:6px;margin:12px 0}.fbar span{flex:1;text-align:center;padding:8px 4px;border-bottom:4px solid #C6282833;font-weight:700;font-size:13px}.fbar span.on{border-color:#C62828;color:#C62828}
.chips,.nav{display:flex;flex-wrap:wrap;gap:8px}.chips button{width:auto}.nav{margin-top:18px}.nav button{flex:1 1 0;width:100%}.sum,.note{border:1px solid #C6282855;border-left:6px solid #C62828;border-radius:12px;padding:12px}
#fReq input:not([type=checkbox]),#fReq select{width:100%;box-sizing:border-box}`}));
const steps=[0,1,2].map(()=>el("div",{className:"fs"}));
const box=n=>E[n].closest("label"),first=[box("group"),box("component"),box("units"),box("backups")],second=[box("hospital"),box("other"),box("place"),document.getElementById("map").parentNode];
const rest=[...f.children].filter(c=>!first.includes(c)&&!second.includes(c));
steps[0].append(...first);steps[1].append(...second);steps[2].append(...rest);
const bar=el("div",{className:"fbar"});bar.append(tx("span","1. Blood","১. রক্ত"),tx("span","2. Hospital","২. হাসপাতাল"),tx("span","3. Time & send","৩. সময় ও পাঠান"));
const back=tx("button","Back","পিছনে",{type:"button",className:"alt"}),next=tx("button","Next","পরবর্তী",{type:"button"}),nav=el("div",{className:"nav"});nav.append(back,next);
const bank=tx("a","No donor nearby? See blood banks","কাছে দাতা নেই? ব্লাড ব্যাংক দেখুন",{href:"blood-banks.html",target:"_blank",className:"btn"});f.append(bar,...steps,nav);
// Where the search is measured from: the hospital's pin (default) or an area
const areaSel=el("select",{id:"xsa"}),areaRow=el("label",{hidden:true}),fromBox=el("div",{className:"from"});
areaSel.innerHTML=P.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join("");areaRow.append(tx("span","Search around","যে এলাকার আশেপাশে খুঁজবেন"),areaSel);
let byArea=false;
const hb=tx("button","🏥 From a hospital","🏥 হাসপাতাল থেকে",{type:"button"}),ab=tx("button","📍 From an area","📍 এলাকা থেকে",{type:"button",className:"alt"}),fromRow=el("div",{className:"from-row"});
function from(area){byArea=area;areaRow.hidden=!area;hb.className=area?"alt":"";ab.className=area?"":"alt";hb.setAttribute("aria-pressed",!area);ab.setAttribute("aria-pressed",area)}
hb.onclick=()=>{from(false);changed()};ab.onclick=()=>{if(!byArea)areaSel.value=E.place.value;from(true);changed()};from(false);
fromRow.append(hb,ab);fromBox.append(tx("b","Search for donors","দাতা খোঁজা হবে"),fromRow,areaRow,tx("small","Donors are always told which hospital to go to.","দাতাদের সব সময় হাসপাতালের নাম জানানো হয়।"));
steps[1].append(fromBox);
window.searchAt=()=>byArea?[P[areaSel.value][2],P[areaSel.value][3]]:null;
document.head.append(el("style",{textContent:`.from{display:grid;gap:8px}.from-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.from-row button{width:100%;margin:0}.from label[hidden]{display:none}`}));
// quick times (local time for datetime-local)
const local=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16),chips=el("div",{className:"chips"});
for(const[en,b,h]of[["Now","এখনই",.5],["In 3 hours","৩ ঘণ্টায়",3],["In 12 hours","১২ ঘণ্টায়",12],["Tomorrow","আগামীকাল",24]]){const c=tx("button",en,b,{type:"button",className:"alt"});c.onclick=()=>{E.when.value=local(new Date(Date.now()+h*36e5));changed()};chips.append(c)}
box("when").before(chips);
// review, count, confirm
const sum=el("div",{className:"sum"}),count=el("p",{className:"note",hidden:true}),ok=el("input",{type:"checkbox",required:true,name:"checked"}),okl=el("label",{className:"check"});
okl.append(ok,tx("span"," I confirmed the blood group with the hospital"," হাসপাতাল থেকে রক্তের গ্রুপ নিশ্চিত করেছি"));
const send=f.querySelector("button:not([type=button]):not(.fs button[type])")||steps[2].lastElementChild;
(send.closest(".fs>*")||send).before(sum,count,okl);count.after(bank);
let step=0,seq=0;
function review(){const hosp=E.hospital.value==="other"?E.other.value:E.hospital.value;
 sum.textContent=`${E.group.value} · ${E.component.selectedOptions[0].text} · ${E.units.value} ${T("unit(s)","ব্যাগ")} · ${E.backups.value} ${T("backup donor(s)","জন বিকল্প দাতা")} · ${hosp}, ${E.place.selectedOptions[0].text} · ${E.when.value?new Date(E.when.value).toLocaleString(bn?"bn-BD":"en-BD"):T("time not set","সময় দিন")}${byArea?` · ${T("searching around","খোঁজা হবে")} ${P[areaSel.value][0]}${T(""," এর আশেপাশে")}`:""}`}
async function nearby(){if(!db)return;const mine=++seq;if(!(await db.auth.getSession()).data.session){count.hidden=true;return}const p=P[E.place.value],g=E.group.value,at=window.searchAt()||window.pin||[p[2],p[3]],km=+(document.getElementById("xr")?.value||15);
 const {data,error}=await db.rpc("donor_count",{p_abo:g.slice(0,-1),p_rh:g.slice(-1),p_component:E.component.value,p_lat:at[0],p_lng:at[1],p_km:km});
 if(mine!==seq)return;count.hidden=!!error||data===null;const n=data===0?T("No","কোনো"):data===1?T("Fewer than 5","৫ জনের কম"):data+"+";
 count.textContent=data===0?T("No matching donor found nearby. Also contact the hospital blood bank.","কাছাকাছি দাতা নেই। ব্লাড ব্যাংকেও যোগাযোগ করুন।"):`${n} ${T("matching donors nearby","উপযুক্ত দাতা কাছাকাছি")}`;}
function show(n){step=n;steps.forEach((s,i)=>s.hidden=i!==n);[...bar.children].forEach((s,i)=>s.classList.toggle("on",i===n));back.hidden=!n;next.hidden=n===2;if(n===2){review();nearby()}}
function valid(){return[...steps[step].querySelectorAll("input,select,textarea")].every(x=>x.reportValidity())}
next.onclick=()=>{if(!valid())return;if(step===1&&E.hospital.value==="other"&&!window.pinned)return say(T("Tap the map to mark the hospital.","ম্যাপে হাসপাতাল চিহ্নিত করুন।"));show(step+1)};
back.onclick=()=>show(step-1);
f.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT"&&step<2){e.preventDefault();next.click()}});
// draft (kept 2 hours on this device)
const fields=["group","component","units","backups","hospital","other","place","when"];
function save(){try{localStorage[KEY]=JSON.stringify({at:Date.now(),v:Object.fromEntries(fields.map(n=>[n,E[n].value]))})}catch{}}
function changed(){save();if(step===2){review();nearby()}}
f.addEventListener("input",e=>{if(e.target!==ok&&e.target.id!=="psq")changed()});f.addEventListener("change",e=>{if(e.target!==ok&&e.target.id!=="psq")changed()});
try{const d=JSON.parse(localStorage[KEY]);if(Date.now()-d.at<72e5){E.group.value=d.v.group;E.component.value=d.v.component;E.units.value=d.v.units;E.backups.value=d.v.backups??"2";
 E.hospital.value=d.v.hospital;E.hospital.dispatchEvent(new Event("change"));E.other.value=d.v.other;E.place.value=d.v.place;E.place.dispatchEvent(new Event("change"));E.when.value=d.v.when;save();
 say(T("Your unsent request was restored. Check the map pin.","আগের অনুরোধটি ফিরিয়ে আনা হয়েছে। ম্যাপ দেখে নিন।"))}}catch{}
if(db){const rpc=db.rpc.bind(db);db.rpc=(n,a)=>{const q=rpc(n,a);return n!=="create_request"&&n!=="org_post"?q:q.then(r=>{if(!r.error)try{localStorage.removeItem(KEY)}catch{}return r})};
 const warn=el("p",{className:"note",hidden:true});warn.append(tx("a","Sign in before sending. Your details will be kept.","পাঠাতে লগইন করুন। তথ্য সংরক্ষিত থাকবে।",{href:"account.html"}));bar.before(warn);
 db.auth.getSession().then(({data})=>warn.hidden=!!data.session);
 db.from("hospital_pins").select("*").then(({data})=>window.HP=Object.fromEntries((data||[]).map(x=>[x.name,[x.lat,x.lng]])))}
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(()=>{if(step===2){review();nearby()}}));
// Emergency mode: one tap fills in the urgent choices
const sos=tx("button","🚨 Emergency: I need blood now","🚨 জরুরি: এখনই রক্ত দরকার",{type:"button",className:"sos"}),on=el("p",{className:"note",hidden:true});
on.append(tx("span","Emergency mode is on: Critical, needed within 2 hours, 3 backup donors, 15 km search. Choose the blood group and hospital, then send. In danger, call ","জরুরি মোড চালু: অতি জরুরি, ২ ঘণ্টার মধ্যে, ৩ জন বিকল্প দাতা, ১৫ কিমি খোঁজ। রক্তের গ্রুপ ও হাসপাতাল বেছে পাঠান। বিপদে কল করুন "),el("a",{href:"tel:999",textContent:"999"}));
document.head.append(el("style",{textContent:`.sos{width:100%;min-height:54px;font-size:17px;font-weight:800;background:#b3001b;color:#fff;border:0;border-radius:14px;margin:0 0 8px}`}));
function emergency(){const x=document.getElementById("xp");if(x)x.value="critical";E.when.value=local(new Date(Date.now()+2*36e5));E.backups.value="3";const km=document.getElementById("xr");if(km){km.value="15";km.onchange?.()}if(!E.group.querySelector('option[value=""]')){const o=new Option(T("Choose blood group","রক্তের গ্রুপ বাছুন"),"");E.group.prepend(o);E.group.required=true}E.group.value="";on.hidden=false;sos.hidden=true;show(0);changed();E.group.focus()}
sos.onclick=emergency;f.before(sos,on);
const q=new URLSearchParams(location.search);if(q.get("g")&&G.includes(q.get("g"))){E.group.value=q.get("g");if(P[q.get("a")]){E.place.value=q.get("a");E.place.dispatchEvent(new Event("change"))}save()}
show(0);if(q.get("emergency"))emergency()})();
