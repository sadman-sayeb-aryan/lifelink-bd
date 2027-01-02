// Notification centre, plus an honest "will I be alerted?" check for donors.
(()=>{if(typeof db==="undefined"||!db)return;
const T=(e,b)=>bn?b:e,box=document.getElementById("nstat"),list=document.getElementById("nlist"),main=document.querySelector("main");
const day=d=>new Date(d).toLocaleDateString(bn?"bn-BD":"en-GB",{day:"numeric",month:"short",year:"numeric"});
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const installed=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const supported="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
let signed=false,status=null,on=false,items=[],filter="all";

// every reason a donor would be skipped, in plain words
function checks(s){const c=[],add=(ok,yes,no,href,label)=>c.push({ok,text:ok?yes:no,href,label});
 const edit=T("Edit donor profile","দাতা প্রোফাইল সম্পাদনা");
 add(s.profile,T(`Donor profile: ${s.grp}, ${s.area}, up to ${s.radius} km`,`দাতা প্রোফাইল: ${s.grp}, ${s.area}, ${s.radius} কিমি পর্যন্ত`),T("You have no donor profile.","আপনার দাতা প্রোফাইল নেই।"),"donor.html",T("Become a donor","রক্তদাতা হোন"));
 if(!s.profile)return c;
 add(s.available,T("You are marked available","আপনি প্রস্তুত হিসেবে আছেন"),T("You are marked not available","আপনি এখন প্রস্তুত নন")+(s.resume_on?T(` until ${day(s.resume_on)}`,` (${day(s.resume_on)} পর্যন্ত)`):""),"activity.html",T("Change","বদলান"));
 add(!s.eligible_on,T("Enough time since your last donation","শেষ রক্তদানের পর যথেষ্ট সময় হয়েছে"),T(`You donated recently. Alerts start again on ${day(s.eligible_on)}.`,`সম্প্রতি রক্ত দিয়েছেন। ${day(s.eligible_on)} থেকে আবার বার্তা পাবেন।`),"donor.html",T("Wrong date? Edit","তারিখ ভুল? সম্পাদনা"));
 add(s.consent,T("You agreed to receive requests","অনুরোধ পেতে সম্মতি দিয়েছেন"),T("Request alerts are not allowed in your profile","প্রোফাইলে অনুরোধ পাওয়ার সম্মতি নেই"),"donor.html",edit);
 if(s.muted)add(false,"",T("Blood requests are muted below","রক্তের অনুরোধ নিচে বন্ধ করা আছে"));
 if(s.blocked)add(false,"",T("This account is blocked","অ্যাকাউন্টটি ব্লক করা"),"contact.html",T("Contact us","যোগাযোগ"));
 return c}

const li=c=>`<li class="${c.ok?"":"no"}"><span aria-hidden="true">${c.ok?"✓":"!"}</span><span>${esc(c.text)}${!c.ok&&c.href?` <a href="${c.href}">${esc(c.label)}</a>`:""}</span></li>`;

function paintStatus(){if(!box)return;
 if(!signed){box.innerHTML=`<div class="nbox"><a href="account.html">${T("Sign in to see your notifications.","নোটিফিকেশন দেখতে লগইন করুন।")}</a></div>`;return}
 if(!status)return;const c=checks(status),bad=c.filter(x=>!x.ok).length;
 const install=ios&&!installed?`<p><b>${T("iPhone: add the app first","আইফোন: আগে অ্যাপ যোগ করুন")}</b><br>${T("Open this site in Safari, tap Share, then Add to Home Screen. Open LifeLink from the new icon and turn alerts on.","Safari-তে সাইটটি খুলে Share চাপুন, তারপর Add to Home Screen। নতুন আইকন থেকে LifeLink খুলে বার্তা চালু করুন।")}</p>`:
  !supported?`<p>${T("This browser cannot show alerts. Open the site in Chrome.","এই ব্রাউজারে বার্তা চলে না। Chrome-এ খুলুন।")}</p>`:
  Notification.permission==="denied"?`<p>${T("Notifications are blocked. Open your browser or phone settings, allow them for LifeLink, then come back.","নোটিফিকেশন ব্লক করা আছে। ব্রাউজার বা ফোনের সেটিংসে LifeLink-এর অনুমতি দিন।")}</p>`:"";
 box.innerHTML=`<div class="nbox"><div class="nrow"><div><b>${T("Alerts on this phone","এই ফোনে বার্তা")}</b><p class="sub">${on?T("On. They arrive even when the site is closed.","চালু। সাইট বন্ধ থাকলেও আসবে।"):T("Off. You will only see requests when you open the site.","বন্ধ। সাইট না খুললে অনুরোধ দেখবেন না।")}</p></div><button type="button" class="nsw2" role="switch" aria-checked="${on}" aria-label="${T("Alerts on this phone","এই ফোনে বার্তা")}"><i></i></button></div>${on?"":install}${on?`<button type="button" class="alt" id="ntest">${T("Send me a test alert","পরীক্ষামূলক বার্তা পাঠান")}</button>`:""}</div>
 <div class="nbox"><b>${!status.profile?T("Donor alerts","দাতা বার্তা"):bad?T("You will not get new blood requests yet","আপনি এখন নতুন রক্তের অনুরোধ পাবেন না"):T("You can be alerted for blood requests","রক্তের অনুরোধের বার্তা আপনি পাবেন")}</b><ul class="nchecks">${c.map(li).join("")}</ul>${status.profile&&!bad?`<p class="sub">${T("Only requests your blood group can help, within your distance and the requester's search distance.","শুধু আপনার গ্রুপের সাথে মেলে এবং দূরত্বের ভেতরের অনুরোধ আসবে।")}</p>`:""}</div>`;
 box.querySelector(".nsw2").onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{on?await Push.disable():await Push.enable()}catch(x){say(x.message)}await load()};
 const test=box.querySelector("#ntest");if(test)test.onclick=async()=>{test.disabled=true;const {error}=await db.rpc("send_test_alert");say(error?(error.message.includes("TEST_WAIT")?T("Wait a minute, then try again.","এক মিনিট পরে চেষ্টা করুন।"):error.message):T("Sent. Close the site or lock your phone to see it.","পাঠানো হয়েছে। সাইট বন্ধ করে বা ফোন লক করে দেখুন।"));setTimeout(()=>{test.disabled=false;load()},4000)}}

const KIND={blood_needed:["🩸","Blood needed","রক্ত প্রয়োজন"],backup_needed:["🚨","You are now needed","এখন আপনাকে প্রয়োজন"],donor_accepted:["✅","A donor accepted","একজন দাতা রাজি"],donor_on_way:["🚗","Donor on the way","দাতা আসছেন"],donor_arrived:["🏥","Donor arrived","দাতা পৌঁছেছেন"],donor_withdrew:["↩️","A donor withdrew","দাতা সরে গেছেন"],request_cancelled:["✖️","Request cancelled","অনুরোধ বাতিল"],request_updated:["📝","Request updated","অনুরোধ হালনাগাদ"],request_fulfilled:["🎉","Request fulfilled","অনুরোধ পূরণ"],confirm_donation:["🤝","Confirm your donation","রক্তদান নিশ্চিত করুন"],contact_request:["📞","Someone asked for your number","কেউ আপনার নম্বর চাইছেন"],contact_accepted:["📞","A donor shared their number","দাতা নম্বর দিয়েছেন"],can_donate_again:["📅","You can donate again","আবার রক্ত দিতে পারেন"],test:["🔔","Test alert","পরীক্ষামূলক বার্তা"]};
const ago=d=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(d))/6e4)),n=x=>bn?x.toLocaleString("bn-BD"):x;return m<1?T("now","এখন"):m<60?T(`${m} min`,`${n(m)} মিনিট`):m<1440?T(`${Math.floor(m/60)} h`,`${n(Math.floor(m/60))} ঘণ্টা`):T(`${Math.floor(m/1440)} d`,`${n(Math.floor(m/1440))} দিন`)};
const target=n=>n.kind.startsWith("contact_")?"donors.html":n.kind==="test"?"":n.request_id?"activity.html?r="+n.request_id:"activity.html";
function paintList(){if(!list)return;if(!signed){list.innerHTML="";return}
 const rows=items.filter(n=>filter==="all"||!n.read_at),today=new Date().toDateString();let head="";
 list.innerHTML=rows.length?rows.map(n=>{const k=KIND[n.kind]||["🔔",n.kind,n.kind],h=new Date(n.created_at).toDateString()===today?T("Today","আজ"):T("Earlier","আগের");const title=h===head?"":`<h3>${head=h}</h3>`;
  return title+`<button type="button" class="nitem ${n.read_at?"":"new"}" data-id="${n.id}"><span class="ic" aria-hidden="true">${k[0]}</span><span><b>${esc((n.grp&&n.kind==="blood_needed"?n.grp+" · ":"")+T(k[1],k[2]))}</b>${n.hospital?`<small>${esc(n.hospital)}, ${esc(n.area)}</small>`:""}</span><time>${ago(n.created_at)}</time></button>`}).join(""):`<div class="nbox">${filter==="new"?T("Nothing unread.","সব পড়া হয়েছে।"):T("No notifications yet.","এখনও কোনো বার্তা নেই।")}</div>`}

