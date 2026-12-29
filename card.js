const el=document.getElementById('card'),pid=new URLSearchParams(location.search).get('id');
const h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let timer;
const say=t=>{const m=document.getElementById('msg');m.textContent=t;m.hidden=!t;clearTimeout(timer);if(t)timer=setTimeout(()=>say(''),2500)};
say('');
async function call(f,a){const{data,error}=await db.rpc(f,a);if(error){say(error.message);throw error}return data}
const act=async(f,a)=>{await call(f,a);say('Saved');load()};
async function load(){
 const d=await call('donor_card',{pid});
 if(!d){el.innerHTML='<p>No profile to show. It may be private, or you need to <a href="account.html">sign in</a> and <a href="donor.html">register as a donor</a>.</p>';return}
 const n=d.count,state=d.available?'Available':d.state==='temp'?'Temporarily unavailable':'On break';
 const badges=['Registered donor',n>0&&'Donation verified',d.checked&&'Verified donor',n>=5&&'5 verified donations',n>=10&&'10 verified donations'].filter(Boolean);
 let out=`<div class="id"><img id="ph" alt="" hidden><div><h2>${h(d.name)}</h2><p>${d.code}${d.area?` · ${h(d.area)}, ${h(d.district)}`:''}<br>Member since ${d.since}</p></div><strong>${h(d.group)}</strong></div>
 <p>${badges.map(b=>`<span class="badge">${b}</span>`).join('')}</p>
 <p><b>${state}</b> (self-reported)${d.back?`, expected back ${d.back}`:''}${d.state_at?`. Updated ${d.state_at.slice(0,10)}`:''}</p>
 ${n==null?'':`<p>Verified donations: <b>${n}</b>. Last: <b>${d.last||'none yet'}</b></p>`}`;
 if(d.mine){const p=d.privacy,done=[d.uid,d.area,d.last,d.state_at,n>0];
  out+=`<p>Profile ${Math.round((2+done.filter(Boolean).length)/7*100)}% complete. <a href="donor.html">Edit details and photo</a></p>
  <h3>Availability</h3><p>${[['available','Available'],['temp','Temporarily unavailable'],['break','On break']].map(([k,t])=>`<button class="${k===(d.available?'available':d.state)?'':'alt'}" aria-pressed="${k===(d.available?'available':d.state)}" data-s="${k}">${t}</button>`).join(' ')}</p><label>Expected return (optional)<input type="date" id="back"></label>
  <h3>Donation history</h3><ul>${d.records.map(r=>`<li>${r.donated_on}, ${h(r.place)}: ${r.status}${r.status==='pending'?` <button class="link" data-x="${r.id}">Cancel</button>`:''}</li>`).join('')||'<li>No donations yet. Confirmed donations appear here automatically.</li>'}</ul>
  <details><summary>Add a donation made outside LifeLink BD</summary><form id="don"><label>Date<input type="date" name="d" required></label><label>Hospital or blood bank<input name="p" required minlength="3" maxlength="150"></label><button>Send for verification</button></form></details>
  <h3>Privacy</h3>${[['is_public','Anyone with my link can see my profile'],['show_photo','Show my photo'],['show_stats','Show my donation statistics'],['show_area','Show my area']].map(([k,t])=>`<label class="check"><input type="checkbox" data-k="${k}" ${p[k]?'checked':''}>${t}</label>`).join('')}`}
 if(d.mine?d.privacy.is_public:true){const u=location.origin+location.pathname+'?id='+d.public_id;
  out+=`<h3>Share</h3><div id="qr"></div><p><button id="copy">Copy link</button> <button class="alt" id="dl">Download QR</button> <a class="btn line" href="https://wa.me/?text=${encodeURIComponent(u)}">Share on WhatsApp</a></p>`;
  el.innerHTML=out;new QRCode(document.getElementById('qr'),{text:u,width:200,height:200});
  document.getElementById('copy').onclick=()=>navigator.clipboard.writeText(u).then(()=>say('Link copied'));
  document.getElementById('dl').onclick=()=>{const a=document.createElement('a');a.href=document.querySelector('#qr canvas').toDataURL();a.download=d.code+'.png';a.click()};
 }else el.innerHTML=out;
 if(d.uid){const{data}=await db.storage.from('avatars').download(d.uid);if(data){const i=document.getElementById('ph');i.src=URL.createObjectURL(data);i.hidden=false}}
 el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>act('set_availability',{s:b.dataset.s,back:document.getElementById('back').value||null}));
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>act('cancel_donation',{rec:+b.dataset.x}));
 el.querySelectorAll('[data-k]').forEach(c=>c.onchange=async()=>{const{data:{user}}=await db.auth.getUser();const{error}=await db.from('donor_profiles').update({[c.dataset.k]:c.checked}).eq('user_id',user.id);error?say(error.message):load()});
 const f=document.getElementById('don');if(f)f.onsubmit=e=>{e.preventDefault();act('submit_donation',{d:f.d.value,p:f.p.value})};
 const q=await db.rpc('pending_donations');
 if(q.data?.length){el.insertAdjacentHTML('beforeend','<h3>Admin: donations to review</h3>'+q.data.map(r=>`<p>${h(r.name)}, ${r.donated_on}, ${h(r.place)} <button data-r="${r.id}" data-ok="1">Approve</button> <button class="alt" data-r="${r.id}">Reject</button></p>`).join(''));
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>act('review_donation',{rec:+b.dataset.r,ok:!!b.dataset.ok}))}
}
load();
