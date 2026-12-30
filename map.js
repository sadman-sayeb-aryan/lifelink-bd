var H="Dhaka Medical College Hospital|Shahbag;Bangabandhu Sheikh Mujib Medical University|Shahbag;BIRDEM General Hospital|Shahbag;Sir Salimullah Medical College Mitford Hospital|Islampur;Shaheed Suhrawardy Hospital|Agargaon;Mugda Medical College Hospital|Mugda;Kurmitola General Hospital|Cantonment;Kuwait Bangladesh Friendship Government Hospital|Uttara Sector 1-6;National Institute of Cardiovascular Diseases|Agargaon;National Institute of Kidney Diseases and Urology|Agargaon;National Institute of Neurosciences|Agargaon;National Institute of Traumatology (NITOR)|Agargaon;National Institute of Ophthalmology|Agargaon;National Institute of Cancer Research|Mohakhali;National Institute of Diseases of the Chest|Mohakhali;Infectious Diseases Hospital|Mohakhali;National Institute of Mental Health|Agargaon;Sheikh Hasina National Institute of Burn and Plastic Surgery|Shahbag;Dhaka Shishu Hospital|Agargaon;Combined Military Hospital (CMH)|Cantonment;Central Police Hospital|Rajarbagh;Railway General Hospital|Kamalapur;Sarkari Karmachari Hospital|Gulistan;Institute of Child and Mother Health|Matuail;Government Unani and Ayurvedic Hospital|Mirpur 14;Square Hospital|Panthapath;Evercare Hospital Dhaka|Bashundhara R/A;United Hospital|Gulshan 2;Labaid Specialized Hospital|Dhanmondi;Labaid Cardiac Hospital|Dhanmondi;Ibn Sina Hospital|Dhanmondi;Popular Medical College Hospital|Dhanmondi;Anwer Khan Modern Medical College Hospital|Dhanmondi;Bangladesh Medical College Hospital|Dhanmondi;Green Life Medical College Hospital|Green Road;Central Hospital|Green Road;Comfort Diagnostic and Hospital|Green Road;BRB Hospital|Panthapath;Samorita Hospital|Panthapath;Bangladesh Specialized Hospital|Shyamoli;National Heart Foundation Hospital|Mirpur 2;Kidney Foundation Hospital|Mirpur 2;Delta Medical College Hospital|Mirpur 1;Dr. Sirajul Islam Medical College Hospital|Moghbazar;Ad-din Medical College Hospital|Moghbazar;Holy Family Red Crescent Medical College Hospital|Eskaton;Islami Bank Central Hospital|Kakrail;Islami Bank Hospital Motijheel|Motijheel;Khidmah Hospital|Khilgaon;Asgar Ali Hospital|Gandaria;Salahuddin Specialized Hospital|Tikatuli;Ibrahim Cardiac Hospital|Shahbag;Asian University Medical College Hospital|Turag;Uttara Adhunik Medical College Hospital|Uttara Sector 7-10;East West Medical College Hospital|Turag;Shaheed Monsur Ali Medical College Hospital|Uttara Sector 7-10;AMZ Hospital|Merul Badda;Japan East West Medical College Hospital|Turag;Universal Medical College Hospital|Mohakhali;Metropolitan Medical Centre|Mohakhali;Ayesha Memorial Specialised Hospital|Mohakhali;MH Samorita Medical College Hospital|Tejgaon;Impulse Hospital|Tejgaon Industrial Area;Al-Manar Hospital|Mohammadpur;Care Hospital|Mohammadpur;Dhaka Central International Medical College Hospital|Adabor;Northern International Medical College Hospital|Dhanmondi;Medical College for Women and Hospital|Uttara Sector 1-6;Dhaka Community Hospital|Moghbazar;Ispahani Islamia Eye Institute|Farmgate;Enam Medical College Hospital|Savar;Gonoshasthaya Samaj Vittik Medical College Hospital|Savar".split(";").map(x=>x.split("|")).concat(window.EXTRA?.hospitals||[]).sort();
(()=>{const sel=$("#hosp");if(!sel)return;
sel.innerHTML='<option value="">Choose a hospital</option><option value="other">Other (not in this list)</option>'+H.map(h=>`<option>${esc(h[0])}</option>`).join("");
const area=$("#fReq select[name=place]"),other=$("#other");let map,mark,seq=0;
function move(lat,lng,zoom){window.pin=[lat,lng];if(map){mark.setLngLat([lng,lat]);map.easeTo({center:[lng,lat],zoom:zoom||map.getZoom()})}}
function byArea(){const p=P[area.value];window.pinned=false;move(p[2],p[3],15)}
if(window.maplibregl){try{
 map=new maplibregl.Map({container:"map",style:"https://tiles.openfreemap.org/styles/liberty",center:[90.4,23.78],zoom:11,dragRotate:false,pitchWithRotate:false});
 map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}),"bottom-right");map.addControl(new maplibregl.FullscreenControl(),"top-right");
 mark=new maplibregl.Marker({draggable:true,color:"#C62828"}).setLngLat([90.4,23.78]).addTo(map);
 const set=ll=>{seq++;if(!inArea(ll.lat,ll.lng)){mark.setLngLat([window.pin[1],window.pin[0]]);return say("Please choose a place in the service area.")}window.pinned=true;move(ll.lat,ll.lng)};
 const pop=new maplibregl.Popup({offset:14,closeButton:false});
 map.addControl(new maplibregl.ScaleControl(),"bottom-left");
 map.on("load",()=>{
  for(const l of map.getStyle().layers){const k=l["source-layer"],id=l.id;try{
   if(l.type==="fill"&&k==="water")map.setPaintProperty(id,"fill-color","#62c4f5");
   if(l.type==="fill"&&(k==="park"||/grass|wood|park/.test(id)))map.setPaintProperty(id,"fill-color","#9fe08a");
   if(l.type==="line"&&k==="transportation"&&!/casing|rail|path/.test(id)){
    if(/motorway|trunk|primary/.test(id))map.setPaintProperty(id,"line-color","#ff9f43");
    else if(/secondary|tertiary/.test(id))map.setPaintProperty(id,"line-color","#ffd43b")}
  }catch(e){}}
  const src=Object.keys(map.getStyle().sources).find(n=>map.getStyle().sources[n].type==="vector");
  const base={source:src,"source-layer":"poi",filter:["==",["get","class"],"hospital"]};
  map.addLayer({...base,id:"hosp-dot",type:"circle",paint:{"circle-radius":9,"circle-color":"#C62828","circle-stroke-width":3,"circle-stroke-color":"#fff"}});
  map.addLayer({...base,id:"hosp-plus",type:"symbol",layout:{"text-field":"+","text-font":["Noto Sans Bold"],"text-size":16,"text-allow-overlap":true},paint:{"text-color":"#fff"}});
  map.on("mouseenter","hosp-dot",()=>map.getCanvas().style.cursor="pointer");
  map.on("mouseleave","hosp-dot",()=>map.getCanvas().style.cursor="")});
 map.on("click",e=>{
  const f=map.getLayer("hosp-dot")&&map.queryRenderedFeatures(e.point,{layers:["hosp-dot","hosp-plus"]})[0];
  if(!f){pop.remove();return set(e.lngLat)}
  const [lng,lat]=f.geometry.coordinates,name=f.properties["name:latin"]||f.properties.name;
  set({lat,lng});
  if(!name||window.pin[0]!==lat)return;
  const h=H.find(x=>x[0].toLowerCase()===name.toLowerCase());
  sel.value=h?h[0]:"other";$("#otherBox").hidden=!!h;other.required=!h;other.value=h?"":name;
  let near=0,best=1e9;P.forEach((p,i)=>{const d=(p[2]-lat)**2+(p[3]-lng)**2;if(d<best){best=d;near=i}});area.value=near;
  pop.setLngLat([lng,lat]).setText(name).addTo(map);say("Selected: "+name)});mark.on("dragend",()=>set(mark.getLngLat()))}catch(e){map=null}}
if(!map)$("#map").textContent="The map could not load. Reload the page or use another browser.";
area.onchange=byArea;byArea();
sel.onchange=async()=>{const n=++seq,name=sel.value,o=name==="other";$("#otherBox").hidden=!o;other.required=o;
 const h=H.find(x=>x[0]===name);if(h)area.value=P.findIndex(p=>p[0]===h[1]);byArea();if(!h)return;
 // 1. admin-checked pin, 2. OpenStreetMap, 3. ask the user to mark it
 const x=window.HP?.[name]||await hospitalLocation(name);if(n!==seq||sel.value!==name)return;
 if(x){window.pinned=true;move(x[0],x[1],17)}else say("Exact location not found. Tap the map to mark the hospital.")};
$("#gps").onclick=()=>{if(!navigator.geolocation)return say("Location is not available.");navigator.geolocation.getCurrentPosition(x=>{const {latitude:a,longitude:b}=x.coords;if(!inArea(a,b))return say("You appear to be outside the service area.");seq++;window.pinned=true;move(a,b,17)},()=>say("Could not get your location. Tap the map instead."))};
})();
