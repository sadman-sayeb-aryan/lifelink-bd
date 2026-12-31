// Admin panel. Every read and action is checked again by the database (is_admin()),
// so nothing here is trusted for security. All user text goes in as text, never HTML.
(()=>{
const root=document.getElementById("root");
// Never run inside another site's frame
if(top!==self){root.textContent="";return}
const db=window.supabase?.createClient("https://yjvheupupqnjxohpzpdy.supabase.co","sb_publishable_8ep-xEoMGm90mzNmAs4aIg_PQUn4ggo");
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e};
// Icons are fixed strings written here, never user data
const ICONS={Overview:'<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',Donors:'<path d="M12 3s7 7.200 7 11.500a7 7 0 11-14 0C5 10.200 12 3 12 3z"/>',Requests:'<path d="M3 12h4l2-6 4 12 2-6h6"/>',
 Reports:'<path d="M5 21V4h11l-1 4 4 0v8H9l-4 0"/>',Donations:'<path d="M20 12v8H4v-8M2 8h20v4H2zM12 8v12M12 8S10 3 7.500 4.500 9 8 12 8zm0 0s2-5 4.500-3.500S15 8 12 8z"/>',Organisations:'<path d="M4 21V5l8-2v18M12 9l8 2v10M2 21h20M8 8v.1M8 12v.1M8 16v.1"/>',
 Blocked:'<circle cx="12" cy="12" r="9"/><path d="M5.600 5.600l12.800 12.800"/>',"Blood banks":'<path d="M3 21h18M5 21V7l7-4 7 4v14M12 9v6M9 12h6"/>',Support:'<path d="M21 12a8 8 0 01-8 8H4l2-3a8 8 0 1115-5z"/>',Assistant:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17v4M17 19h4"/>',
 Activity:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',Security:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',More:'<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>',
 refresh:'<path d="M20 12a8 8 0 11-2.300-5.700M20 3v5h-5"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',call:'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',mail:'<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>',
 check:'<path d="M5 12l5 5 9-10"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',photo:'<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="3.500"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',next:'<path d="M9 5l7 7-7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
const icon=name=>{const e=el("span");e.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;return e.firstChild};
const badgeIcon=(name,cls="")=>el("span",{className:"ic "+cls},icon(name));
const btn=(text,fn,cls="",ic="")=>el("button",{type:"button",className:"b "+cls,onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await fn(b)}catch(x){toast(x.message)}b.disabled=false}},ic&&icon(ic),text);
const link=(text,href,ic)=>el("a",{className:"b",href},icon(ic),text);
const tag=(text,cls="")=>el("span",{className:"tag "+cls,textContent:text});
const card=(...k)=>el("div",{className:"card"},...k),row=(...k)=>el("div",{className:"acts"},...k),sub=t=>el("p",{className:"sub",textContent:t}),p=t=>el("p",{textContent:t});
const tags=(...k)=>el("div",{className:"tags"},...k);
const h2=t=>el("h2",{textContent:t});
const initials=n=>(n||"?").trim().split(/\s+/).slice(0,2).map(w=>[...w][0]||"").join("").toUpperCase()||"?";
const who=(face,title,line)=>el("div",{className:"who"},face,el("div",{},el("b",{textContent:title}),sub(line)));
const av=(text,cls="")=>el("div",{className:"av "+cls,textContent:text});
const when=d=>d?new Date(d).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Dhaka"}):"";
const toastBox=el("div",{id:"toast",role:"status"});let timer;
const toast=m=>{toastBox.textContent=m;clearTimeout(timer);timer=setTimeout(()=>toastBox.textContent="",4000)};
// A slide-up sheet. Resolves when closed: by a button, the dark area or Escape.
function sheet(build){return new Promise(done=>{let value;const d=el("dialog",{className:"sheet"});const close=v=>{value=v;d.close()};
 d.append(el("div",{className:"grab"}),...build(close).filter(Boolean));d.onclose=()=>{d.remove();done(value)};d.onclick=e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)close()};
 document.body.append(d);d.showModal()})}
