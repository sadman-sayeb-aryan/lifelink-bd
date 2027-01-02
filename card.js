// Donor ID: a real card to show or save, then availability, history and privacy.
(()=>{
const el=document.getElementById('card'),pid=new URLSearchParams(location.search).get('id'),T=(e,b)=>bn?b:e;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const date=d=>d?new Date(d).toLocaleDateString(bn?'bn-BD':'en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const num=n=>bn?Number(n).toLocaleString('bn-BD'):String(n);
async function call(f,a){const{data,error}=await db.rpc(f,a);if(error){say(error.message);throw error}return data}
const act=async(f,a)=>{await call(f,a);say(T('Saved.','সংরক্ষিত।'));load()};
let photo=null,run=0;

// the saved picture is drawn here, so it works offline and prints sharply
async function picture(d,qr){
 await document.fonts?.ready;
 const W=1011,H=638,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F=(w,s)=>`${w} ${s}px Manrope,"Hind Siliguri",sans-serif`;
 const box=(a,b,w,h2,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h2,r);x.arcTo(a+w,b+h2,a,b+h2,r);x.arcTo(a,b+h2,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
 const text=(s,a,b,font,col='#fff',max)=>{x.font=font;x.fillStyle=col;x.fillText(s,a,b,max)};
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#C3142D');g.addColorStop(.55,'#7A0A1E');g.addColorStop(1,'#3D0310');
 box(0,0,W,H,48);x.clip();x.fillStyle=g;x.fillRect(0,0,W,H);x.fillStyle='#ffffff12';x.beginPath();x.arc(W-90,30,270,0,7);x.fill();
 text('LifeLink BD',55,85,F(800,46));x.textAlign='right';text(T('BLOOD DONOR ID','রক্তদাতা আইডি'),W-55,80,F(700,27),'#ffffffd0');x.textAlign='left';
 x.save();x.beginPath();x.arc(150,228,95,0,7);x.clip();x.fillStyle='#ffffff26';x.fillRect(55,133,190,190);
 if(photo){const s=Math.min(photo.width,photo.height);x.drawImage(photo,(photo.width-s)/2,(photo.height-s)/2,s,s,55,133,190,190)}else{x.textAlign='center';text((d.name||'?')[0].toUpperCase(),150,255,F(800,80))}
 x.restore();x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.arc(150,228,95,0,7);x.stroke();
 text(d.name,280,215,F(800,54),'#fff',470);text(d.code+(d.checked?'  ✓ '+T('Verified','যাচাইকৃত'):''),280,265,F(600,31),'#ffffffd0',470);
 if(d.area)text(`${d.area}, ${d.district}`,280,310,F(600,29),'#ffffffd0',470);
 x.fillStyle='#fff';box(785,140,175,175,34);x.fill();x.textAlign='center';text(d.group,872,248,F(800,80),'#B3001B');text(T('BLOOD GROUP','রক্তের গ্রুপ'),872,292,F(700,19),'#555');x.textAlign='left';
 x.fillStyle='#ffffff40';x.fillRect(55,365,W-110,2);
 const cells=[[T('MEMBER SINCE','সদস্য'),date(d.since)],[T('VERIFIED DONATIONS','যাচাইকৃত রক্তদান'),d.count==null?'—':num(d.count)],[T('LAST DONATION','শেষ রক্তদান'),d.last?date(d.last):'—']];
 cells.forEach(([k,v],i)=>{const a=i===2?55:55+i*330,b=i===2?525:420;text(k,a,b,F(700,21),'#ffffffa8',300);text(v,a,b+42,F(800,34),'#fff',300)});
 if(qr){x.fillStyle='#fff';box(745,390,215,215,22);x.fill();x.drawImage(qr,757,402,191,191)}
 return c}

async function load(){
 const me=++run,d=await call('donor_card',{pid});if(me!==run)return;
 if(!d){el.innerHTML=`<div class="box"><p>${T('No profile to show. It may be private, or you need to <a href="account.html">sign in</a> and <a href="donor.html">register as a donor</a>.','দেখানোর মতো প্রোফাইল নেই। এটি ব্যক্তিগত হতে পারে, অথবা <a href="account.html">লগইন</a> করে <a href="donor.html">দাতা হিসেবে নিবন্ধন</a> করুন।')}</p></div>`;return}
 const n=d.count,shared=d.mine?d.privacy.is_public:true,url=location.origin+location.pathname+'?id='+d.public_id;
 const badges=[T('Registered donor','নিবন্ধিত দাতা'),n>0&&T('Donation verified','রক্তদান যাচাইকৃত'),d.checked&&T('Verified donor','যাচাইকৃত দাতা'),n>=5&&T('5 verified donations','৫টি যাচাইকৃত রক্তদান'),n>=10&&T('10 verified donations','১০টি যাচাইকৃত রক্তদান')].filter(Boolean);
 const next=d.last?new Date(Date.parse(d.last)+120*864e5):null,wait=next&&next>Date.now();
 let out=`<div class="idc"><header><span class="brand">LifeLink BD</span><span class="kind">${T('BLOOD DONOR ID','রক্তদাতা আইডি')}</span></header>
 <div class="who"><span class="pic">${h((d.name||'?')[0].toUpperCase())}<img id="ph" alt="" hidden></span><div><h2>${h(d.name)}</h2><p class="sub2">${h(d.code)}${d.checked?' ✓':''}${d.area?`<br>${h(d.area)}, ${h(d.district)}`:''}</p></div><div class="grp"><b>${h(d.group)}</b><small>${T('BLOOD GROUP','রক্তের গ্রুপ')}</small></div></div>
 <div class="foot"><dl><div><dt>${T('Member since','সদস্য')}</dt><dd>${date(d.since)}</dd></div><div><dt>${T('Status','অবস্থা')}</dt><dd>${d.available?T('Available','প্রস্তুত'):T('Not available','প্রস্তুত নন')}</dd></div></dl>${shared?`<div id="qr" title="${T('Scan to view this donor','স্ক্যান করে দাতা দেখুন')}"></div>`:''}</div></div>
 <div class="idact"><button type="button" id="save">⬇ ${T('Save card','কার্ড সংরক্ষণ')}</button>${shared?`<button type="button" class="alt" id="shr">${T('Share','শেয়ার')}</button><button type="button" class="alt" id="copy">${T('Copy link','লিংক কপি')}</button>`:''}</div>
 ${n==null?'':`<div class="stats3"><div><b>${num(n)}</b><span>${T('Donations','রক্তদান')}</span></div><div><b>${d.last?date(d.last).replace(/,? (\d{4}|[০-৯]{4})$/,''):'—'}</b><span>${T('Last donation','শেষ রক্তদান')}</span></div><div><b>${wait?date(next).replace(/,? (\d{4}|[০-৯]{4})$/,''):T('Now','এখনই')}</b><span>${T('Can donate','দিতে পারবেন')}</span></div></div>`}
 <div class="badges">${badges.map(b=>`<span>${b}</span>`).join('')}</div>`;
 if(d.mine){const p=d.privacy,done=[d.uid,d.area,d.last,d.state_at,n>0],pct=Math.round((2+done.filter(Boolean).length)/7*100);
  const ST={pending:['Waiting for check','যাচাইয়ের অপেক্ষায়'],approved:['Verified','যাচাইকৃত'],rejected:['Not accepted','গৃহীত হয়নি'],cancelled:['Cancelled','বাতিল'],completed:['Completed','সম্পন্ন']};
  out+=`<div class="box"><h3>${T('Availability','আপনি কি প্রস্তুত?')}</h3><div class="seg" role="tablist">${[['available',T('Available','প্রস্তুত')],['temp',T('Not for now','এখন নয়')]].map(([k,t])=>`<button type="button" role="tab" aria-selected="${(k==='available')===!!d.available}" data-s="${k}">${t}</button>`).join('')}</div><label>${T('Back on (optional)','কবে আবার (ঐচ্ছিক)')}<input type="date" id="back" value="${h(d.back||'')}"></label>${pct<100?`<p>${T(`Profile ${pct}% complete.`,`প্রোফাইল ${num(pct)}% সম্পূর্ণ।`)} <a href="donor.html">${T('Add details and photo','তথ্য ও ছবি দিন')}</a></p>`:`<p><a href="donor.html">${T('Edit details and photo','তথ্য ও ছবি সম্পাদনা')}</a></p>`}</div>
  <div class="box"><h3>${T('Donation history','রক্তদানের ইতিহাস')}</h3><ul class="tl">${d.records.map(r=>`<li><b>${h(r.place)}</b><small>${date(r.donated_on)} · ${T(...(ST[r.status]||[r.status,r.status]))}${r.status==='pending'?` <button type="button" class="link" data-x="${r.id}">${T('Cancel','বাতিল')}</button>`:''}</small></li>`).join('')||`<li><small>${T('No donations yet. Confirmed donations appear here.','এখনও রক্তদান নেই। নিশ্চিত রক্তদান এখানে দেখাবে।')}</small></li>`}</ul></div>
  <details class="box"><summary>${T('Add a donation made outside LifeLink BD','LifeLink BD-এর বাইরের রক্তদান যোগ করুন')}</summary><form id="don"><label>${T('Date','তারিখ')}<input type="date" name="d" max="${new Date(Date.now()+216e5).toISOString().slice(0,10)}" required></label><label>${T('Hospital or blood bank','হাসপাতাল বা ব্লাড ব্যাংক')}<input name="p" required minlength="3" maxlength="150"></label><button>${T('Send for verification','যাচাইয়ের জন্য পাঠান')}</button></form></details>
  <details class="box"><summary>${T('Privacy','গোপনীয়তা')}</summary>${[['is_public','Anyone with my link can see my card','লিংক থাকলে যে কেউ আমার কার্ড দেখতে পাবেন'],['show_photo','Show my photo','আমার ছবি দেখান'],['show_stats','Show my donation numbers','রক্তদানের সংখ্যা দেখান'],['show_area','Show my area','আমার এলাকা দেখান']].map(([k,e,b])=>`<label class="check"><input type="checkbox" data-k="${k}" ${p[k]?'checked':''}>${T(e,b)}</label>`).join('')}</details>`}
 el.innerHTML=out;
 let qr=null;
 if(shared&&window.QRCode){const q=document.getElementById('qr');new QRCode(q,{text:url,width:300,height:300});qr=q.querySelector('canvas')}
 document.getElementById('save').onclick=async()=>{const c=await picture(d,qr),a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=d.code+'.png';a.click()};
 if(shared){const copy=()=>navigator.clipboard.writeText(url).then(()=>say(T('Link copied.','লিংক কপি হয়েছে।')),()=>say(url));
  document.getElementById('copy').onclick=copy;
  document.getElementById('shr').onclick=()=>navigator.share?navigator.share({title:'LifeLink BD',text:T('My blood donor ID','আমার রক্তদাতা আইডি'),url}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(url),'_blank','noopener')}
 el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-selected',x===b));act('set_availability',{s:b.dataset.s,back:document.getElementById('back').value||null}).catch(load)});
 el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>act('cancel_donation',{rec:+b.dataset.x}));
 el.querySelectorAll('[data-k]').forEach(c=>c.onchange=async()=>{const{data:{user}}=await db.auth.getUser();const{error}=await db.from('donor_profiles').update({[c.dataset.k]:c.checked}).eq('user_id',user.id);error?say(error.message):load()});
 const f=document.getElementById('don');if(f)f.onsubmit=e=>{e.preventDefault();act('submit_donation',{d:f.d.value,p:f.p.value})};
 photo=null;
 if(d.uid){const{data}=await db.storage.from('avatars').download(d.uid);if(data&&me===run){const i=document.getElementById('ph');i.src=URL.createObjectURL(data);i.hidden=false;i.onload=()=>photo=i}}
 const q=await db.rpc('pending_donations');
 if(q.data?.length&&me===run){el.insertAdjacentHTML('beforeend','<div class="box"><h3>Admin: donations to review</h3>'+q.data.map(r=>`<p>${h(r.name)}, ${r.donated_on}, ${h(r.place)} <button data-r="${r.id}" data-ok="1">Approve</button> <button class="alt" data-r="${r.id}">Reject</button></p>`).join('')+'</div>');
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>act('review_donation',{rec:+b.dataset.r,ok:!!b.dataset.ok}))}
}
document.getElementById('lang')?.addEventListener('click',()=>setTimeout(load));
load();
})();
