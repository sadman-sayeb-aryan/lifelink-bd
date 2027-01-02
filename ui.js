// Live donor search, donation gaps
(()=>{const T=(e,b)=>bn?b:e;
let timer,map,marks=[],box;
function close(){clearInterval(timer);map?.remove();map=null;box?.remove();box=null;pill()}
function pill(){document.getElementById("pill")?.remove();if(!localStorage.radar||box)return;
 const b=document.createElement("button");b.id="pill";b.textContent=T("● Live donor search","● দাতা খোঁজা চলছে");b.onclick=()=>radar(localStorage.radar);document.body.append(b)}
function circle(lat,lng,km){const p=[];for(let i=0;i<=72;i++){const a=i*Math.PI/36;p.push([lng+km*Math.cos(a)/(111.32*Math.cos(lat*Math.PI/180)),lat+km*Math.sin(a)/110.57])}
 return{type:"Feature",geometry:{type:"Polygon",coordinates:[p]}}}
function ring(m,lat,lng,km){m.on("load",()=>{m.addSource("ring",{type:"geojson",data:circle(lat,lng,km())});
 m.addLayer({id:"ring-fill",type:"fill",source:"ring",paint:{"fill-color":"#C81932","fill-opacity":.1}});m.addLayer({id:"ring-line",type:"line",source:"ring",paint:{"line-color":"#C81932","line-width":2}});})}
// Donors in the same area share one point, so fan their pins out by screen distance: they stay apart at any zoom
function spread(donors){const seen={};return donors.map(d=>{const k=(+d.lat).toFixed(4)+","+(+d.lng).toFixed(4),i=seen[k]=(seen[k]??-1)+1;
 const a=i*2.4,r=i?26*Math.sqrt(i+.4):0;return{...d,at:[+d.lng,+d.lat],off:[Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a))]}})}
function pin(d){const e=document.createElement("button");e.type="button";e.className="dot"+(d.accepted?" yes":"");e.textContent=d.accepted?"✓":d.n;e.setAttribute("aria-label",T("Donor ","দাতা ")+d.n);
 e.onclick=ev=>{ev.stopPropagation();show(d.n,false)};return new maplibregl.Marker({element:e,offset:d.off}).setLngLat(d.at).addTo(map)}
let chosen,spots=[];
function show(n,fly){chosen=n;box.querySelectorAll(".rd").forEach(c=>c.classList.toggle("on",+c.dataset.n===n));
 box.querySelectorAll(".dot").forEach((e,i)=>e.classList.toggle("on",spots[i]?.n===n));
 const d=spots.find(x=>x.n===n);if(!d)return;if(fly)map?.easeTo({center:d.at,zoom:Math.max(map.getZoom(),14.5)});else box.querySelector(`.rd[data-n="${n}"]`)?.scrollIntoView({behavior:"smooth",block:"nearest"})}
function card(d){const where=d.exact?T("Shared their location","অবস্থান শেয়ার করেছেন"):`${esc(d.area||"")} ${T("area","এলাকা")}`;
 const tag=!d.accepted?[T("Waiting for reply","উত্তরের অপেক্ষা"),""]:d.progress==="arrived"?[T("Arrived","পৌঁছেছেন"),"ok"]:d.progress==="on_way"?[T("On the way","আসছেন"),"ok"]:d.role==="backup"?[T("Backup","বিকল্প"),"warn"]:[T("Confirmed","নিশ্চিত"),"ok"];
 return `<article class="rd ${d.accepted?"yes":""} ${d.n===chosen?"on":""}" data-n="${d.n}" tabindex="0"><i>${d.accepted?"✓":d.n}</i><div><b>${d.accepted?esc(d.name):T("Donor ","দাতা ")+d.n}</b><small>${d.km} ${T("km","কিমি")} · ${where}</small></div><em class="${tag[1]}">${tag[0]}</em>${d.phone?`<a class="btn" href="tel:${esc(d.phone)}">${T("Call","কল")} ${esc(d.phone)}</a>`:""}</article>`}