const sure=(title,note,label,cls="main")=>sheet(close=>[el("h3",{textContent:title}),note&&p(note),btn(label,()=>close(true),cls),btn("Cancel",()=>close(false))]);
const get=async q=>{const {data,error,count}=await q;if(error)throw new Error(error.message);return data??count};
const run=async(q,ok="Saved.")=>{await get(q);toast(ok)};

// Anyone who is not an admin sees an ordinary missing page
function notFound(){document.title="Page not found";root.replaceChildren(el("div",{className:"gone"},el("b",{textContent:"404"}),p("This page does not exist."),el("a",{href:"index.html",textContent:"Go to the home page"})))}

async function start(){
 if(!db)return notFound();
 const {data:{session}}=await db.auth.getSession();
 if(!session)return notFound();
 const {data:gate,error}=await db.rpc("admin_gate");
 if(error)return root.replaceChildren(el("div",{className:"gone"},p("Could not connect."),btn("Reload",()=>location.reload())));
 if(!gate?.member)return notFound();
 document.title="LifeLink BD admin";
 if(!gate.ok)return askCode();
 app()}

async function factor(){const d=await get(db.auth.mfa.listFactors());return d.totp.find(f=>f.status==="verified")}
function codeForm(label,done){const input=el("input",{className:"code",inputMode:"numeric",autocomplete:"one-time-code",maxLength:6,pattern:"[0-9]{6}",required:true,ariaLabel:"6-digit code",placeholder:"000000"});
 return el("form",{onsubmit:async e=>{e.preventDefault();try{await done(input.value.trim())}catch(x){input.value="";toast(x.message)}}},input,el("button",{className:"b main wide",textContent:label}))}
function askCode(){root.replaceChildren(el("div",{className:"lock"},badgeIcon("Security"),el("h1",{textContent:"Two-step check"}),p("Enter the 6-digit code from your authenticator app."),
 codeForm("Unlock",async code=>{const f=await factor();await get(db.auth.mfa.challengeAndVerify({factorId:f.id,code}));start()}),
 btn("Sign out",signOut,"wide")),toastBox)}
async function signOut(){await db.auth.signOut({scope:"local"});location.reload()}

// Sign out after 15 minutes without a touch or key press
let idle;const awake=()=>{clearTimeout(idle);idle=setTimeout(signOut,9e5)};

