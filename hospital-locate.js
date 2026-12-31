// Exact hospital position from OpenStreetMap (same data as the map tiles). Returns [lat,lng] or null.
const hospitalLocation=(()=>{const KEY="ll-osm-hospitals-v1";let job;
const ALIAS={"Bangabandhu Sheikh Mujib Medical University":["Bangladesh Medical University","BSMMU"],
 "Shaheed Suhrawardy Hospital":["Shaheed Suhrawardy Medical College Hospital"],
 "National Institute of Traumatology (NITOR)":["National Institute of Traumatology and Orthopaedic Rehabilitation","NITOR"],
 "Evercare Hospital Dhaka":["Evercare Hospital"],"Sir Salimullah Medical College Mitford Hospital":["Mitford Hospital"],
 "Madaripur Sadar Hospital":["Madaripur District Hospital","250 Bed District Hospital Madaripur","Sadar Hospital Madaripur"]};
// Whole-name match only: a partial match could send a donor to the wrong building.
const norm=s=>String(s).toLowerCase().replace(/\(.*?\)/g," ").replace(/&/g," and ").split(/[^a-z0-9]+/)
 .filter(w=>w&&!["hospital","ltd","limited","pvt","the","and","of"].includes(w)).sort().join(" ");
function load(){return job||=(async()=>{
 try{const c=JSON.parse(localStorage.getItem(KEY));if(c&&Date.now()-c.at<6048e5)return c.list}catch(e){}
 const boxes=["23.5,90.0,24.1,90.7"];if(window.EXTRA){const [s,n,w,e]=EXTRA.box;boxes.push(`${s},${w},${n},${e}`)}
 const q=`[out:json][timeout:20];(${boxes.map(b=>`nwr["amenity"="hospital"](${b});`).join("")});out center tags;`;
 const res=await fetch("https://overpass-api.de/api/interpreter?data="+encodeURIComponent(q),{signal:AbortSignal.timeout(25000)});
 if(!res.ok)throw new Error(res.status);
 const list=(await res.json()).elements.map(x=>{const t=x.tags||{};return{lat:x.lat??x.center?.lat,lng:x.lon??x.center?.lon,
  names:[t.name,t["name:en"],t.alt_name,t.old_name,t.official_name].filter(Boolean).flatMap(n=>n.split(";"))}});
 try{localStorage.setItem(KEY,JSON.stringify({at:Date.now(),list}))}catch(e){}
 return list})().catch(e=>{job=null;return[]})}
const find=async name=>{const want=new Set([name,...(ALIAS[name]||[])].map(norm));
 const hits=(await load()).filter(h=>h.names.some(n=>want.has(norm(n))));
 // two places far apart with the same name: do not guess
 if(!hits.length||hits.some(h=>Math.abs(h.lat-hits[0].lat)>.003||Math.abs(h.lng-hits[0].lng)>.003))return null;
 return[hits[0].lat,hits[0].lng]};
find.all=load;return find})();
