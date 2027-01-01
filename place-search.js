// One search box for hospitals: instant suggestions, "near me", and an area that follows the map pin.
(()=>{const T=(e,b)=>bn?b:e,mk=(tag,props,...kids)=>{const x=Object.assign(document.createElement(tag),props);x.append(...kids);return x};
const metres=(a,b,c,d)=>111000*Math.hypot(a-c,(b-d)*Math.cos(a*Math.PI/180));
const nearestArea=(a,b)=>P.reduce((best,p,i)=>metres(a,b,p[2],p[3])<metres(a,b,P[best][2],P[best][3])?i:best,0);
const locate=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no();navigator.geolocation.getCurrentPosition(x=>ok([x.coords.latitude,x.coords.longitude]),no,{enableHighAccuracy:true,timeout:12000,maximumAge:60000})});
const inside=(a,b)=>inArea(a,b);
document.head.append(mk("style",{textContent:`.ps{display:grid;gap:6px}.ps>input{min-height:56px;font-size:17px;cursor:pointer}
.psd{box-sizing:border-box;width:100%;max-width:600px;height:100%;max-height:100%;margin:auto;padding:0;border:0;background:var(--bg,#fff);color:var(--ink,#201014)}
.psd[open]{display:flex;flex-direction:column}.psd::backdrop{background:#0008}
@media(max-width:700px){.psd{max-width:100%;height:100vh;height:100dvh}}@media(min-width:701px){.psd{height:80vh;border-radius:20px}}
.psd header{display:flex;align-items:center;gap:8px;padding:calc(12px + env(safe-area-inset-top)) 12px 12px;border-bottom:1px solid #C6282833}
.psd header input{flex:1;min-width:0;min-height:52px;margin:0;font-size:18px}.psd header button{width:auto;min-height:52px;margin:0;padding:0 14px}
.psd .ps-note{margin:0;padding:10px 16px;color:#C62828;font-weight:600}.psd .ps-note:empty{display:none}
.ps-list{flex:1;overflow:auto;overscroll-behavior:contain;padding-bottom:45vh}
.ps-list h3{margin:0;padding:16px 16px 6px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;opacity:.65}
.psd .ps-list button{display:flex;align-items:center;gap:12px;width:100%;min-height:72px;margin:0;padding:12px 16px;border:0;border-bottom:1px solid #C6282822;border-radius:0;background:none;box-shadow:none;color:inherit;text-align:left;font-size:17px;line-height:1.35;font-weight:650;transform:none}
.psd .ps-list button>i{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:12px;background:#C628281a;color:#C62828;font-style:normal;font-size:20px;font-weight:800}
.psd .ps-list button>span{flex:1;min-width:0}.psd .ps-list button small{display:block;margin-top:2px;font-size:14px;font-weight:400;opacity:.7}.psd .ps-list button em{font-style:normal;font-size:13px;font-weight:700;white-space:nowrap}
.psd .ps-list button.on,.psd .ps-list button:hover{background:#C628281a}.psd .ps-list button.act{color:#C62828}
.ps-state{margin:8px 0;padding:10px 14px;border-radius:12px;border:1px solid #C6282855;font-weight:600}.ps-state.ok{border-color:#0f7a48;color:#0f7a48}
.ps-me{width:auto!important;justify-self:start}#fReq #map{height:min(440px,56vh)}`}));

// Area pickers outside Find blood (donor profile): fill from the phone's position
document.querySelectorAll("form:not(#fReq) select.p").forEach(sel=>{const b=mk("button",{type:"button",className:"alt ps-me"});
 const label=()=>b.textContent=T("📍 Use my location","📍 আমার অবস্থান ব্যবহার করুন");label();document.getElementById("lang")?.addEventListener("click",()=>setTimeout(label));
 b.onclick=async()=>{b.disabled=true;try{const [a,c]=await locate();if(!inside(a,c))say(T("You appear to be outside the service area.","আপনি সেবা এলাকার বাইরে আছেন।"));
   else{sel.value=nearestArea(a,c);sel.dispatchEvent(new Event("change",{bubbles:true}));say(T("Area set: ","এলাকা: ")+P[sel.value][0])}}
  catch{say(T("Could not get your location.","অবস্থান পাওয়া যায়নি।"))}b.disabled=false};
 sel.closest("label").after(b)});