let view,title,refresher,current="Overview",stats={},seq=0;
const BADGE={Reports:"reports",Donations:"donations",Support:"tickets",Organisations:"orgs"};
const BAR=["Overview","Donors","Requests","Reports"],LABEL={Overview:"Home"};
const badge=name=>{const c=name==="More"?Object.keys(BADGE).filter(k=>!BAR.includes(k)).reduce((a,k)=>a+(stats[BADGE[k]]||0),0):stats[BADGE[name]];return c?el("i",{className:"n",textContent:c}):null};
function navButton(name,side){const b=el("button",{type:"button",onclick:()=>name==="More"?more():open(name)});b.dataset.go=name;b.dataset.side=side?"1":"";return b}
function paintNav(){root.querySelectorAll("[data-go]").forEach(b=>{const k=b.dataset.go,label=el("span",{textContent:LABEL[k]||k}),n=badge(k);b.replaceChildren(icon(k),label,...(n?[n]:[]));
 const on=k===current||(k==="More"&&!BAR.includes(current));on?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current")})}
async function more(){const name=await sheet(close=>[el("h3",{textContent:"More"}),el("div",{className:"tiles"},Object.keys(tabs).filter(k=>!BAR.includes(k)).map(k=>{const b=el("button",{type:"button",onclick:()=>close(k)},badgeIcon(k),k,badge(k));if(k===current)b.setAttribute("aria-current","page");return b})),
 link("Back to the website","index.html","Overview")]);if(name)open(name)}
function app(){
 ["pointerdown","keydown","scroll"].forEach(n=>addEventListener(n,awake,{passive:true}));awake();
 title=el("h1");view=el("div");
 refresher=el("button",{type:"button",className:"round",ariaLabel:"Refresh",onclick:()=>open(current)},icon("refresh"));
 root.replaceChildren(el("div",{className:"app"},el("nav",{className:"side"},el("strong",{textContent:"LifeLink admin"}),Object.keys(tabs).map(k=>navButton(k,true))),
  el("div",{},el("header",{className:"top"},title,refresher),el("main",{},view))),el("nav",{className:"bar"},[...BAR,"More"].map(k=>navButton(k))),toastBox);
 paintNav();open(current)}
async function open(name){
 const n=++seq,moved=name!==current;current=name;title.textContent=name==="Overview"?"Home":name;refresher.classList.add("spin");paintNav();
 if(moved||!view.hasChildNodes()){view.className="";view.replaceChildren(...[1,2,3].map(()=>el("div",{className:"skel"})));scrollTo(0,0)}
 try{
  stats=await get(db.rpc("admin_stats"));
  const nodes=await tabs[name]();if(n!==seq)return;view.className=moved?"in":"";view.replaceChildren(...[nodes].flat());paintNav()
 }catch(x){if(n!==seq)return;if(x.message==="NOT_ALLOWED")return start();view.replaceChildren(card(p("Could not load: "+x.message)))}
 finally{if(n===seq)refresher.classList.remove("spin")}}
const reload=()=>open(current);
const none=(t,ic="check")=>el("div",{className:"card empty"},badgeIcon(ic,"ok"),el("b",{textContent:t}));
// A search box or filter that only redraws the list, so typing is not interrupted
function listing(control,load){const list=el("div");let n=0;const draw=async()=>{const m=++n;if(!list.hasChildNodes())list.replaceChildren(el("div",{className:"skel"}));try{const items=await load();if(m===n)list.replaceChildren(...items)}catch(x){toast(x.message)}};draw();return {nodes:[control,list],draw}}
const searchBox=placeholder=>{const q=el("input",{type:"search",placeholder,ariaLabel:placeholder});return {q,box:el("div",{className:"search"},icon("search"),q)}};
function chips(options,start,pick){let value=start;const box=el("div",{className:"chips"},options.map(([v,l])=>el("button",{type:"button",textContent:l,onclick:e=>{value=v;[...box.children].forEach(c=>c.setAttribute("aria-pressed",c===e.currentTarget));pick()}})));
 [...box.children].forEach((c,i)=>c.setAttribute("aria-pressed",options[i][0]===start));return {box,value:()=>value}}

function donorCard(d,redraw){
 const face=av(initials(d.name));
 return card(who(face,d.name,`${d.area} · ${d.donations} donation(s)`),
  tags(tag(d.blood,"red"),tag(d.verified?"Verified":"Not verified",d.verified?"ok":"warn"),tag(d.available?"Available":"Paused",d.available?"ok":""),d.blocked?tag("Blocked","red"):null),
  sub([d.phone,d.email].filter(Boolean).join(" · ")),
  row(d.phone?link("Call","tel:"+d.phone,"call"):null,
   btn("Photo",async()=>{const {data}=await db.storage.from("avatars").download(d.id);if(!data)return toast("No photo.");face.replaceChildren(el("img",{alt:"Donor photo",src:URL.createObjectURL(data)}))},"","photo"),
   btn(d.verified?"Unverify":"Verify",async()=>{if(!d.verified&&!await sure(`Verify ${d.name}?`,"Only do this after checking their identity and phone number.","Verify"))return;await run(db.rpc("admin_set_verified",{who:d.id,v:!d.verified}),d.verified?"Verification removed.":"Verified.");await redraw()},d.verified?"":"main","check"),
   d.blocked?btn("Unblock",async()=>{await run(db.rpc("admin_act",{act:"unblock",target:d.id}),"Unblocked.");await redraw()})
    :btn("Block",async()=>{if(!await sure(`Block ${d.name}?`,"Their requests will be cancelled.","Block","danger"))return;await run(db.rpc("admin_act",{act:"block",target:d.id}),"Blocked.");await redraw()},"danger","Blocked")))}

function bankForm(b={name:"",area:"",address:"",phone:"",hours:"",source_url:"",checked_on:null,visible:true}){
 const fields={name:"Name",area:"Area",phone:"Phone",address:"Address",hours:"Opening hours",source_url:"Source web address"};
 const inputs=Object.fromEntries(Object.keys(fields).map(k=>[k,el("input",{value:b[k]||"",type:k==="phone"?"tel":"text"})]));
 const show=el("input",{type:"checkbox",checked:b.visible});
 const save=async extra=>{const r={visible:show.checked,...extra};for(const k in inputs)r[k]=inputs[k].value.trim()||null;
  if(!r.name||!r.area||!r.phone)return toast("Name, area and phone are required.");
  await run(b.id?db.from("blood_banks").update(r).eq("id",b.id):db.from("blood_banks").insert(r));await reload()};
 const today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"});
 return el("details",{className:"card"},el("summary",{},who(b.id?badgeIcon("Blood banks",b.checked_on?"ok":"warn"):badgeIcon("plus"),b.id?b.name:"Add a blood bank",b.id?`${b.area} · ${b.phone}`:"New entry"),
    b.id?tags(tag(b.checked_on?"Checked "+b.checked_on:"Not checked",b.checked_on?"ok":"warn"),b.visible?null:tag("Hidden")):null),
  ...Object.entries(fields).map(([k,l])=>el("label",{className:"f"},l,inputs[k])),
  el("label",{className:"c"},show,"Show on the site"),
  row(b.id?link("Call","tel:"+b.phone,"call"):null,btn("Save",()=>save(),"main","check"),
   b.id?btn("Delete",async()=>{if(await sure("Delete "+b.name+"?","This cannot be undone.","Delete","danger")){await run(db.from("blood_banks").delete().eq("id",b.id),"Deleted.");await reload()}},"danger","trash"):null),
  b.id?row(btn("I called it: mark checked today",()=>save({checked_on:today}))):null)}

function kbForm(k={title:"",body:"",url:"",published:true}){const t=el("input",{value:k.title,placeholder:"Title"}),b=el("textarea",{value:k.body,rows:3,placeholder:"Answer"}),u=el("input",{value:k.url||"",placeholder:"page.html"}),pub=el("input",{type:"checkbox",checked:k.published});
 return card(t,b,u,el("label",{className:"c"},pub,"Published"),row(btn("Save",async()=>{const r={title:t.value,body:b.value,url:u.value,published:pub.checked};await run(k.id?db.from("ai_kb").update(r).eq("id",k.id):db.from("ai_kb").insert(r));await reload()},"main"),
  k.id?btn("Delete",async()=>{if(await sure("Delete this answer?","","Delete","danger")){await run(db.from("ai_kb").delete().eq("id",k.id),"Deleted.");await reload()}},"danger"):null))}
const rows=t=>get(db.from(t).select("*").order("id",{ascending:false}).limit(100));

const tabs={
async Overview(){
 const s=stats,max=Math.max(1,...(s.week||[]).map(d=>d.n));
 const hour=+new Date().toLocaleString("en-GB",{hour:"2-digit",hour12:false,timeZone:"Asia/Dhaka"});
 const fig=(label,n,to)=>el("button",{type:"button",onclick:()=>to&&open(to)},el("b",{textContent:n}),el("span",{textContent:label}));
 const todo=[["Open reports",s.reports,"Reports"],["Donations to review",s.donations,"Donations"],["Support requests",s.tickets,"Support"],["Organisations waiting",s.orgs,"Organisations"],["Donors to verify",s.unverified,"Donors"],["Blood bank numbers to check",s.banks_unchecked,"Blood banks"]].filter(x=>x[1]);
 const stat=(label,n,ic,cls,to)=>el("button",{type:"button",className:"stat",onclick:()=>to&&open(to)},badgeIcon(ic,cls),el("b",{textContent:n}),el("span",{className:"t",textContent:label}));
 return [el("div",{className:"hero"},el("p",{textContent:new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Dhaka"})}),el("strong",{textContent:hour<12?"Good morning":hour<17?"Good afternoon":"Good evening"}),
    el("div",{className:"trio"},fig("Donors",s.donors,"Donors"),fig("Available",s.available,"Donors"),fig("Active requests",s.active,"Requests"))),
  h2("Needs attention"),todo.length?el("div",{className:"group"},todo.map(([label,n,to])=>el("button",{type:"button",className:"item",onclick:()=>open(to)},badgeIcon(to),el("span",{textContent:label}),el("i",{className:"n",textContent:n}),icon("next")))):none("All caught up"),
  h2("Community"),el("div",{className:"stats"},stat("Accounts",s.users,"Donors",""),stat("Requests fulfilled",s.fulfilled,"check","ok","Requests"),stat("Alerts turned on",s.push,"Activity","warn"),stat("Blocked",s.blocked,"Blocked","","Blocked")),
  h2("Requests, last 7 days"),card(el("div",{className:"chart"},(s.week||[]).map((d,i,a)=>el("div",{},el("span",{textContent:d.n}),el("i",{className:i===a.length-1?"on":"",style:`height:${Math.round(d.n/max*105)}px`}),el("span",{textContent:new Date(d.day+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short"})})))))]},
async Donors(){const {q,box}=searchBox("Name, group, area or phone");let wait;
 const f=chips([["all","All"],["unverified","Not verified"],["verified","Verified"],["available","Available"],["blocked","Blocked"]],"all",()=>l.draw());
 const l=listing(el("div",{},box,f.box),async()=>{const v=f.value();const data=(await get(db.rpc("admin_donors",{q:q.value}))).filter(d=>v==="all"||(v==="unverified"?!d.verified:d[v]));return data.length?data.map(d=>donorCard(d,l.draw)):[none("No donors here","search")]});
 q.oninput=()=>{clearTimeout(wait);wait=setTimeout(l.draw,300)};return l.nodes},
async Requests(){const f=chips(["active","fulfilled","expired","cancelled","all"].map(v=>[v,v[0].toUpperCase()+v.slice(1)]),"active",()=>l.draw());
 const l=listing(f.box,async()=>{const data=await get(db.rpc("admin_requests",{f:f.value()}));return data.length?data.map(r=>card(who(av(r.blood,"sq"),r.hospital,`${r.area} · ${r.units} bag(s) · ${r.component}`),
   tags(tag(r.state,r.state==="fulfilled"?"ok":r.state==="active"?"warn":""),r.priority!=="normal"?tag(r.priority,"red"):null,tag(`${r.alerted} alerted`),tag(`${r.accepted} accepted`,r.accepted?"ok":"")),
   sub(`Needed ${when(r.needed_by)} · posted ${when(r.created_at)}`),sub([r.phone,r.email].filter(Boolean).join(" · ")),
   row(r.phone?link("Call","tel:"+r.phone,"call"):null,r.state==="active"?btn("Cancel request",async()=>{if(!await sure("Cancel this request?","Alerted donors will be told.","Cancel request","danger"))return;await run(db.rpc("admin_cancel_request",{rid:r.id}),"Cancelled.");await l.draw()},"danger","x"):null))):[none("No requests here","Requests")]});
 return l.nodes},
async Reports(){const data=await get(db.rpc("admin_reports"));
 const act=(a,id,label,cls,ic)=>btn(label,async()=>{if(a!=="dismiss"&&!await sure("Block this user?","Their requests will be cancelled.","Block","danger"))return;await run(db.rpc("admin_act",{act:a,target:id}),"Done.");await reload()},cls,ic);
 return data.length?data.map(r=>card(who(badgeIcon("Reports"),r.hospital,`${r.reports} report(s) · ${r.status}`),p(r.reasons),sub([r.phone,r.email].filter(Boolean).join(" · ")),row(act("dismiss",r.request_id,"Dismiss","","check"),act("block_requester",r.request_id,"Block requester","danger","Blocked")))):none("No open reports")},
async Donations(){const data=await get(db.rpc("pending_donations"));
 const review=(id,ok)=>btn(ok?"Approve":"Reject",async()=>{if(!await sure(ok?"Approve this donation?":"Reject this donation?","",ok?"Approve":"Reject",ok?"main":"danger"))return;await run(db.rpc("review_donation",{rec:id,ok}),ok?"Approved.":"Rejected.");await reload()},ok?"main":"danger",ok?"check":"x");
 return data.length?data.map(d=>card(who(av(initials(d.name)),d.name,`${d.donated_on} · ${d.place}`),row(review(d.id,false),review(d.id,true)))):none("No donations waiting")},
async Organisations(){const data=(await get(db.rpc("admin_list"))).filter(x=>x.kind==="org");
 return data.length?data.map(o=>card(who(badgeIcon("Organisations"),o.label,"Waiting for approval"),row(btn("Approve",async()=>{if(!await sure(`Approve ${o.label}?`,"They can post up to 20 requests a day.","Approve"))return;await run(db.rpc("admin_act",{act:"approve",target:o.id}),"Approved.");await reload()},"main","check")))):none("No organisations waiting")},
async Blocked(){const data=(await get(db.rpc("admin_list"))).filter(x=>x.kind==="blocked");
 const q=el("input",{placeholder:"Email or 01XXXXXXXXX",ariaLabel:"Email or phone to block"});
 return [card(q,row(btn("Block account",async()=>{const v=q.value.trim();if(!v||!await sure("Block "+v+"?","Their requests will be cancelled.","Block","danger"))return;const n=await get(db.rpc("admin_block",{q:v}));toast(n?"Blocked.":"No matching account.");if(n)await reload()},"danger","Blocked"))),
  ...(data.length?data.map(x=>card(who(av(initials(x.label)),x.label,"Blocked"),row(btn("Unblock",async()=>{await run(db.rpc("admin_act",{act:"unblock",target:x.id}),"Unblocked.");await reload()})))):[none("Nobody is blocked")])]},
async "Blood banks"(){const data=await get(db.from("blood_banks").select("*").order("checked_on",{nullsFirst:true}).order("name"));const {q,box}=searchBox("Search blood banks");const cards=data.map(b=>[b,bankForm(b)]);
 q.oninput=()=>{const v=q.value.trim().toLowerCase();cards.forEach(([b,c])=>c.hidden=!`${b.name} ${b.area} ${b.phone}`.toLowerCase().includes(v))};
 return [box,bankForm(),...cards.map(x=>x[1])]},
async Support(){const data=await get(db.rpc("admin_tickets"));
 return data.length?data.map(x=>card(who(badgeIcon("Support",x.status==="open"?"warn":"ok"),x.category,`${x.email||"Deleted account"} · ${when(x.at)}`),p(x.message),
  row(x.email?link("Reply",`mailto:${encodeURIComponent(x.email).replace("%40","@")}?subject=${encodeURIComponent("LifeLink BD: "+x.category)}`,"mail"):null,
   btn(x.status==="open"?"Close":"Reopen",async()=>{await run(db.from("ai_tickets").update({status:x.status==="open"?"closed":"open"}).eq("id",x.id));await reload()},x.status==="open"?"main":"","check")))):none("No support requests","Support")},
async Assistant(){const [s,kb,log,fb]=await Promise.all([get(db.from("ai_settings").select("*").single()),rows("ai_kb"),rows("ai_log"),rows("ai_feedback")]);
 const on=el("input",{type:"checkbox",checked:s.enabled}),lim=el("input",{type:"number",value:s.daily_limit,min:0}),bl=el("textarea",{value:s.blocked||"",rows:2}),failed=log.filter(x=>x.status!=="ok");
 return [card(el("label",{className:"c"},on,"Assistant switched on"),el("label",{className:"f"},"Daily message limit",lim),el("label",{className:"f"},"Prohibited topics",bl),row(btn("Save",()=>run(db.from("ai_settings").update({enabled:on.checked,daily_limit:+lim.value,blocked:bl.value}).eq("id",1)),"main"))),
  h2("Saved answers"),kbForm(),...kb.map(kbForm),
  h2("Ratings"),...(fb.length?fb.map(f=>card(tag(f.helpful?"Helpful":"Unhelpful",f.helpful?"ok":"warn"),p("Q: "+f.question),p("A: "+f.answer))):[none("No ratings yet.")]),
  h2(`Failed messages (${failed.length} of the last ${log.length})`),...failed.slice(0,30).map(x=>card(sub(`${when(x.at)} · ${x.status}`)))]},
async Activity(){const data=await get(db.rpc("admin_audit"));
 return data.length?el("div",{className:"group"},data.map(a=>el("div",{className:"item"},badgeIcon("Activity"),el("span",{},a.action,sub(`${when(a.at)} · ${a.actor||"system"}${a.target?" → "+a.target:""}`))))):none("No admin actions yet","Activity")},
async Security(){
 const f=await factor(),box=el("div");
 const session=card(who(badgeIcon("Blocked"),"Sessions","Sign out here, or on every device."),row(btn("Sign out",signOut),btn("Everywhere",async()=>{if(await sure("Sign out on all devices?","This includes the one you are using.","Sign out everywhere","danger")){await get(db.auth.signOut({scope:"global"}));location.reload()}},"danger")));
 const head=card(who(badgeIcon("Security",f?"ok":"warn"),"Two-step sign-in",f?"A code from your authenticator app is required.":"Recommended: a stolen password would not be enough."),tags(tag(f?"On":"Off",f?"ok":"warn")),box);
 if(f)box.append(row(btn("Turn off",async()=>{if(!await sure("Turn off two-step sign-in?","Your password alone will open the admin panel.","Turn off","danger"))return;await get(db.auth.mfa.unenroll({factorId:f.id}));await db.auth.refreshSession();await reload()},"danger")));
 else box.append(row(btn("Set up two-step sign-in",async()=>{
  const all=await get(db.auth.mfa.listFactors());
  for(const old of all.all.filter(x=>x.status!=="verified"))await get(db.auth.mfa.unenroll({factorId:old.id}));
  const d=await get(db.auth.mfa.enroll({factorType:"totp",friendlyName:"LifeLink admin "+Date.now()}));
  box.replaceChildren(p("1. Scan this with Google Authenticator or Microsoft Authenticator."),el("img",{className:"qr",alt:"QR code for your authenticator app",src:d.totp.qr_code}),
   p("Using this phone? Copy the key and choose “Enter a setup key” in the app."),el("span",{className:"key",textContent:d.totp.secret}),
   row(btn("Copy key",async()=>{await navigator.clipboard.writeText(d.totp.secret);toast("Key copied.")})),p("2. Enter the 6-digit code the app shows."),
   codeForm("Turn on",async code=>{await get(db.auth.mfa.challengeAndVerify({factorId:d.id,code}));toast("Two-step sign-in is on.");await reload()}))},"main","Security")));
 return [head,session]}
};
start();
})();
