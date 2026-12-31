// One search box for hospitals: instant suggestions, "near me", and an area that follows the map pin.
(()=>{const T=(e,b)=>bn?b:e,mk=(tag,props,...kids)=>{const x=Object.assign(document.createElement(tag),props);x.append(...kids);return x};
const metres=(a,b,c,d)=>111000*Math.hypot(a-c,(b-d)*Math.cos(a*Math.PI/180));
const nearestArea=(a,b)=>P.reduce((best,p,i)=>metres(a,b,p[2],p[3])<metres(a,b,P[best][2],P[best][3])?i:best,0);
const locate=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no();navigator.geolocation.getCurrentPosition(x=>ok([x.coords.latitude,x.coords.longitude]),no,{enableHighAccuracy:true,timeout:12000,maximumAge:60000})});
const inside=(a,b)=>inArea(a,b);
document.head.append(mk("style",{textContent:`.ps{display:grid;gap:6px}.ps-list{border:1px solid #C6282840;border-radius:14px;background:var(--card,#fff);overflow:auto;max-height:310px;overscroll-behavior:contain}
.ps-list[hidden]{display:none}.ps .ps-list button{display:block;width:100%;min-height:52px;margin:0;padding:9px 14px;border:0;border-bottom:1px solid #C6282822;border-radius:0;background:none;box-shadow:none;color:inherit;text-align:left;font-weight:600}
.ps .ps-list button small{display:block;font-weight:400;opacity:.7}.ps .ps-list button.on,.ps .ps-list button:hover{background:#C628281a}.ps .ps-list button.act{color:#C62828}
.ps-state{margin:8px 0;padding:10px 14px;border-radius:12px;border:1px solid #C6282855;font-weight:600}.ps-state.ok{border-color:#0f7a48;color:#0f7a48}
.ps-me{width:auto!important;justify-self:start}#fReq #map{height:min(440px,56vh)}`}));

// Area pickers outside Find blood (donor profile): fill from the phone's position
document.querySelectorAll("form:not(#fReq) select.p").forEach(sel=>{const b=mk("button",{type:"button",className:"alt ps-me"});
 const label=()=>b.textContent=T("📍 Use my location","📍 আমার অবস্থান ব্যবহার করুন");label();document.getElementById("lang")?.addEventListener("click",()=>setTimeout(label));
 b.onclick=async()=>{b.disabled=true;try{const [a,c]=await locate();if(!inside(a,c))say(T("You appear to be outside the service area.","আপনি সেবা এলাকার বাইরে আছেন।"));
   else{sel.value=nearestArea(a,c);sel.dispatchEvent(new Event("change",{bubbles:true}));say(T("Area set: ","এলাকা: ")+P[sel.value][0])}}
  catch{say(T("Could not get your location.","অবস্থান পাওয়া যায়নি।"))}b.disabled=false};
 sel.closest("label").after(b)});

const f=document.getElementById("fReq");if(!f||!f.elements.hospital)return;
const E=f.elements,sel=E.hospital,other=E.other,area=E.place,otherBox=document.getElementById("otherBox"),mapBox=document.getElementById("map").parentNode;
// Short names people actually type
const ALIAS={"Dhaka Medical College Hospital":"dmc dmch ঢাকা মেডিকেল","Bangabandhu Sheikh Mujib Medical University":"bsmmu pg hospital bangladesh medical university পিজি","National Institute of Traumatology (NITOR)":"pongu পঙ্গু",
 "Sir Salimullah Medical College Mitford Hospital":"mitford ssmc মিটফোর্ড","Shaheed Suhrawardy Hospital":"sohrawardi suhrawardi","Combined Military Hospital (CMH)":"cmh military","National Institute of Cardiovascular Diseases":"nicvd heart হৃদরোগ",
 "National Institute of Kidney Diseases and Urology":"nikdu kidney","Sheikh Hasina National Institute of Burn and Plastic Surgery":"burn unit বার্ন","Holy Family Red Crescent Medical College Hospital":"holy family","Evercare Hospital Dhaka":"apollo"};