// Short names people actually type
const ALIAS={"Dhaka Medical College Hospital":"dmc dmch ঢাকা মেডিকেল","Bangabandhu Sheikh Mujib Medical University":"bsmmu pg hospital bangladesh medical university পিজি","National Institute of Traumatology (NITOR)":"pongu পঙ্গু",
 "Sir Salimullah Medical College Mitford Hospital":"mitford ssmc মিটফোর্ড","Shaheed Suhrawardy Hospital":"sohrawardi suhrawardi","Combined Military Hospital (CMH)":"cmh military","National Institute of Cardiovascular Diseases":"nicvd heart হৃদরোগ",
 "National Institute of Kidney Diseases and Urology":"nikdu kidney","Sheikh Hasina National Institute of Burn and Plastic Surgery":"burn unit বার্ন","Holy Family Red Crescent Medical College Hospital":"holy family","Evercare Hospital Dhaka":"apollo"};
const COMMON=["Dhaka Medical College Hospital","Bangabandhu Sheikh Mujib Medical University","BIRDEM General Hospital","Square Hospital","Evercare Hospital Dhaka","Sir Salimullah Medical College Mitford Hospital"];
const clean=s=>String(s).toLowerCase().replace(/[().,'’-]+/g," ");
const same=s=>clean(s).split(/\s+/).filter(w=>w&&!["hospital","ltd","limited","the","and","of"].includes(w)).sort().join(" ");
// Find donors: measure from a hospital (default) or from an area
const sf=document.getElementById("sf");
if(sf)(()=>{const $=i=>document.getElementById(i),areaBox=$("sa").closest("label"),onlyBox=$("so").closest("label"),kmLabel=$("sk").closest("label").querySelector("span");
 let byHospital=true,chosen=null,pins={},osm=[],me=null,job=null;
 db?.from("hospital_pins").select("*").then(({data})=>pins=Object.fromEntries((data||[]).map(x=>[x.name,[x.lat,x.lng]])));
 const btn=fn=>mk("button",{type:"button",onclick:fn}),hb=btn(()=>mode(true)),ab=btn(()=>mode(false));
 const pickRow=mk("div",{className:"sf-from"},hb,ab),input=mk("input",{type:"text",id:"sfh",readOnly:true}),title=mk("span"),hosp=mk("label",{className:"sf-hosp",htmlFor:"sfh"},title,input);
 input.setAttribute("aria-haspopup","dialog");areaBox.before(pickRow,hosp);
 const field=mk("input",{type:"search",autocomplete:"off"}),list=mk("div",{className:"ps-list"}),back=mk("button",{type:"button",className:"alt"}),note=mk("p",{className:"ps-note"}),dialog=mk("dialog",{className:"psd"},mk("header",{},back,field),note,list);
 note.setAttribute("role","status");document.body.append(dialog);
 document.head.append(mk("style",{textContent:`.sf-from{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}.sf-from button{width:100%;margin:0}.sf-hosp{grid-column:1/-1}.sf-hosp[hidden]{display:none}#sfh{min-height:56px;font-size:17px;cursor:pointer;text-overflow:ellipsis}`}));
 function words(){hb.textContent=T("🏥 From a hospital","🏥 হাসপাতাল থেকে");ab.textContent=T("📍 From an area","📍 এলাকা থেকে");title.textContent=T("Hospital","হাসপাতাল");
  input.placeholder=T("🔍 Tap to choose a hospital","🔍 হাসপাতাল বাছতে চাপুন");field.placeholder=T("Hospital name or area","হাসপাতাল বা এলাকার নাম");field.setAttribute("aria-label",field.placeholder);back.textContent=T("Back","পিছনে");
  kmLabel.textContent=byHospital?T("Distance from the hospital (km)","হাসপাতাল থেকে দূরত্ব (কিমি)"):T("Maximum distance (km)","সর্বোচ্চ দূরত্ব (কিমি)");kmLabel.removeAttribute("data-bn");delete kmLabel.dataset.en}
 function mode(h){byHospital=h;hosp.hidden=!h;areaBox.style.display=onlyBox.style.display=h?"none":"";
  [[hb,h],[ab,!h]].forEach(([b,on])=>{b.className=on?"":"alt";b.setAttribute("aria-pressed",on)});$("sr").replaceChildren();words()}
 function all(){const known=new Map(H.map(h=>[same(h[0]),{name:h[0],area:h[1],known:true,text:clean(h[0]+" "+h[1]+" "+(ALIAS[h[0]]||"")),at:pins[h[0]]}])),extra=[];
  for(const o of osm){const name=o.names[0];if(!name||!inside(o.lat,o.lng))continue;const k=o.names.map(same).find(n=>known.has(n));
   if(k){known.get(k).at||=[o.lat,o.lng];continue}
   const a=P[nearestArea(o.lat,o.lng)][0];extra.push({name,area:a,at:[o.lat,o.lng],text:clean(o.names.join(" ")+" "+a)})}
  return[...known.values(),...extra]}
 const away=i=>me&&i.at?metres(me[0],me[1],...i.at):null;
 function row(icon,label,small,extra,fn){const text=mk("span",{textContent:label},mk("small",{textContent:small}));const b=mk("button",{type:"button",onclick:fn},mk("i",{textContent:icon}),text);if(extra)b.append(mk("em",{textContent:extra}));return b}
 function draw(){const words_=clean(field.value).split(/\s+/).filter(Boolean),every=all(),out=[];
  if(!me&&!words_.length)out.push(row("📍",T("Show hospitals near me","কাছের হাসপাতাল দেখুন"),T("Uses your phone’s location","ফোনের অবস্থান ব্যবহার করে"),"",near));
  const found=every.filter(i=>words_.every(w=>i.text.includes(w))).sort((a,b)=>(away(a)??1e9)-(away(b)??1e9)||(b.known?1:0)-(a.known?1:0)||a.name.localeCompare(b.name)).slice(0,words_.length?40:80);
  for(const i of found){const d=away(i);out.push(row("+",i.name,i.area,d==null?"":(d/1000).toFixed(1)+" km",()=>pick(i)))}
  if(!found.length)out.push(mk("p",{className:"ps-note",textContent:T("No hospital found. Try another spelling, or search from an area.","কোনো হাসপাতাল পাওয়া যায়নি। অন্য বানানে খুঁজুন বা এলাকা থেকে খুঁজুন।")}));
  list.replaceChildren(...out)}
 async function near(){note.textContent=T("Finding you…","অবস্থান খোঁজা হচ্ছে…");try{const at=await locate();if(!inside(...at))return note.textContent=T("You appear to be outside the service area.","আপনি সেবা এলাকার বাইরে আছেন।");me=at;note.textContent="";draw();list.scrollTop=0}catch{note.textContent=T("Could not get your location. Type the hospital name instead.","অবস্থান পাওয়া যায়নি। হাসপাতালের নাম লিখুন।")}}
 const load=()=>job||=hospitalLocation.all().then(x=>{osm=x;if(!x.length)job=null;if(dialog.open)draw()});
 function open(){if(dialog.open)return;field.value="";note.textContent="";draw();dialog.showModal();list.scrollTop=0;field.focus();load()}
 // exact pin or map position when known, otherwise the middle of the hospital's area
 function pick(i){input.value=i.name;dialog.close();$("sr").replaceChildren();
  chosen=(async()=>{const at=pins[i.name]||i.at||await hospitalLocation(i.name),p=at?null:P.find(x=>x[0]===i.area)||P[0];
   return{name:i.name,lat:at?at[0]:p[2],lng:at?at[1]:p[3],area:i.area,exact:!!at}})()}
 input.onclick=open;input.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}};back.onclick=()=>dialog.close();field.oninput=()=>{draw();list.scrollTop=0};
 field.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(field.value.trim())[...list.querySelectorAll("button")][0]?.click()}};
 document.getElementById("lang")?.addEventListener("click",()=>setTimeout(words));
 window.fromHospital={on:()=>byHospital,get:()=>chosen,open};mode(true)})();

