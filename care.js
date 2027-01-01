(()=>{if(!db)return;const T=(e,b)=>bn?b:e;
document.head.insertAdjacentHTML("beforeend",`<style>
.co{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}
.co-n{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}
.co-n div{background:var(--soft);border-radius:12px;padding:10px 4px;font-size:13px}.co-n b{display:block;font-size:22px}
.co-p{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--line)}
.co summary{min-height:44px;display:flex;align-items:center;font-weight:700}
.co ol{list-style:none;margin:0;padding:0 0 0 18px;border-left:2px solid var(--red)}
.co li{position:relative;padding:0 0 14px}.co li:before{content:"";position:absolute;left:-24px;top:6px;width:10px;height:10px;border-radius:50%;background:var(--red)}
.co small{display:block;color:var(--mute);font-size:13px}
#signin{display:none;align-items:center;min-height:44px;padding:0 14px;border-radius:99px;background:var(--red);color:#fff;font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap}
.guest-now #signin{display:inline-flex}
@media(max-width:720px){.tabs a{font-size:12px!important;min-height:48px;display:grid;place-items:center;padding:4px 2px!important;line-height:1.2}
 input,select,textarea{font-size:16px!important}
 .guest-now header>a[href="request.html"],.guest-now header #bell{display:none}}
@media(max-width:380px){header.w{padding-inline:10px!important;gap:6px!important}header b{font-size:16px!important}#signin{padding:0 10px}}
</style>`);
let signed=false;
function label(){document.body.classList.toggle("guest-now",!signed&&document.body.dataset.page!=="account");
 document.querySelectorAll('nav a[href="account.html"]').forEach(a=>{if(a.closest(".side-nav"))return;
  a.dataset.en=signed?"Account":"Sign in";a.dataset.bn=signed?"অ্যাকাউন্ট":"লগইন";a.textContent=bn?a.dataset.bn:a.dataset.en})}
db.auth.onAuthStateChange((_,s)=>{signed=!!s;setTimeout(label)});
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(label));
// Registered donors: menu opens their donor ID, and the donor form shows saved details
db.auth.onAuthStateChange((_,s)=>setTimeout(async()=>{if(!s)return;
 const{data:p}=await db.from("donor_profiles").select("*").eq("user_id",s.user.id).maybeSingle();if(!p)return;
 document.querySelectorAll('nav a[href="donor.html"]').forEach(a=>{if(a.closest(".menu,.side-nav"))return;a.href="card.html";a.dataset.en="Donor ID";a.dataset.bn="দাতা আইডি";a.textContent=bn?a.dataset.bn:a.dataset.en});
 const f=document.getElementById("fDonor");if(!f)return;const e=f.elements;
 e.name.value=p.display_name;e.group.value=p.abo+p.rh;e.last.value=p.last_donation||"";e.radius.value=p.radius_km;
 e.available.checked=p.available;e.consent.checked=p.consent_alerts;
 const o=[...e.place.options].find(o=>P[o.value]&&P[o.value][0]===p.area&&P[o.value][1]===p.district);if(o)e.place.value=o.value}));
// Donor coordination and timeline
const list=document.getElementById("list");if(!list)return;
const EV={backup_promoted:["Backup donor moved up","বিকল্প দাতা নিশ্চিত হলেন"],created:["Request created","অনুরোধ তৈরি"],donors_notified:["Donors notified","দাতাদের জানানো হয়েছে"],accepted:["Donor accepted","দাতা রাজি"],
 declined:["Donor declined","দাতা না বলেছেন"],withdrawn:["Donor withdrew","দাতা সরে গেছেন"],hospital_contacted:["Hospital contacted","হাসপাতালে যোগাযোগ"],
 on_way:["Donor on the way","দাতা আসছেন"],arrived:["Donor arrived","দাতা পৌঁছেছেন"],donation_confirmed:["Donation completed","রক্তদান সম্পন্ন"],
 request_updated:["Request updated","অনুরোধ হালনাগাদ"],request_fulfilled:["Request fulfilled","অনুরোধ পূরণ"],coordination_failed:["Did not work out","যোগাযোগ ব্যর্থ"],
 cancelled:["Request cancelled","অনুরোধ বাতিল"],closed:["Request closed","অনুরোধ বন্ধ"]};
const ROLE={confirmed:["Confirmed","নিশ্চিত"],backup:["Backup","বিকল্প"]},say2=p=>T(...p);
async function draw(card){const id=card.querySelector("[data-a][data-id]")?.dataset.id;if(!id)return;card.dataset.co=1;
 const {data:x,error}=await db.rpc("coordination",{rid:id});if(error||!x)return;
 const ev=x.events||[];if(x.expired_at)ev.push({event:"closed",at:x.expired_at});
 const box=document.createElement("div");box.className="co";
 box.innerHTML=(x.mine?`<div class="co-n">${[[x.contacted,"Contacted","যোগাযোগ"],[`${x.confirmed}/${x.units}`,"Confirmed","নিশ্চিত"],[`${x.backup}/${x.backups_wanted}`,"Backup","বিকল্প"]].map(([v,e,b])=>`<div><b>${v}</b>${T(e,b)}</div>`).join("")}</div>`+
  (x.people||[]).map(p=>`<div class="co-p"><span>${esc(p.name)}${p.progress?` · ${say2(EV[p.progress])}`:""}</span><b>${say2(ROLE[p.role])}</b></div>`).join("")+
  (!x.closed&&x.confirmed>=x.units&&x.backup>=x.backups_wanted?`<p>${T("Enough donors confirmed. New alerts are paused.","যথেষ্ট দাতা নিশ্চিত। নতুন বার্তা বন্ধ।")}</p>`:"")
  :x.my_role&&!x.closed?`<p><b>${x.my_role==="backup"?T("You are a backup donor. Please wait for a call before travelling.","আপনি বিকল্প দাতা। ফোন পাওয়ার পর রওনা দিন।"):T("You are a confirmed donor.","আপনি নিশ্চিত দাতা।")}</b></p>`:"")+
  `<details><summary>${T("Timeline","টাইমলাইন")}</summary><ol>${ev.map(e=>`<li>${EV[e.event]?say2(EV[e.event]):esc(e.event)}${e.n?` (${e.n})`:""}<small>${new Date(e.at).toLocaleString(bn?"bn-BD":"en-BD",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}</small></li>`).join("")}</ol></details>`;
 if(x.mine&&!x.closed&&!ev.some(e=>e.event==="hospital_contacted")){const b=document.createElement("button");b.type="button";b.className="alt";
  b.textContent=T("I contacted the hospital","হাসপাতালে যোগাযোগ করেছি");
  b.onclick=async()=>{b.disabled=true;const r=await db.rpc("hospital_contacted",{rid:id});if(r.error){b.disabled=false;return say(r.error.message)}box.remove();draw(card)};box.append(b)}
 card.append(box)}
const scan=()=>list.querySelectorAll(".item:not([data-co])").forEach(draw);
new MutationObserver(scan).observe(list,{childList:true});scan()})();
