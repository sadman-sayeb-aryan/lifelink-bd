// Donor opt-in for showing an exact point on the search map.
(()=>{const main=document.querySelector("main");if(!main||typeof db==="undefined"||!db)return;const T=(e,b)=>bn?b:e;
const box=document.createElement("section");main.append(box);
async function draw(){const id=(await db.auth.getSession()).data.session?.user.id;box.hidden=!id;if(!id)return;
 const {data,error}=await db.from("donor_pins").select("lat").maybeSingle();if(error){box.hidden=true;return}
 box.innerHTML=`<h2>${T("Exact location on the map","ম্যাপে সঠিক স্থান")}</h2><p>${data?T("On. People whose blood request alerts you can see this exact point, even before you accept.","চালু। যাদের অনুরোধ আপনি পান, তারা রাজি হওয়ার আগেই এই স্থান দেখতে পারেন।"):T("Off. Only your area is shown.","বন্ধ। শুধু এলাকা দেখানো হয়।")}</p>
 <label class="check"><input type="checkbox" id="pc"> ${T("I understand strangers who send a request may see where I am standing when I save this.","আমি বুঝি, অনুরোধকারী অপরিচিত ব্যক্তি এই স্থান দেখতে পারেন।")}</label>
 <button type="button" id="ps">${data?T("Update my point","স্থান হালনাগাদ"):T("Show my exact location","আমার সঠিক স্থান দেখান")}</button> ${data?`<button type="button" class="alt" id="pr">${T("Turn off","বন্ধ করুন")}</button>`:""}`;
 box.querySelector("#ps").onclick=()=>{if(!box.querySelector("#pc").checked)return say(T("Tick the box first.","আগে টিক দিন।"));
  navigator.geolocation.getCurrentPosition(async g=>{const {error}=await db.from("donor_pins").upsert({user_id:id,lat:g.coords.latitude,lng:g.coords.longitude});
   say(error?T("Could not save. You must be inside Dhaka.","সংরক্ষণ হয়নি। ঢাকার ভেতরে থাকতে হবে।"):T("Saved.","সংরক্ষিত।"));draw()},()=>say(T("Location not allowed.","অবস্থানের অনুমতি নেই।")),{enableHighAccuracy:true})};
 const r=box.querySelector("#pr");if(r)r.onclick=async()=>{const {error}=await db.from("donor_pins").delete().eq("user_id",id);if(error)say(error.message);draw()}}
db.auth.onAuthStateChange(()=>setTimeout(draw));document.getElementById("lang")?.addEventListener("click",()=>setTimeout(draw))})();