const f=document.getElementById("fReq");if(!f||!f.elements.hospital)return;
const E=f.elements,sel=E.hospital,other=E.other,area=E.place,otherBox=document.getElementById("otherBox"),mapBox=document.getElementById("map").parentNode;
let osm=[],me=null,items=[],cursor=-1,chosen="";

// The field in the form only shows the choice; tapping it opens the full-screen search
const input=mk("input",{type:"text",autocomplete:"off",required:true,id:"psq",inputMode:"none"}),field=mk("input",{type:"search",autocomplete:"off",id:"psd"}),list=mk("div",{className:"ps-list",id:"psl"});
input.setAttribute("aria-haspopup","dialog");field.setAttribute("enterkeyhint","search");list.setAttribute("role","listbox");
const back=mk("button",{type:"button",className:"alt"}),note=mk("p",{className:"ps-note"}),dialog=mk("dialog",{className:"psd"},mk("header",{},back,field),note,list);note.setAttribute("role","status");document.body.append(dialog);
const title=mk("span"),box=mk("div",{className:"ps"},mk("label",{htmlFor:"psq"},title),input),state=mk("p",{className:"ps-state"});
state.setAttribute("role","status");
sel.closest("label").before(box);sel.closest("label").style.display="none";sel.required=false;mapBox.before(state);mapBox.querySelector("p").hidden=true;
const hideOther=()=>{otherBox.hidden=true;other.required=false};