let lib;
function loadMap(){return window.maplibregl?Promise.resolve():lib||=new Promise((ok,no)=>{const add=(t,p,done)=>{const e=Object.assign(document.createElement(t),p);e.onload=done;e.onerror=()=>{lib=null;no()};document.head.append(e)},u="https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl";
 add("link",{rel:"stylesheet",href:u+".css"});add("script",{src:u+".js"},()=>add("script",{src:"map3d.js?v=4"},ok))})}
async function radar(id){close();localStorage.radar=id;document.getElementById("pill")?.remove();
 box=document.createElement("div");box.id="radar";box.innerHTML=`<div class="rmap"><div id="rmap"></div></div><div class="sheet"><h2 id="rt">${T("Searching for donors…","রক্তদাতা খোঁজা হচ্ছে…")}</h2><p id="rs"></p><div class="rn" id="rn"></div><div id="rd"></div><div id="rf"></div><div id="rl"></div><button type="button" id="rc">${T("Cancel request","অনুরোধ বাতিল করুন")}</button> <button type="button" class="alt" id="rx">${T("Close (search continues)","বন্ধ করুন (খোঁজা চলবে)")}</button></div>`;
 document.body.append(box);box.querySelector("#rx").onclick=close;chosen=null;let shownKm=0,radius=15;
 const tap=e=>{const c=e.target.closest(".rd");if(c&&!e.target.closest("a"))show(+c.dataset.n,true)};box.querySelector("#rl").onclick=tap;box.querySelector("#rl").onkeydown=e=>{if(e.key==="Enter")tap(e)};
 const rc=box.querySelector("#rc");let armed;
 rc.onclick=async()=>{if(!armed){armed=true;rc.textContent=T("Tap again to cancel","বাতিল করতে আবার চাপুন");setTimeout(()=>{armed=false;rc.textContent=T("Cancel request","অনুরোধ বাতিল করুন")},4000);return}
  localStorage.removeItem("radar");close();
  const {error}=await db.rpc("cancel_request",{rid:id});
  if(error&&!/NOT_ALLOWED/.test(error.message)){localStorage.radar=id;pill();alert(T("Could not cancel the search. Please try again.","খোঁজা বাতিল করা যায়নি। আবার চেষ্টা করুন।"))}};let centred=false;
 const tick=async()=>{const {data:r,error}=await db.rpc("search_radar",{rid:id});if(!box)return;
  if(error){box.querySelector("#rs").textContent=error.message;return}
  if(!r){localStorage.removeItem("radar");return close()}
  if(!centred){await loadMap().catch(()=>{});if(!box)return}
  if(!centred&&window.maplibregl){centred=true;try{map=new maplibregl.Map({container:"rmap",style:"https://tiles.openfreemap.org/styles/liberty",center:[r.lng,r.lat],zoom:14});new maplibregl.Marker({color:"#C62828"}).setLngLat([r.lng,r.lat]).addTo(map);ring(map,r.lat,r.lng,()=>radius)}catch{}}
  radius=r.radius||15;
  spots=spread(r.donors||[]);marks.forEach(m=>m.remove());marks=map?spots.map(pin):[];
  const yes=spots.filter(d=>d.accepted),waiting=spots.length-yes.length;
  box.querySelector("#rs").textContent=r.hospital;
  if(r.active&&r.grp&&!box.querySelector("#rf").childElementCount)faster(r,id);
  if(!r.active)box.querySelector("#rf").replaceChildren();
  box.querySelector("#rn").innerHTML=[[r.notified,T("Alerted","জানানো হয়েছে")],[waiting,T("Waiting","অপেক্ষায়")],[yes.length,T("Accepted","রাজি")]].map(([v,l])=>`<div><b>${v}</b>${l}</div>`).join("");
  // redraw only when something changed, so scrolling and tapping are not interrupted
  const html=spots.map(card).join("")+(yes.length<spots.length?`<p class="sub">${T("A donor’s name and number appear after they accept.","দাতা রাজি হলে নাম ও নম্বর দেখা যাবে।")}</p>`:"")||`<p>${r.notified?T("Nobody is waiting to reply. Use “Notify more donors” in My activity.","কেউ উত্তরের অপেক্ষায় নেই। My activity থেকে আরও দাতাকে জানান।"):T("No matching donor is available nearby right now. Also contact the hospital blood bank.","এখন কাছাকাছি কোনো দাতা নেই। হাসপাতালের ব্লাড ব্যাংকেও যোগাযোগ করুন।")}</p>`;
  const list=box.querySelector("#rl");if(list.dataset.html!==html){list.dataset.html=html;list.innerHTML=html}
  map&&box.querySelectorAll(".dot").forEach((e,i)=>e.classList.toggle("on",spots[i]?.n===chosen));
  if(yes.length){const got=yes.filter(d=>d.role==="confirmed").length;box.querySelector("#rt").textContent=got>=r.units?T("Donors found","রক্তদাতা পাওয়া গেছে"):T(`${got} of ${r.units} bags covered`,`${r.units} ব্যাগের ${got}টি নিশ্চিত`)}
  distance(r,id,tick);
  // frame the whole search circle, and again whenever the distance changes
  if(map&&shownKm!==radius){shownKm=radius;map.getSource("ring")?.setData(circle(r.lat,r.lng,radius));map.resize();
   const b=new maplibregl.LngLatBounds();circle(r.lat,r.lng,radius).geometry.coordinates[0].forEach(p=>b.extend(p));spots.forEach(d=>b.extend(d.at));map.fitBounds(b,{padding:24,animate:false})}
  box.classList.toggle("done",!r.active||spots.length>0);
  if(!r.active){clearInterval(timer);localStorage.removeItem("radar");rc.remove();box.querySelector("#rt").textContent=T("Search ended","খোঁজা শেষ")}};
 tick();timer=setInterval(tick,5000)}