async function paintPrefs(uid){const el=document.getElementById("npref");if(!el)return;if(!uid){el.innerHTML="";return}
 const {data:p}=await db.from("prefs").select("*").maybeSingle();
 const mute=(k,e,b)=>`<label class="check"><input type="checkbox" name="mute" value="${k}" ${p?.muted?.includes(k)?"checked":""}> ${T(e,b)}</label>`;
 el.innerHTML=`<details class="nbox"><summary><b>${T("Quiet hours and muting","নীরব সময় ও বন্ধ রাখা")}</b></summary><form id="pf">${mute("blood_needed","Mute blood requests","রক্তের অনুরোধ বন্ধ রাখুন")}${mute("request_updated","Mute request updates","অনুরোধের আপডেট বন্ধ রাখুন")}${mute("can_donate_again","Mute donation reminders","রক্তদানের রিমাইন্ডার বন্ধ রাখুন")}<label>${T("Quiet from","নীরব সময় শুরু")}<input type="time" name="from" value="${p?.quiet_from?.slice(0,5)||""}"></label><label>${T("Quiet until","নীরব সময় শেষ")}<input type="time" name="to" value="${p?.quiet_to?.slice(0,5)||""}"></label><label class="check"><input type="checkbox" name="sos" ${!p||p.emergency_override?"checked":""}> ${T("Still ring for critical requests","অতি জরুরি অনুরোধে তবুও বাজুক")}</label><button>${T("Save","সংরক্ষণ")}</button></form></details>`;
 el.querySelector("form").onsubmit=async e=>{e.preventDefault();const f=e.target;const {error}=await db.from("prefs").upsert({user_id:uid,muted:[...f.querySelectorAll("[name=mute]:checked")].map(i=>i.value),emergency_override:f.sos.checked,quiet_from:f.from.value||null,quiet_to:f.to.value||null});say(error?error.message:T("Saved.","সংরক্ষিত।"));load()}}