function words(){title.textContent=T("Hospital","হাসপাতাল");input.placeholder=T("🔍 Tap to find a hospital","🔍 হাসপাতাল খুঁজতে চাপুন");field.placeholder=T("Hospital name or area","হাসপাতাল বা এলাকার নাম");field.setAttribute("aria-label",field.placeholder);back.textContent=T("Back","পিছনে");input.setCustomValidity(chosen?"":T("Choose a hospital from the list.","তালিকা থেকে হাসপাতাল বাছুন।"));status()}
function status(){const near=P[area.value]?.[0]||"";state.classList.toggle("ok",!!window.pinned);
 state.textContent=window.pinned?T(`✓ Exact spot marked, near ${near}. Drag the red pin to adjust.`,`✓ সঠিক স্থান চিহ্নিত, ${near} এর কাছে। দরকার হলে লাল পিন সরান।`):T(`The map shows the ${near} area. Tap the hospital on the map for the exact spot.`,`ম্যাপে ${near} এলাকা দেখাচ্ছে। সঠিক স্থানের জন্য ম্যাপে হাসপাতালে চাপ দিন।`)}
const away=i=>me&&i.at?metres(me[0],me[1],i.at[0],i.at[1]):null;
function all(){const known=new Map(H.map(h=>[same(h[0]),{h:h[0],name:h[0],area:h[1],text:clean(h[0]+" "+h[1]+" "+(ALIAS[h[0]]||"")),at:window.HP?.[h[0]]}]));
 const extra=[];for(const o of osm){const name=o.names[0];if(!name||!inside(o.lat,o.lng))continue;const k=o.names.map(same).find(n=>known.has(n));
  if(k){known.get(k).at||=[o.lat,o.lng];continue}
  extra.push({name,area:P[nearestArea(o.lat,o.lng)][0],at:[o.lat,o.lng],text:clean(o.names.join(" ")+" "+P[nearestArea(o.lat,o.lng)][0])})}
 return[...known.values(),...extra]}
function search(q){const tokens=clean(q).split(/\s+/).filter(Boolean),every=all();
 const score=i=>(i.text.startsWith(tokens[0])?0:(" "+i.text).includes(" "+tokens[0])?1:2)+(i.h?0:.5);
 return every.filter(i=>tokens.every(t=>i.text.includes(t))).sort((a,b)=>score(a)-score(b)||(away(a)??1e9)-(away(b)??1e9)||a.name.localeCompare(b.name)).slice(0,40)}
// Nothing typed yet: nearest (if known) or well-known hospitals, then the whole list
function groups(q){if(q)return[["",search(q)]];const every=all(),byName=(a,b)=>a.name.localeCompare(b.name);
 const top=me?[T("Near you","আপনার কাছে"),every.filter(i=>i.at).sort((a,b)=>away(a)-away(b)).slice(0,10)]:[T("Often chosen","বেশি ব্যবহৃত"),COMMON.map(n=>every.find(i=>i.h===n)).filter(Boolean)];
 return[top,[T("All hospitals","সব হাসপাতাল"),every.filter(i=>i.h&&!top[1].includes(i)).sort(byName)]]}

function row(icon,label,small,extra,fn,cls=""){const text=mk("span",{textContent:label});if(small)text.append(mk("small",{textContent:small}));
 const b=mk("button",{type:"button",className:cls},mk("i",{textContent:icon}),text);if(extra)b.append(mk("em",{textContent:extra}));b.setAttribute("role","option");b.onclick=fn;return b}