// Waiting is not the only way: spread the word and phone a blood bank at the same time
async function faster(r,id){const at=box.querySelector("#rf");if(!at)return;
 const link=new URL("help.html?r="+id,location.href).href,text=shareText(r),area=P.findIndex(p=>p[0]===r.area);
 at.innerHTML=`<div class="fast"><h3>${T("Get blood faster","আরও দ্রুত রক্ত পান")}</h3><button type="button" class="fs-share">${T("Share to family and groups","পরিবার ও গ্রুপে শেয়ার করুন")}</button><p class="sub">${T("Anyone who matches can tap the link and accept, even if we did not alert them.","যার গ্রুপ মেলে, লিংকে চাপ দিয়ে রাজি হতে পারবেন।")}</p><a class="btn fs-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text+" "+link)}">${T("Send on WhatsApp","হোয়াটসঅ্যাপে পাঠান")}</a><a class="btn line" href="activity.html">${T("Track my request","আমার অনুরোধ দেখুন")}</a><div class="fs-banks"></div><a class="btn line" href="donors.html?${new URLSearchParams({g:r.grp,a:Math.max(area,0)})}">${T("Ask listed donors directly","তালিকার দাতাদের সরাসরি বলুন")}</a></div>`;
 at.querySelector(".fs-share").onclick=async()=>{try{if(navigator.share)await navigator.share({text,url:link});else{await navigator.clipboard.writeText(text+" "+link);say(T("Copied. Paste it in your groups.","কপি হয়েছে। গ্রুপে পেস্ট করুন।"))}}catch{}};
 const {data}=await db.from("blood_banks").select("name,area,phone,lat,lng").eq("visible",true);
 const km=b=>{const p=b.lat!=null?[b.lat,b.lng]:P.find(x=>x[0]===b.area)?.slice(2,4);return p?111*Math.hypot(p[0]-r.lat,(p[1]-r.lng)*.92):999};
 const near=(data||[]).filter(b=>b.phone).sort((a,b)=>km(a)-km(b)).slice(0,3),list=at.querySelector(".fs-banks");
 if(near.length&&list)list.innerHTML=`<b>${T("Call a nearby blood bank now","কাছের ব্লাড ব্যাংকে এখনই কল করুন")}</b>`+near.map(b=>`<a class="fs-bank" href="tel:${esc(b.phone.replace(/[^+\d]/g,""))}"><span>${esc(b.name)}<small>${esc(b.area)}${km(b)<999?` · ${km(b).toFixed(1)} ${T("km","কিমি")}`:""}</small></span><i>${T("Call","কল")}</i></a>`).join("")}
