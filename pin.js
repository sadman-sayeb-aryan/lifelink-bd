// Donor opt-in for showing an exact point on the search map.
(()=>{const main=document.querySelector("main");if(!main||typeof db==="undefined"||!db)return;const T=(e,b)=>bn?b:e;
const form=document.getElementById("fDonor"),box=document.createElement("div");box.className="loc";
// sits inside the donor form, right above Save profile
if(form)form.insertBefore(box,form.querySelector("button:not([type=button])").closest("div"));else main.append(box);
async function draw(){const id=(await db.auth.getSession()).data.session?.user.id;box.hidden=!id;if(!id)return;
 const {data,error}=await db.from("donor_pins").select("lat").maybeSingle();if(error){box.hidden=true;return}
 box.innerHTML=`<label class="sw">${T("Share my location","আমার অবস্থান শেয়ার")}<input type="checkbox" role="switch" id="ps" ${data?"checked":""}></label>
 <p>${data?T("On. People whose blood request alerts you can see your exact point, even before you accept.","চালু। যাদের অনুরোধ আপনি পান, তারা রাজি হওয়ার আগেই আপনার সঠিক স্থান দেখতে পারেন।"):T("Off. Only your area is shown.","বন্ধ। শুধু এলাকা দেখানো হয়।")}</p>`;
 const sw=box.querySelector("#ps");
 sw.onchange=async()=>{const on=sw.checked,shown=new Promise(r=>setTimeout(r,450));
  const done=async msg=>{if(msg)say(msg);await shown;draw()},fail=msg=>{sw.checked=!on;sw.disabled=false;say(msg)};
  if(on&&!confirm(T("Strangers who send a blood request may see where you are standing now. Share your location?","অনুরোধকারী অপরিচিত ব্যক্তি আপনার এখনকার স্থান দেখতে পারেন। শেয়ার করবেন?"))){sw.checked=false;return}
  sw.disabled=true;
  if(!on){const {error}=await db.from("donor_pins").delete().eq("user_id",id);return error?fail(error.message):done(T("Location sharing is off.","অবস্থান শেয়ার বন্ধ।"))}
  navigator.geolocation.getCurrentPosition(async g=>{const {error}=await db.from("donor_pins").upsert({user_id:id,lat:g.coords.latitude,lng:g.coords.longitude});
   error?fail(T("Could not save. You must be inside Dhaka.","সংরক্ষণ হয়নি। ঢাকার ভেতরে থাকতে হবে।")):done(T("Location shared.","অবস্থান শেয়ার হয়েছে।"))},()=>fail(T("Location not allowed.","অবস্থানের অনুমতি নেই।")),{enableHighAccuracy:true})}}
db.auth.onAuthStateChange(()=>setTimeout(draw));document.getElementById("lang")?.addEventListener("click",()=>setTimeout(draw))})();
