(()=>{const T=(e,b)=>bn?b:e,list=document.getElementById("banks"),q=document.getElementById("bq");let rows=[],me=null,map=null,marks=[];
const el=(t,p)=>Object.assign(document.createElement(t),p);
const near=el("button",{type:"button"}),maps=el("a",{className:"call",target:"_blank",rel:"noopener"}),box=el("div",{hidden:true});box.style.cssText="height:280px;border-radius:14px;overflow:hidden;margin:12px 0";q.before(near,maps,box);
// saved exact point if an admin added one, otherwise the centre of the area
const at=r=>{if(r.lat!=null)return[r.lat,r.lng,true];const p=P.find(x=>x[0]===r.area);return p?[p[2],p[3],false]:null};
const km=a=>111*Math.hypot(a[0]-me[0],(a[1]-me[1])*.92);
function draw(){const s=q.value.trim().toLowerCase();q.placeholder=T("Search by area or name","এলাকা বা নাম দিয়ে খুঁজুন");near.textContent=T("📍 Find nearest to me","📍 আমার কাছের গুলো");
 maps.textContent=T("Search more blood banks on Google Maps","গুগল ম্যাপে আরও ব্লাড ব্যাংক");maps.href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(me?`blood bank near ${me[0]},${me[1]}`:"blood bank in Dhaka");
 const found=rows.filter(r=>(r.name+" "+r.area).toLowerCase().includes(s)).map(r=>({r,p:at(r)}));if(me)found.sort((a,b)=>(a.p?km(a.p):999)-(b.p?km(b.p):999));
 list.replaceChildren(...found.map(({r,p})=>{const c=el("div",{className:"bank"}),call=el("a",{className:"call",href:"tel:"+r.phone.replace(/[^+\d]/g,""),textContent:`${T("Call","কল করুন")} ${r.phone}`}),
  dir=el("a",{target:"_blank",rel:"noopener",textContent:T("Directions","যাওয়ার পথ"),href:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(r.lat!=null?`${r.lat},${r.lng}`:`${r.name}, ${r.address||r.area}, Dhaka`)}),
  rep=el("button",{type:"button",className:"alt",textContent:T("Wrong number?","নম্বর ভুল?")});
  rep.onclick=async()=>{const {error}=await db.from("blood_bank_reports").insert({bank_id:r.id});say(!error||error.code==="23505"?T("Thank you. We will check it.","ধন্যবাদ। আমরা যাচাই করব।"):T("Sign in to report a number.","জানাতে লগইন করুন।"))};
  const status=el("small",{textContent:r.checked_on?`${T("Last checked","শেষ যাচাই")}: ${r.checked_on}`:T("Not phone-checked by LifeLink. ","LifeLink ফোনে যাচাই করেনি। ")});
  if(!r.checked_on&&r.source_url?.startsWith("https://"))status.append(el("a",{href:r.source_url,target:"_blank",rel:"noopener",textContent:T("Number source","নম্বরের উৎস")}));
  c.append(el("b",{textContent:r.name}),el("div",{textContent:[me&&p?`${p[2]?"":"≈"}${km(p).toFixed(1)} km`:"",r.address||r.area,r.hours].filter(Boolean).join(" · ")}),call,dir,status,rep);return c}));
 if(!found.length)list.textContent=T("No blood bank listed here. Try Google Maps or the hospital blood bank. Emergency: 999.","তালিকায় নেই। গুগল ম্যাপ বা হাসপাতালে খোঁজ নিন। জরুরি: ৯৯৯।");
 if(map){marks.forEach(m=>m.remove());marks=found.filter(x=>x.p).map(({r,p})=>new maplibregl.Marker({color:"#C62828"}).setLngLat([p[1],p[0]]).setPopup(new maplibregl.Popup().setText(r.name+(p[2]?"":T(" (area only)"," (শুধু এলাকা)")))).addTo(map));
  if(me)marks.push(new maplibregl.Marker({color:"#1565C0"}).setLngLat([me[1],me[0]]).addTo(map))}}
function showMap(){if(!window.maplibregl)return;box.hidden=false;if(!map)map=new maplibregl.Map({container:box,style:"https://tiles.openfreemap.org/styles/liberty",center:[90.40,23.76],zoom:11});if(me)map.jumpTo({center:[me[1],me[0]],zoom:12.5});draw()}
near.onclick=()=>{if(!navigator.geolocation)return say(T("Location is not available.","অবস্থান পাওয়া যাচ্ছে না।"));
 navigator.geolocation.getCurrentPosition(g=>{me=[g.coords.latitude,g.coords.longitude];draw();showMap()},()=>say(T("Location not allowed. Search by area instead.","অনুমতি নেই। এলাকা দিয়ে খুঁজুন।")),{enableHighAccuracy:true,timeout:10000})};
q.oninput=draw;document.getElementById("lang")?.addEventListener("click",()=>setTimeout(draw));
document.head.append(el("link",{rel:"stylesheet",href:"https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css"}),el("script",{src:"https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js",onload:showMap}));
draw();if(db)db.from("blood_banks").select("*").eq("visible",true).order("area").then(({data,error})=>{if(error)list.textContent=error.message;else{rows=data;draw()}})})();