// on My activity and Donor pages: one line saying why alerts would not reach this person
function paintWarning(){if(box||!main)return;document.querySelector(".nwarn")?.remove();if(!signed||!status?.profile)return;
 const bad=checks(status).find(c=>!c.ok),text=bad?bad.text:!on?T("Alerts are off on this phone. You will miss requests when the site is closed.","এই ফোনে বার্তা বন্ধ। সাইট বন্ধ থাকলে অনুরোধ মিস করবেন।"):"";
 if(!text)return;const a=document.createElement("a");a.className="nwarn w";a.href="notifications.html";a.textContent="🔔 "+text+" →";main.prepend(a)}

let uid=null;
async function load(){const {data}=await db.auth.getSession();uid=data.session?.user.id||null;signed=!!uid;
 try{on=!!(await Push.get())}catch{on=false}
 if(signed){const [s,n]=await Promise.all([db.rpc("my_alert_status"),list?db.rpc("my_notifications"):{data:[]}]);status=s.data;items=n.data||[]}
 paintStatus();paintList();paintWarning()}

if(list){list.onclick=async e=>{const b=e.target.closest("[data-id]");if(!b)return;const n=items.find(x=>String(x.id)===b.dataset.id);if(!n.read_at)await db.rpc("mark_read",{p_id:n.id});const to=target(n);if(to)location.href=to;else load()};
 document.getElementById("nread").onclick=async()=>{const {error}=await db.rpc("mark_read",{});if(error)say(error.message);load()};
 document.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll("[data-f]").forEach(x=>{x.setAttribute("aria-pressed",x===b);x.classList.toggle("alt",x!==b)});paintList()})}
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data==="push")load()});
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(()=>{load();paintPrefs(uid)}));
db.auth.onAuthStateChange(()=>setTimeout(async()=>{await load();paintPrefs(uid)},0));
setTimeout(load,2500)})();
