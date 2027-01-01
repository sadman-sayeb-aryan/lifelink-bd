// A shared request link: see what is needed and say yes in one tap.
(()=>{const el=document.getElementById("help"),rid=new URLSearchParams(location.search).get("r");const T=(e,b)=>bn?b:e;
const ID=/^[0-9a-f-]{36}$/i;let busy=false;
async function draw(){
 if(!db)return el.textContent=T("Could not connect.","সংযোগ হয়নি।");
 const {data:r,error}=ID.test(rid||"")?await db.rpc("shared_request",{rid}):{data:null};
 if(error)return el.innerHTML=`<p>${T("Could not load. Check your connection.","লোড হয়নি। ইন্টারনেট দেখুন।")}</p>`;
 if(!r)return el.innerHTML=`<p>${T("This request was not found.","অনুরোধটি পাওয়া যায়নি।")}</p><a class="btn" href="index.html">LifeLink BD</a>`;
 const signed=!!(await db.auth.getSession()).data.session;
 const parts={whole:["Whole blood","হোল ব্লাড"],red_cells:["Red cells","লোহিত রক্তকণিকা"],platelets:["Platelets","প্লাটিলেট"],plasma:["Plasma","প্লাজমা"]};
 const act=!r.open?`<p><b>${T("This request is closed or already has enough donors. Thank you.","অনুরোধটি বন্ধ বা যথেষ্ট দাতা পাওয়া গেছে। ধন্যবাদ।")}</b></p>`
  :r.mine?`<p>${T("This is your request. Send this link to family and groups.","এটি আপনার অনুরোধ। লিংকটি পরিবার ও গ্রুপে পাঠান।")}</p>`
  :r.joined?`<p><b>${T("You accepted. The requester has your number.","আপনি রাজি হয়েছেন। অনুরোধকারী আপনার নম্বর পেয়েছেন।")}</b></p><a class="btn" href="activity.html?r=${rid}">${T("Open directions","দিকনির্দেশনা দেখুন")}</a>`
  :signed?`<p>${T("Accepting shares your name and phone with the requester.","রাজি হলে আপনার নাম ও ফোন অনুরোধকারী দেখবেন।")}</p><button type="button" id="yes">${T("I can donate","আমি দিতে পারব")}</button>`
  :`<a class="btn" href="account.html">${T("Sign in to donate","দিতে লগইন করুন")}</a><p class="sub">${T("Then open this link again.","তারপর লিংকটি আবার খুলুন।")}</p>`;
 el.innerHTML=`${r.priority==="critical"?`<p class="crit">🚨 ${T("CRITICAL","অতি জরুরি")}</p>`:""}<p class="grp">${esc(r.grp)}</p><h1>${esc(r.hospital)}</h1><p>${esc(r.area)}</p><p>${esc(T(...(parts[r.component]||[r.component,r.component])))} · ${+r.units} ${T("unit(s)","ব্যাগ")}</p><p><b>${T("Needed by","প্রয়োজন")}: ${esc(new Date(r.needed_by).toLocaleString(bn?"bn-BD":"en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))}</b></p>${act}
 ${r.open?share({...r,id:rid}):""}<p class="sub">${T("Never pay anyone for blood. The hospital decides who can donate.","রক্তের জন্য টাকা দেবেন না। কে দিতে পারবেন তা হাসপাতাল ঠিক করবে।")}</p>`;
 const yes=document.getElementById("yes");if(yes)yes.onclick=async()=>{if(busy)return;busy=yes.disabled=true;
  const {error}=await db.rpc("volunteer",{rid});busy=yes.disabled=false;
  if(error){say(error.message);if(error.message==="PHONE_NUMBER_REQUIRED")setTimeout(()=>location.href="account.html",1500);if(error.message==="NO_DONOR_PROFILE")setTimeout(()=>location.href="donor.html",1500);return}
  say(T("Thank you. The requester can now call you.","ধন্যবাদ। অনুরোধকারী এখন আপনাকে কল করতে পারবেন।"));draw()}}
document.head.insertAdjacentHTML("beforeend",`<style>.helpbox{max-width:440px;margin:16px auto;text-align:center}.helpbox .grp{display:inline-block;font-size:44px;font-weight:800;color:#fff;background:#b3001b;border-radius:20px;padding:6px 26px;margin:8px 0}.helpbox h1{font-size:24px;margin:8px 0}.helpbox .crit{font-weight:800;color:#b3001b;font-size:20px;margin:0}.helpbox>button,.helpbox>.btn{display:block;width:100%;box-sizing:border-box;min-height:54px;margin:12px 0;font-size:17px}</style>`);
draw();document.getElementById("lang").addEventListener("click",()=>setTimeout(draw))})();