function draw(){const q=field.value.trim(),out=[];cursor=-1;items=[];
 const add=b=>{items.push(b);out.push(b)};
 if(!me&&!q)add(row("📍",T("Show hospitals near me","কাছের হাসপাতাল দেখুন"),T("Uses your phone’s location","ফোনের অবস্থান ব্যবহার করে"),"",nearMe,"act"));
 for(const [head,found] of groups(q)){if(head&&found.length)out.push(mk("h3",{textContent:head}));
  for(const i of found){const d=away(i);add(row("+",i.name,i.area,d==null?"":d<1000?Math.round(d/50)*50+" m":(d/1000).toFixed(1)+" km",()=>pick(i)))}}
 if(q.length>=3)add(row("✎",T(`Use “${q}”`,`“${q}” ব্যবহার করুন`),T("Not listed? Then mark it on the map.","তালিকায় নেই? ম্যাপে চিহ্নিত করুন।"),"",()=>pick({name:q,typed:true}),"act"));
 list.replaceChildren(...out)}
function open(){if(dialog.open)return;field.value="";note.textContent="";draw();dialog.showModal();list.scrollTop=0;field.focus();load()}
const close=()=>{if(dialog.open)dialog.close()};
async function nearMe(){note.textContent=T("Finding you…","অবস্থান খোঁজা হচ্ছে…");
 try{const at=await locate();if(!inside(...at))return note.textContent=T("You appear to be outside the service area.","আপনি সেবা এলাকার বাইরে আছেন।");me=at;await load();note.textContent="";field.value="";draw();list.scrollTop=0}
 catch{note.textContent=T("Could not get your location. Type the hospital name instead.","অবস্থান পাওয়া যায়নি। হাসপাতালের নাম লিখুন।")}}
const changed=()=>{status();f.dispatchEvent(new Event("change"))};
function choose(name){chosen=name;input.value=name;input.setCustomValidity("");close()}
async function pick(i){choose(i.name);
 if(i.h){sel.value=i.h;window.pinned=false;const job=sel.onchange();hideOther();changed();await job;hideOther();return changed()}
 sel.value="other";sel.onchange();other.value=i.name;hideOther();
 if(i.at){area.value=nearestArea(...i.at);window.placeMap(i.at[0],i.at[1],17);window.pinned=true}
 else{say(T("Now tap the map where the hospital is.","এখন ম্যাপে হাসপাতালের স্থানে চাপ দিন।"));mapBox.scrollIntoView({behavior:"smooth",block:"center"})}
 changed()}
const load=async()=>{if(!osm.length){osm=await hospitalLocation.all();if(dialog.open)draw()}};

input.onclick=open;back.onclick=close;
input.oninput=e=>{e.stopPropagation();input.value=chosen};
input.onkeydown=e=>{if(e.key==="Tab")return;e.preventDefault();e.stopPropagation();open()};
field.oninput=()=>{draw();list.scrollTop=0};
field.onkeydown=e=>{const k=e.key;if(k==="Enter"){e.preventDefault();return(items[cursor]||(field.value.trim()&&items[0]))?.click?.()}
 if(k!=="ArrowDown"&&k!=="ArrowUp")return;e.preventDefault();
 cursor=(cursor+(k==="ArrowDown"?1:-1)+items.length)%items.length;items.forEach((b,n)=>{b.classList.toggle("on",n===cursor);b.setAttribute("aria-selected",n===cursor)});items[cursor]?.scrollIntoView({block:"nearest"})};
area.addEventListener("change",()=>setTimeout(status));
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(words));

// The pin was moved on the map (tap, drag, hospital dot or "I am here")
f.addEventListener("pinmoved",async e=>{const {lat,lng,name,source}=e.detail;area.value=nearestArea(lat,lng);
 if(name){const hit=all().find(i=>same(i.name)===same(name));sel.value=hit?.h||"other";other.value=hit?.h?"":name;choose(hit?.h||name)}
 else if(source==="gps"&&!chosen){await load();const hit=all().filter(i=>i.at&&metres(lat,lng,...i.at)<200).sort((a,b)=>metres(lat,lng,...a.at)-metres(lat,lng,...b.at))[0];
  if(hit){sel.value=hit.h||"other";other.value=hit.h?"":hit.name;choose(hit.name);say(T("Are you at ","আপনি কি এখানে আছেন: ")+hit.name+T("? Change it if not.","? না হলে বদলান।"))}}
 hideOther();changed()});

// A saved draft was restored before this file ran
const draft=sel.value==="other"?other.value:sel.value;
if(draft){choose(draft);if(sel.value!=="other"){const job=sel.onchange();hideOther();job.then(()=>{hideOther();status()})}}
hideOther();words()})();
