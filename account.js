// Account page: sign in, profile, donor settings. Replaces me.js and auth.js.
(()=>{const root=document.getElementById("acc");if(!root||!db)return;
const back=location.href.split(/[?#]/)[0];
let up=false,recovery=false,D=null,photo="",seq=0;
const get=async q=>{const {data,error}=await q;if(error)throw error;return data};
const password=(label,auto)=>`<label>${label}<input name="pw" type="password" minlength="8" autocomplete="${auto}" required></label><label class="show"><input type="checkbox" data-show>${t("Show password","পাসওয়ার্ড দেখুন")}</label>`;

function guest(){return `<h1>${up?t("Join LifeLink BD","LifeLink BD-তে যোগ দিন"):t("Welcome back","আবার স্বাগতম")}</h1>
<div class="seg" role="tablist"><button type="button" role="tab" data-a="in" aria-selected="${!up}">${t("Sign in","লগইন")}</button><button type="button" role="tab" data-a="up" aria-selected="${up}">${t("Create account","অ্যাকাউন্ট খুলুন")}</button></div>
<form data-f="auth"><label>${t("Email","ইমেইল")}<input name="email" type="email" autocomplete="email" required></label>${password(t("Password (8+ characters)","পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"),up?"new-password":"current-password")}
<button>${up?t("Create my account","অ্যাকাউন্ট তৈরি করুন"):t("Sign in","লগইন")}</button>${up?"":`<button type="button" class="link" data-a="forgot">${t("Forgot password?","পাসওয়ার্ড ভুলে গেছেন?")}</button>`}</form>`}

const newPassword=()=>`<h1>${t("Set a new password","নতুন পাসওয়ার্ড দিন")}</h1><form data-f="pw">${password(t("New password (8+ characters)","নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"),"new-password")}<button>${t("Save password","পাসওয়ার্ড সংরক্ষণ")}</button></form>`;

function member(){const {profile:p,donor:d,contact:c,donations}=D,n=(donations||[]).length;
 const name=p?.full_name||d?.display_name||user.email;
 const badge=n>=10?t("Gold donor","গোল্ড দাতা"):n>=5?t("Silver donor","সিলভার দাতা"):n?t("Life saver","জীবন রক্ষাকারী"):"";
 const todo=[!c?.phone&&t("Add your mobile number to send requests.","অনুরোধ পাঠাতে মোবাইল নম্বর দিন।"),!photo&&t("Add a profile photo. Donors need one.","প্রোফাইল ছবি দিন। দাতাদের জন্য আবশ্যক।")].filter(Boolean);
 const tomorrow=new Date(Date.now()+864e5).toLocaleDateString("en-CA");
 const field=(label,name,value,extra)=>`<label>${label}<input name="${name}" value="${esc(value||"")}" ${extra}></label>`;
 const phone='type="tel" inputmode="numeric" maxlength="11" pattern="01[3-9][0-9]{8}" placeholder="01XXXXXXXXX"';
 return `<div class="box profile"><label class="photo">${photo?`<img src="${photo}" alt="">`:`<span class="none">+</span>`}<span>${t("Change photo","ছবি বদলান")}</span><input type="file" accept="image/*" data-photo></label>
 <h2>${esc(name)}</h2><p class="sub">${esc(user.email)}</p><div class="chips">${d?`<b>${esc(d.abo+d.rh)}</b><b>${n} ${t("donations","রক্তদান")}</b>`:""}${badge?`<b>${badge}</b>`:""}</div></div>
 ${todo.length?`<div class="box todo">${todo.map(x=>`<p>${x}</p>`).join("")}</div>`:""}
 <form data-f="me"><h2>${t("Personal details","ব্যক্তিগত তথ্য")}</h2>${field(t("Full name","পুরো নাম"),"full_name",p?.full_name,'maxlength="80" autocomplete="name"')}${field(t("Area you live in","আপনার এলাকা"),"area",p?.area,'maxlength="80"')}${field(t("Your mobile number","আপনার মোবাইল নম্বর"),"phone",c?.phone,phone+(c?.phone?" required":""))}${field(t("Emergency contact number","জরুরি যোগাযোগ নম্বর"),"emergency_contact",p?.emergency_contact,phone)}<button>${t("Save","সংরক্ষণ")}</button></form>
 ${d?`<form data-f="pause"><h2>${t("Donor settings","দাতা সেটিংস")}</h2><p><b>${d.available&&!d.resume_on?t("You are available to donate.","আপনি রক্ত দিতে প্রস্তুত।"):d.resume_on?t("Alerts paused until ","বার্তা বন্ধ থাকবে ")+esc(d.resume_on):t("You are not available.","আপনি এখন প্রস্তুত নন।")}</b></p>${d.last_donation?`<p class="sub">${t("Last donation","সর্বশেষ রক্তদান")}: ${esc(d.last_donation)}</p>`:""}
  ${d.available&&!d.resume_on?"":`<button type="button" data-a="resume">${t("I am available now","আমি এখন প্রস্তুত")}</button>`}<label>${t("Pause alerts until","কবে পর্যন্ত বন্ধ রাখবেন")}<input type="date" name="until" min="${tomorrow}" required></label><button class="alt">${t("Pause","বন্ধ রাখুন")}</button></form>`
 :`<div class="box"><h2>${t("Become a donor","রক্তদাতা হোন")}</h2><p class="sub">${t("Get requests from people near you.","কাছের মানুষের অনুরোধ পান।")}</p><a class="btn" href="donor.html">${t("Create donor profile","দাতা প্রোফাইল তৈরি করুন")}</a></div>`}
 <nav class="box menu">${[["activity",t("My activity","আমার কার্যক্রম")],["notifications",t("Notifications","নোটিফিকেশন")],d&&["card",t("My donor ID","আমার দাতা আইডি")],d&&["donor",t("Edit donor profile","দাতা প্রোফাইল সম্পাদনা")],["contact",t("Help and support","সহায়তা")],["privacy",t("Privacy","গোপনীয়তা")]].filter(Boolean).map(([h,l])=>`<a href="${h}.html">${l}</a>`).join("")}</nav>
 <button type="button" class="alt" data-a="export">${t("Download my data","আমার তথ্য ডাউনলোড")}</button><button type="button" class="alt" id="out" data-a="out">${t("Log out","লগআউট")}</button>
 <p>&nbsp;</p><details><summary>${t("Delete my account","আমার অ্যাকাউন্ট মুছুন")}</summary><div><p>${t("This permanently deletes your account and data. Type DELETE to confirm.","অ্যাকাউন্ট ও তথ্য স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে DELETE লিখুন।")}</p><label>DELETE<input data-confirm autocomplete="off" autocapitalize="characters"></label><button type="button" data-a="delete" disabled>${t("Delete permanently","স্থায়ীভাবে মুছুন")}</button></div></details>`}

function draw(){
 // keep what the person has typed when the language changes
 const typed=[...root.querySelectorAll("input[name]")].filter(i=>i.value!==i.defaultValue).map(i=>[i.closest("form").dataset.f,i.name,i.value]);
 document.title=(user?t("My profile","আমার প্রোফাইল"):t("Sign in","লগইন"))+" | LifeLink BD";
 root.innerHTML=recovery?newPassword():!user?guest():D?member():'<div class="skel"></div><div class="skel"></div>';
 typed.forEach(([f,n,v])=>{const i=root.querySelector(`form[data-f="${f}"] [name="${n}"]`);if(i)i.value=v})}

async function load(){const n=++seq,uid=user?.id;if(!uid){D=null;photo="";return draw()}
 draw();
 try{const [data,file]=await Promise.all([get(db.rpc("my_data")),db.storage.from("avatars").download(uid)]);if(n!==seq)return;
  if(photo)URL.revokeObjectURL(photo);photo=file.data?URL.createObjectURL(file.data):"";D=data;draw()}
 catch(x){if(n!==seq)return;say(x.message);root.innerHTML=`<div class="box">${t("Could not load. Check your connection.","লোড হয়নি। ইন্টারনেট দেখুন।")}<button type="button" data-a="retry">${t("Try again","আবার চেষ্টা")}</button></div>`}}

async function upload(file){if(!file)return;
 try{const im=await createImageBitmap(file),s=Math.min(im.width,im.height),c=Object.assign(document.createElement("canvas"),{width:400,height:400});
  c.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,400,400);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.85));
  const {error}=await db.storage.from("avatars").upload(user.id,blob,{upsert:true,contentType:"image/jpeg"});
  if(error)return say(error.message);say(t("Photo saved.","ছবি সংরক্ষিত।"));load()}
 catch{say(t("Choose a JPG or PNG photo.","JPG বা PNG ছবি দিন।"))}}

root.addEventListener("change",e=>{const el=e.target;
 if(el.matches("[data-show]"))el.closest("form").querySelector("[name=pw]").type=el.checked?"text":"password";
 if(el.matches("[data-photo]"))upload(el.files[0])});
root.addEventListener("input",e=>{if(e.target.matches("[data-confirm]"))root.querySelector("[data-a=delete]").disabled=e.target.value.trim().toUpperCase()!=="DELETE"});

root.addEventListener("submit",async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),b=f.querySelector("button:not([type=button])");b.disabled=true;
 try{
  if(f.dataset.f==="auth"){const c={email:v.email,password:v.pw};const data=await get(up?db.auth.signUp({...c,options:{emailRedirectTo:back}}):db.auth.signInWithPassword(c));
   say(up&&!data.session?t("Check your email to confirm your account.","অ্যাকাউন্ট নিশ্চিত করতে ইমেইল দেখুন।"):t("Signed in.","লগইন হয়েছে।"))}
  if(f.dataset.f==="pw"){await get(db.auth.updateUser({password:v.pw}));recovery=false;say(t("Password changed.","পাসওয়ার্ড বদলেছে।"));load()}
  if(f.dataset.f==="me"){const {phone,...rest}=v;await get(db.from("profiles").upsert({user_id:user.id,...rest}));
   if(phone)await get(db.from("contacts").upsert({user_id:user.id,phone}));
   say(t("Saved.","সংরক্ষিত।"));f.querySelectorAll("input").forEach(i=>i.defaultValue=i.value);load()}
  if(f.dataset.f==="pause"){await get(db.rpc("pause_until",{d:v.until}));say(t("Alerts paused.","বার্তা বন্ধ রাখা হয়েছে।"));f.reset();load()}
 }catch(x){say(x.message)}finally{b.disabled=false}});