const COMMON=["Dhaka Medical College Hospital","Bangabandhu Sheikh Mujib Medical University","BIRDEM General Hospital","Square Hospital","Evercare Hospital Dhaka","Sir Salimullah Medical College Mitford Hospital"];
const clean=s=>String(s).toLowerCase().replace(/[().,'’-]+/g," ");
const same=s=>clean(s).split(/\s+/).filter(w=>w&&!["hospital","ltd","limited","the","and","of"].includes(w)).sort().join(" ");
let osm=[],me=null,items=[],cursor=-1,chosen="";

const input=mk("input",{type:"search",autocomplete:"off",required:true,id:"psq"}),list=mk("div",{className:"ps-list",hidden:true,id:"psl"});
input.setAttribute("role","combobox");input.setAttribute("aria-controls","psl");input.setAttribute("aria-expanded","false");input.setAttribute("enterkeyhint","search");list.setAttribute("role","listbox");
const title=mk("span"),box=mk("div",{className:"ps"},mk("label",{htmlFor:"psq"},title),input,list),state=mk("p",{className:"ps-state"});
state.setAttribute("role","status");
sel.closest("label").before(box);sel.closest("label").style.display="none";sel.required=false;mapBox.before(state);mapBox.querySelector("p").hidden=true;
const hideOther=()=>{otherBox.hidden=true;other.required=false};

function words(){title.textContent=T("Hospital","হাসপাতাল");input.placeholder=T("Type a hospital name or area","হাসপাতাল বা এলাকার নাম লিখুন");input.setCustomValidity(chosen?"":T("Choose a hospital from the list.","তালিকা থেকে হাসপাতাল বাছুন।"));status()}
function status(){const near=P[area.value]?.[0]||"";state.classList.toggle("ok",!!window.pinned);
 state.textContent=window.pinned?T(`✓ Exact spot marked, near ${near}. Drag the red pin to adjust.`,`✓ সঠিক স্থান চিহ্নিত, ${near} এর কাছে। দরকার হলে লাল পিন সরান।`):T(`The map shows the ${near} area. Tap the hospital on the map for the exact spot.`,`ম্যাপে ${near} এলাকা দেখাচ্ছে। সঠিক স্থানের জন্য ম্যাপে হাসপাতালে চাপ দিন।`)}
const away=i=>me&&i.at?metres(me[0],me[1],i.at[0],i.at[1]):null;
function all(){const known=new Map(H.map(h=>[same(h[0]),{h:h[0],name:h[0],area:h[1],text:clean(h[0]+" "+h[1]+" "+(ALIAS[h[0]]||"")),at:window.HP?.[h[0]]}]));
 const extra=[];for(const o of osm){const name=o.names[0];if(!name||!inside(o.lat,o.lng))continue;const k=o.names.map(same).find(n=>known.has(n));
  if(k){known.get(k).at||=[o.lat,o.lng];continue}
  extra.push({name,area:P[nearestArea(o.lat,o.lng)][0],at:[o.lat,o.lng],text:clean(o.names.join(" ")+" "+P[nearestArea(o.lat,o.lng)][0])})}
 return[...known.values(),...extra]}
function search(q){const tokens=clean(q).split(/\s+/).filter(Boolean),every=all();
 if(!tokens.length)return me?every.filter(i=>i.at).sort((a,b)=>away(a)-away(b)).slice(0,8):COMMON.map(n=>every.find(i=>i.h===n)).filter(Boolean);
 const score=i=>(i.text.startsWith(tokens[0])?0:(" "+i.text).includes(" "+tokens[0])?1:2)+(i.h?0:.5);
 return every.filter(i=>tokens.every(t=>i.text.includes(t))).sort((a,b)=>score(a)-score(b)||(away(a)??1e9)-(away(b)??1e9)||a.name.localeCompare(b.name)).slice(0,10)}

function row(label,small,fn,cls=""){const b=mk("button",{type:"button",className:cls,tabIndex:-1},label);if(small)b.append(mk("small",{textContent:small}));b.setAttribute("role","option");
 b.onmousedown=e=>e.preventDefault();b.onclick=e=>{e.stopPropagation();fn()};return b}
function open(){const q=input.value===chosen?"":input.value.trim();cursor=-1;items=[];
 if(!me)items.push(row(T("📍 Show hospitals near me","📍 কাছের হাসপাতাল দেখুন"),"",nearMe,"act"));
 for(const i of search(q)){const d=away(i);items.push(row(i.name,i.area+(d!=null?` · ${d<1000?Math.round(d/50)*50+" m":(d/1000).toFixed(1)+" km"}`:""),()=>pick(i)))}
 if(q.length>=3)items.push(row(T(`Use “${q}”`,`“${q}” ব্যবহার করুন`),T("Not listed? Then mark it on the map.","তালিকায় নেই? ম্যাপে চিহ্নিত করুন।"),()=>pick({name:q,typed:true}),"act"));
 list.replaceChildren(...items);list.hidden=!items.length;input.setAttribute("aria-expanded",!list.hidden)}
const close=()=>{list.hidden=true;input.setAttribute("aria-expanded","false")};
const changed=()=>{status();f.dispatchEvent(new Event("change"))};
async function nearMe(){try{const at=await locate();if(!inside(...at))return say(T("You appear to be outside the service area.","আপনি সেবা এলাকার বাইরে আছেন।"));me=at;await load();input.value="";open()}
 catch{say(T("Could not get your location. Type the hospital name instead.","অবস্থান পাওয়া যায়নি। হাসপাতালের নাম লিখুন।"))}}
function choose(name){chosen=name;input.value=name;input.setCustomValidity("");close()}
async function pick(i){choose(i.name);
 if(i.h){sel.value=i.h;window.pinned=false;const job=sel.onchange();hideOther();changed();await job;hideOther();return changed()}
 sel.value="other";sel.onchange();other.value=i.name;hideOther();
 if(i.at){area.value=nearestArea(...i.at);window.placeMap(i.at[0],i.at[1],17);window.pinned=true}
 else{say(T("Now tap the map where the hospital is.","এখন ম্যাপে হাসপাতালের স্থানে চাপ দিন।"));mapBox.scrollIntoView({behavior:"smooth",block:"center"})}
 changed()}
const load=async()=>{if(!osm.length){osm=await hospitalLocation.all();if(!list.hidden)open()}};

input.onfocus=()=>{open();load()};input.onclick=()=>{if(list.hidden)open()};
input.oninput=e=>{e.stopPropagation();if(chosen){chosen="";sel.value="";other.value="";window.pinned=false;words()}open()};
input.onblur=()=>setTimeout(()=>{if(!box.contains(document.activeElement))close()},150);
input.onkeydown=e=>{const k=e.key;if(k==="Escape")return close();
 if(k==="Enter"){e.preventDefault();e.stopPropagation();return items[cursor]?.click()}
 if(k!=="ArrowDown"&&k!=="ArrowUp")return;e.preventDefault();if(list.hidden)open();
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
