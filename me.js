// Email login, profile, donor dashboard, directions, privacy
(()=>{if(!db)return;
const guest=$(".guest"),member=$(".member");
guest.insertAdjacentHTML("beforeend",`<form id="fMail"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password (8+ characters)<input name="pw" type="password" minlength="8" autocomplete="current-password" required></label><button name="in">Sign in</button><button class="alt" name="up">Create account</button><button type="button" class="link" id="forgot">Forgot password?</button></form>`);
const f=$("#fMail"),back=location.href.split(/[?#]/)[0];
f.onsubmit=async e=>{e.preventDefault();const c={email:f.email.value,password:f.pw.value},up=e.submitter?.name==="up";
 const {data,error}=up?await db.auth.signUp({...c,options:{emailRedirectTo:back}}):await db.auth.signInWithPassword(c);
 say(error?error.message:up&&!data.session?"Check your email to confirm your account.":"Signed in.")};
$("#forgot").onclick=async()=>{if(!f.email.value)return say("Type your email first.");const {error}=await db.auth.resetPasswordForEmail(f.email.value,{redirectTo:back});say(error?error.message:"Check your email.")};
const box=document.createElement("div");box.id="dash";member.closest("section").append(box);
async function show(){
 box.innerHTML='<div class="skel"></div><div class="skel"></div>';
 const [{data:d,error},{data:trips}]=await Promise.all([db.rpc("my_data"),db.rpc("trips")]);
 if(error){box.innerHTML="";return say(error.message)}
 const p=d.profile||{},dn=d.donor,n=(d.donations||[]).length,badge=n>=10?"Gold donor":n>=5?"Silver donor":n?"Life saver":"No badge yet";
 const go=(a,o)=>`<a class="btn line" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${+a},${+o}">`;
 box.innerHTML=(dn?`<div class="item"><h2>Donor dashboard</h2><p><b>${n}</b> confirmed donations · ${badge}<br>${dn.available?"Available":dn.resume_on?"Paused until "+esc(dn.resume_on):"Unavailable"}${dn.last_donation?"<br>Last donation: "+esc(dn.last_donation):""}</p><label>Pause alerts until<input type="date" id="until"></label><button data-a="pause">Pause</button><button class="alt" data-a="resume">I am available</button></div>`:"")+
 (trips||[]).map(x=>`<div class="item"><b>${esc(x.hospital)}</b><br>${go(x.lat,x.lng)}Directions to hospital</a>`+
  (x.mine?`<button data-a="share" data-id="${x.request_id}">Share my location once</button>${x.d_lat?`<button class="alt" data-a="stop" data-id="${x.request_id}">Stop sharing</button>`:""}`
   :x.d_lat?go(x.d_lat,x.d_lng)+"Donor’s shared location</a>":"")+`</div>`).join("")+
 `<form id="fProf"><label>Full name<input name="full_name" maxlength="80" value="${esc(p.full_name||"")}"></label><label>Area<input name="area" maxlength="80" value="${esc(p.area||"")}"></label><label>Emergency contact<input name="emergency_contact" pattern="01[3-9][0-9]{8}" value="${esc(p.emergency_contact||"")}"></label><button>Save profile</button></form><p><button class="alt" data-a="export">Download my data</button></p>`;
 $("#fProf").onsubmit=async e=>{e.preventDefault();const {error}=await db.from("profiles").upsert({user_id:user.id,...Object.fromEntries(new FormData(e.target))});say(error?error.message:"Saved.")}}
box.onclick=async e=>{const {a,id}=e.target.dataset;if(!a)return;
 const call=async(fn,args)=>{const {error}=await db.rpc(fn,args);if(error)return say(error.message);show()};
 if(a==="pause"){if(!$("#until").value)return say("Choose a date.");call("pause_until",{d:$("#until").value})}
 else if(a==="resume")call("pause_until",{d:null});
 else if(a==="stop")call("share_location",{rid:id,p_lat:null,p_lng:null});
 else if(a==="share")navigator.geolocation.getCurrentPosition(g=>call("share_location",{rid:id,p_lat:g.coords.latitude,p_lng:g.coords.longitude}),()=>say("Location not allowed."),{enableHighAccuracy:true});
 else if(a==="export"){const {data}=await db.rpc("my_data");const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));l.download="my-lifelink-data.json";l.click()}};
let last;db.auth.onAuthStateChange((ev,s)=>setTimeout(async()=>{
 if(ev==="PASSWORD_RECOVERY"){const pw=prompt("New password (8+ characters)");if(pw){const {error}=await db.auth.updateUser({password:pw});say(error?error.message:"Password changed.")}}
 const id=s?.user?.id;if(id===last)return;last=id;id?show():box.innerHTML=""},0));
})();