root.addEventListener("click",async e=>{const el=e.target.closest("[data-a]");if(!el)return;const a=el.dataset.a;
 try{
  if(a==="in"||a==="up"){up=a==="up";return draw()}
  if(a==="retry")return load();
  if(a==="forgot"){const email=root.querySelector("[name=email]").value;if(!email)return say(t("Type your email first.","আগে ইমেইল লিখুন।"));
   await get(db.auth.resetPasswordForEmail(email,{redirectTo:back}));return say(t("Check your email.","ইমেইল দেখুন।"))}
  if(a==="resume"){el.disabled=true;await get(db.rpc("pause_until",{d:null}));say(t("You are available.","আপনি প্রস্তুত।"));return load()}
  if(a==="export"){const data=await get(db.rpc("my_data"));const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));l.download="my-lifelink-data.json";return l.click()}
  if(a==="out"){await db.auth.signOut({scope:"local"});return location.reload()}
  if(a==="delete"){el.disabled=true;await get(db.rpc("delete_my_account"));await db.auth.signOut({scope:"local"});location.href="index.html"}
 }catch(x){el.disabled=false;say(x.message)}});

document.getElementById("lang").addEventListener("click",()=>setTimeout(draw));
draw();
let last;
db.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{user=s?.user||null;if(ev==="PASSWORD_RECOVERY"){recovery=true;last=user?.id;return draw()}
 const id=user?.id||null;if(id===last)return;last=id;load()},0));
})();