// "Searching within X km": the same number as the circle on the map
function distance(r,id,again){const at=box.querySelector("#rd");if(!at)return;if(!r.active)return at.replaceChildren();
 const key=r.radius+(bn?"b":"e");if(at.dataset.k===key)return;at.dataset.k=key;
 at.innerHTML=`<p><b>${(r.from_area?T(`Searching within ${+r.radius} km of the chosen area`,`বেছে নেওয়া এলাকার ${+r.radius} কিমির মধ্যে খোঁজা হচ্ছে`):T(`Searching within ${+r.radius} km of the hospital`,`হাসপাতালের ${+r.radius} কিমির মধ্যে খোঁজা হচ্ছে`))}</b></p><div class="kms">${[3,5,10,15].map(k=>`<button type="button" class="${k===r.radius?"":"alt"}" aria-pressed="${k===r.radius}" data-km="${k}">${k} ${T("km","কিমি")}</button>`).join("")}</div>`;
 at.querySelectorAll("[data-km]").forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await db.rpc("set_request_radius",{rid:id,km:+b.dataset.km});if(error){b.disabled=false;return say(error.message)}again()})}
window.openRadar=radar;window.radarCircle=circle;
if(typeof db!=="undefined"&&db){const rpc=db.rpc.bind(db);db.rpc=(n,a)=>{const q=rpc(n,a);return n==="create_request"||n==="org_post"?q.then(r=>{if(!r.error&&typeof r.data==="string")radar(r.data);return r}):q};pill()}
function gaps(){const home=document.querySelector("#donor")||(document.querySelector(".steps")?.closest("main"));if(!home)return;
 let s=document.getElementById("gaps");if(!s){s=document.createElement("section");s.id="gaps";home.append(s)}
 const rows=[["🩸","Whole blood","হোল ব্লাড","56 days","৫৬ দিন"],["🔴","Double red cells","ডাবল রেড সেল","112 days","১১২ দিন"],["🟡","Platelets","প্লাটিলেট","7 days (up to 24 a year)","৭ দিন (বছরে ২৪ বার)"],["💧","Plasma","প্লাজমা","28 days (up to 13 a year)","২৮ দিন (বছরে ১৩ বার)"]];
 s.innerHTML=`<h2>${T("Typical gap between donations","রক্তদানের সাধারণ বিরতি")}</h2><div class="gaps">${rows.map(r=>`<div><i>${r[0]}</i><b>${T(r[1],r[2])}</b><span>${T(r[3],r[4])}</span></div>`).join("")}</div><p><small>${T("American Red Cross figures. Local centres may require longer, and LifeLink waits 120 days after a donation before alerting you. The blood centre decides.","আমেরিকান রেড ক্রসের তথ্য। স্থানীয় কেন্দ্রে বিরতি বেশি হতে পারে। LifeLink রক্তদানের পর ১২০ দিন বার্তা পাঠায় না।")}</small></p>`+
 (home.id==="donor"?`<p><small>${T("The requester sees your approximate area on a map, without your name, when preparing or sending a request. Hide yourself on the Donor list page to stay off the preparation map. Your name, number and exact point (if you turned that on) appear only if you accept.","অনুরোধ তৈরি বা পাঠানোর সময় নাম ছাড়া শুধু আপনার আনুমানিক এলাকা ম্যাপে দেখা যায়। তৈরির ম্যাপে না থাকতে চাইলে দাতা তালিকা পাতায় নিজেকে লুকান। রাজি হলেই নাম, নম্বর ও (চালু করলে) সঠিক স্থান দেখা যায়।")}</small></p>`:"")}
gaps();document.getElementById("lang")?.addEventListener("click",()=>setTimeout(gaps))})();
