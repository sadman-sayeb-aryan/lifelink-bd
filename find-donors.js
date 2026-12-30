// Donors shown right under the Next button on Find blood. Numbers stay hidden until a donor accepts.
(()=>{const f=document.getElementById("fReq");if(!f||!db)return;
const T=(e,b)=>bn?b:e,E=f.elements;
const panel=Object.assign(document.createElement("section"),{className:"fd"});panel.setAttribute("aria-label","Donors");f.after(panel);
const ERR={PHONE_NUMBER_REQUIRED:["Save your mobile number in Account first.","আগে অ্যাকাউন্টে মোবাইল নম্বর দিন।"],DAILY_LIMIT:["You can ask 5 donors a day.","দিনে ৫ জন দাতাকে অনুরোধ করা যায়।"],ALREADY_ASKED:["You already asked this donor.","এই দাতাকে আগেই অনুরোধ করেছেন।"],DONOR_UNAVAILABLE:["This donor is not available now.","এই দাতা এখন প্রস্তুত নন।"]};
let list=[],sent=[],signed=null,phone=false,open="",failed=false,all_=false;
const fits=d=>{const r=E.group.value,c=E.component.value,a=d.slice(0,-1),b=r.slice(0,-1),rh=r.endsWith("+")||d.endsWith("-");
 return c==="red_cells"?canGive(d,r):c==="plasma"?a==="AB"||a===b||b==="O":a===b&&rh};
function draw(){
 const here=P[E.place.value]||P[0],pos=a=>P.find(p=>p[0]===a),km=a=>{const p=pos(a);return p?111*Math.hypot(p[2]-here[2],(p[3]-here[3])*.92):999};
 const rows=list.filter(d=>fits(d.grp)).sort((a,b)=>km(a.area)-km(b.area)||a.area.localeCompare(b.area)||b.ready-a.ready||a.name.localeCompare(b.name));
 const head=`<header><h2>${esc(E.group.value)} ${T("donors near","রক্তদাতা,")} ${esc(here[0])}</h2><p>${T("Nearest area first. A number appears only after the donor accepts.","কাছের এলাকা আগে। দাতা রাজি হলেই নম্বর দেখা যাবে।")}</p></header>`;
 const note=(en,b,href,len,lb)=>`<p class="empty">${T(en,b)}${href?`<br><a class="btn" href="${href}">${T(len,lb)}</a>`:""}</p>`;
 let body,area="";
 if(signed===false)body=note("Sign in to see donors and send requests.","দাতা দেখতে লগইন করুন।","account.html","Sign in","লগইন");
 else if(signed===null)body=note("Loading donors…","দাতা খোঁজা হচ্ছে…");
 else if(failed)body=note("Couldn’t load donors. Reload the page.","দাতা লোড হয়নি। পেজ রিলোড করুন।");
 else if(!phone)body=note("Save your mobile number to see donors.","দাতা দেখতে মোবাইল নম্বর দিন।","account.html","Add number","নম্বর দিন");
 else if(!rows.length)body=note("No registered donor matches this group yet. Finish the steps to send a blood request to matching donors.","এই গ্রুপের কোনো দাতা তালিকায় নেই। রক্তের অনুরোধ পাঠান।");
 else body=(all_?rows:rows.slice(0,8)).map(d=>{const s=sent.find(x=>x.donor===d.id&&(x.status==="pending"||x.status==="accepted"));
  const h=d.area===area?"":`<h3>${esc(area=d.area)}<span>${d.area===here[0]?T("Your area","আপনার এলাকা"):km(d.area)<999?`~${Math.max(1,Math.round(km(d.area)))} ${T("km","কিমি")}`:""}</span></h3>`;
  return h+`<article class="dr ${s?s.status:""}"><span class="drop">${esc(d.grp)}</span><div><b>${esc(d.name)}${d.verified?" ✓":""}</b>${s?.phone?`<a class="num" href="tel:${esc(s.phone)}">${esc(s.phone)}</a>`:`<span class="num hide">+880 1••• ••••••</span>`}</div><div class="act">${s?`<em>${s.status==="accepted"?T("Accepted","রাজি"):T("Requested","অনুরোধ করা হয়েছে")}</em>`:d.ready?`<button type="button" data-id="${d.id}">${T("Request","অনুরোধ")}</button>`:`<em>${T("Not available now","এখন প্রস্তুত নন")}</em>`}</div>${open===d.id&&!s?`<form data-id="${d.id}"><input name="note" minlength="5" maxlength="200" required value="${esc(msg())}" aria-label="${T("Message to donor","দাতাকে বার্তা")}"><button>${T("Send request","অনুরোধ পাঠান")}</button></form>`:""}</article>`}).join("")+(!all_&&rows.length>8?`<button type="button" class="alt more">${T(`Show all ${rows.length} donors`,`সব ${rows.length} জন দেখুন`)}</button>`:"");
 panel.innerHTML=head+`<div class="fd-body">${body}</div>`}
function msg(){const h=E.hospital.value==="other"?E.other.value:E.hospital.value;return(h?`Blood needed at ${h}`:`Blood needed near ${(P[E.place.value]||P[0])[0]}`).slice(0,200)}
async function load_(){if(signed){const [a,b,c]=await Promise.all([db.rpc("donor_directory"),db.rpc("my_contacts"),db.from("contacts").select("user_id").limit(1)]);
 failed=!!(a.error||b.error);list=a.data||[];sent=b.data?.sent||[];phone=!!c.data?.length}draw()}
panel.addEventListener("click",e=>{if(e.target.closest(".more")){all_=true;return draw()}const b=e.target.closest("button[data-id]");if(!b)return;open=open===b.dataset.id?"":b.dataset.id;draw();panel.querySelector("form input")?.focus()});
panel.addEventListener("submit",async e=>{e.preventDefault();const x=e.target,b=x.querySelector("button");b.disabled=true;
 const {error}=await db.rpc("ask_donor",{p_donor:x.dataset.id,p_note:x.note.value});
 if(error){b.disabled=false;return say(ERR[error.message]?T(...ERR[error.message]):error.message)}
 open="";say(T("Request sent. The number appears if the donor accepts.","অনুরোধ পাঠানো হয়েছে।"));load_()});
f.addEventListener("change",()=>{open="";draw()});f.addEventListener("click",e=>{if(e.target.closest("button"))setTimeout(draw)});
document.getElementById("lang").addEventListener("click",()=>setTimeout(draw));
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!open)load_()});
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{signed=!!s;load_()},0));draw()})();
