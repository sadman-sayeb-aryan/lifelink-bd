// Live donor search, donation gaps
(()=>{const T=(e,b)=>bn?b:e;
let timer,map,marks=[],box;
function close(){clearInterval(timer);map?.remove();map=null;box?.remove();box=null;pill()}
function pill(){document.getElementById("pill")?.remove();if(!localStorage.radar||box)return;
 const b=document.createElement("button");b.id="pill";b.textContent=T("● Live donor search","● দাতা খোঁজা চলছে");b.onclick=()=>radar(localStorage.radar);document.body.append(b)}
function ring(m,lat,lng,km){const p=[];for(let i=0;i<=72;i++){const a=i*Math.PI/36;p.push([lng+km*Math.cos(a)/(111.32*Math.cos(lat*Math.PI/180)),lat+km*Math.sin(a)/110.57])}
 m.on("load",()=>{m.addSource("ring",{type:"geojson",data:{type:"Feature",geometry:{type:"Polygon",coordinates:[p]}}});
 m.addLayer({id:"ring-fill",type:"fill",source:"ring",paint:{"fill-color":"#C81932","fill-opacity":.1}});m.addLayer({id:"ring-line",type:"line",source:"ring",paint:{"line-color":"#C81932","line-width":2}});
 m.fitBounds([[p[36][0],p[54][1]],[p[0][0],p[18][1]]],{padding:24,animate:false});if(m.getZoom()<11.3)m.jumpTo({center:[lng,lat],zoom:11.3})})}
function pin(d){const e=document.createElement("div");e.className="dot"+(d.accepted?" yes":"");return new maplibregl.Marker({element:e}).setLngLat([d.lng,d.lat]).addTo(map)}
let lib;
function loadMap(){return window.maplibregl?Promise.resolve():lib||=new Promise((ok,no)=>{const add=(t,p,done)=>{const e=Object.assign(document.createElement(t),p);e.onload=done;e.onerror=()=>{lib=null;no()};document.head.append(e)},u="https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl";
 add("link",{rel:"stylesheet",href:u+".css"});add("script",{src:u+".js"},()=>add("script",{src:"map3d.js?v=2"},ok))})}
async function radar(id){close();localStorage.radar=id;document.getElementById("pill")?.remove();
 box=document.createElement("div");box.id="radar";box.innerHTML=`<div class="rmap"><div id="rmap"></div></div><div class="sheet"><h2 id="rt">${T("Searching for donors…","রক্তদাতা খোঁজা হচ্ছে…")}</h2><p id="rs"></p><div id="rl"></div><button type="button" id="rc">${T("Cancel search","খোঁজা বাতিল করুন")}</button> <button type="button" class="alt" id="rx">${T("Close (search continues)","বন্ধ করুন (খোঁজা চলবে)")}</button></div>`;
 document.body.append(box);box.querySelector("#rx").onclick=close;
 const rc=box.querySelector("#rc");let armed;
 rc.onclick=async()=>{if(!armed){armed=true;rc.textContent=T("Tap again to cancel","বাতিল করতে আবার চাপুন");setTimeout(()=>{armed=false;rc.textContent=T("Cancel search","খোঁজা বাতিল করুন")},4000);return}
  localStorage.removeItem("radar");close();
  const {error}=await db.rpc("cancel_request",{rid:id});
  if(error&&!/NOT_ALLOWED/.test(error.message)){localStorage.radar=id;pill();alert(T("Could not cancel the search. Please try again.","খোঁজা বাতিল করা যায়নি। আবার চেষ্টা করুন।"))}};let centred=false;
 const tick=async()=>{const {data:r,error}=await db.rpc("search_radar",{rid:id});if(!box)return;
  if(error){box.querySelector("#rs").textContent=error.message;return}
  if(!r){localStorage.removeItem("radar");return close()}
  if(!centred){await loadMap().catch(()=>{});if(!box)return}
  if(!centred&&window.maplibregl){centred=true;try{map=new maplibregl.Map({container:"rmap",style:"https://tiles.openfreemap.org/styles/liberty",center:[r.lng,r.lat],zoom:14});new maplibregl.Marker({color:"#C62828"}).setLngLat([r.lng,r.lat]).addTo(map);ring(map,r.lat,r.lng,r.radius||15)}catch{}}
  marks.forEach(m=>m.remove());marks=map?r.donors.map(pin):[];
  const yes=r.donors.filter(d=>d.accepted);
  box.querySelector("#rs").textContent=`${r.hospital} · ${T("Alerted","জানানো হয়েছে")}: ${r.notified} · ${T("Accepted","রাজি")}: ${yes.length}`;
  box.querySelector("#rl").innerHTML=yes.map(d=>`<div class="item"><b>${esc(d.name)}</b> · ${d.km} km<br><a class="btn" href="tel:${esc(d.phone)}">${T("Call","কল")} ${esc(d.phone)}</a></div>`).join("")||(r.notified?"":`<p>${T("No matching donor is available nearby right now. Also contact the hospital blood bank.","এখন কাছাকাছি কোনো দাতা নেই। হাসপাতালের ব্লাড ব্যাংকেও যোগাযোগ করুন।")}</p>`);
  if(yes.length)box.querySelector("#rt").textContent=T("Donor found","রক্তদাতা পাওয়া গেছে");
  box.classList.toggle("done",!r.active||yes.length>0);
  if(!r.active){clearInterval(timer);localStorage.removeItem("radar");rc.remove();box.querySelector("#rt").textContent=T("Search ended","খোঁজা শেষ")}};
 tick();timer=setInterval(tick,5000)}
if(typeof db!=="undefined"&&db){const rpc=db.rpc.bind(db);db.rpc=(n,a)=>{const q=rpc(n,a);return n==="create_request"||n==="org_post"?q.then(r=>{if(!r.error&&typeof r.data==="string")radar(r.data);return r}):q};pill()}
function gaps(){const home=document.querySelector("#donor")||(document.querySelector(".steps")?.closest("main"));if(!home)return;
 let s=document.getElementById("gaps");if(!s){s=document.createElement("section");s.id="gaps";home.append(s)}
 const rows=[["🩸","Whole blood","হোল ব্লাড","56 days","৫৬ দিন"],["🔴","Double red cells","ডাবল রেড সেল","112 days","১১২ দিন"],["🟡","Platelets","প্লাটিলেট","7 days (up to 24 a year)","৭ দিন (বছরে ২৪ বার)"],["💧","Plasma","প্লাজমা","28 days (up to 13 a year)","২৮ দিন (বছরে ১৩ বার)"]];
 s.innerHTML=`<h2>${T("Typical gap between donations","রক্তদানের সাধারণ বিরতি")}</h2><div class="gaps">${rows.map(r=>`<div><i>${r[0]}</i><b>${T(r[1],r[2])}</b><span>${T(r[3],r[4])}</span></div>`).join("")}</div><p><small>${T("American Red Cross figures. Local centres may require longer, and LifeLink waits 120 days after a donation before alerting you. The blood centre decides.","আমেরিকান রেড ক্রসের তথ্য। স্থানীয় কেন্দ্রে বিরতি বেশি হতে পারে। LifeLink রক্তদানের পর ১২০ দিন বার্তা পাঠায় না।")}</small></p>`+
 (home.id==="donor"?`<p><small>${T("When you are alerted for a request, the requester sees your approximate area (or your exact point, if you turned that on) on a map, without your name. Your name and number appear only if you accept.","অনুরোধ পেলে আপনার আনুমানিক এলাকা (চালু করলে সঠিক স্থান) নাম ছাড়া ম্যাপে দেখা যায়। রাজি হলেই নাম ও নম্বর দেখা যায়।")}</small></p>`:"")}
gaps();document.getElementById("lang")?.addEventListener("click",()=>setTimeout(gaps))})();
