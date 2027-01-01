(()=>{const $=s=>document.querySelector(s),B=(e,b)=>typeof bn!=="undefined"&&bn?b:e;
const make=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls||"",textContent:text||""});
document.head.insertAdjacentHTML("beforeend",`<style>
header.w>b{margin-right:auto!important;order:-2;min-width:0}header.w>nav{order:-1}
header.w>a[href="request.html"],header.w>#bell,header.w>#theme,header.w>#lang{box-sizing:border-box;height:40px!important;min-height:40px!important;margin:0!important;padding:0!important;display:flex!important;align-items:center;justify-content:center;flex:none;border-radius:12px;border:1.5px solid #e7b9bf;background:#fff;color:#b0102a;line-height:1}
header.w>a[href="request.html"],header.w>#bell,header.w>#theme{width:40px!important}
header.w>a[href="request.html"]{order:1}header.w>#bell{order:2}header.w>#theme{order:3}header.w>#lang{order:4;width:auto!important;min-width:56px;padding:0 10px!important;font-size:13px}
header.w>a[href="request.html"]:before{width:20px!important;height:20px!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;background:currentColor!important;-webkit-mask:var(--mag) center/contain no-repeat;mask:var(--mag) center/contain no-repeat}
header.w>a[href="request.html"]:after{content:none!important}header.w svg{width:20px;height:20px;display:block}
:root{--mag:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6.5'/%3E%3Cpath d='M15.5 15.5 21 21'/%3E%3C/svg%3E")}
.member>.pf-links{display:flex!important;flex-direction:column;align-items:stretch;gap:8px}
.member>.pf-links>a{display:block!important;width:100%!important;box-sizing:border-box;margin:0!important;text-align:left!important;padding:12px 14px}
#xmap{position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px;z-index:9;width:auto;padding:10px 16px;background:#C81932;color:#fff;border:0;border-radius:24px}
.member>*,#dash>.item,#fProf{background:var(--card,#fff);border:1px solid #e6395033;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 4px 14px #8f102512}
.member label,#fProf label{display:block;font-weight:600;font-size:14px;margin-bottom:10px}.member input:not([type=file]),#fProf input{width:100%;box-sizing:border-box;margin-top:4px}
.up-h{font-weight:700;font-size:17px;color:#C81932;margin:0 0 10px}.member>.up-h,.member>p:not(.pf-links){background:none;border:0;box-shadow:none;padding:0}
.up-bar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.up-bar button{width:auto;border-radius:24px;padding:8px 16px;background:transparent;color:#C81932;border:1px solid #C81932}.up-bar button[aria-pressed=true]{background:#C81932;color:#fff}.up-bar input{flex:1 1 100%}
#list>.up-card{background:var(--card,#fff);border:1px solid #e6395033;border-left:6px solid #C81932;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 4px 14px #8f102514;transition:transform .15s,box-shadow .15s;animation:upin .3s}
#list>.up-card:hover{transform:translateY(-2px);box-shadow:0 8px 22px #8f102526}#list>.up-past{border-left-color:#999;opacity:.8}@keyframes upin{from{opacity:0;transform:translateY(8px)}}
@media(prefers-reduced-motion:reduce){#list>.up-card{animation:none;transition:none}}</style>`);
// full-screen map exit
function sync(){$("#xmap")?.remove();const f=document.fullscreenElement||$(".maplibregl-pseudo-fullscreen");if(!f)return;
 const b=make("button","",B("✕ Exit map","✕ মানচিত্র বন্ধ"));b.id="xmap";b.type="button";
 b.onclick=()=>document.fullscreenElement?document.exitFullscreen():f.querySelector(".maplibregl-ctrl-shrink")?.click();f.append(b)}
document.addEventListener("fullscreenchange",sync);document.addEventListener("click",e=>{if(e.target.closest?.('[class*="maplibregl-ctrl-"]'))setTimeout(sync,100)});
// search radius
const req=$("#fReq");
if(req&&typeof db!=="undefined"&&db){const l=make("label","",B("Search radius","খোঁজার দূরত্ব")),s=make("select");s.id="xr";
 for(let k=1;k<=15;k++)s.add(new Option(k+" "+B("km","কিমি"),k));s.value=15;l.append(s);req.querySelector("button:not([type=button])")?.before(l);
 const me=async()=>(await db.auth.getSession()).data.session?.user.id;
 me().then(async id=>{if(!id)return;const {data}=await db.from("profiles").select("search_radius").eq("user_id",id).maybeSingle();if(data?.search_radius)s.value=data.search_radius});
 const keep=async()=>{const id=await me();if(!id)return;const {error}=await db.from("profiles").upsert({user_id:id,search_radius:+s.value});if(error)say(error.message)};
 s.onchange=keep}
// profile headings and clearer labels
const names={full_name:["Your full name","পুরো নাম"],area:["Area you live in","আপনার এলাকা"],emergency_contact:["Emergency contact number","জরুরি যোগাযোগ নম্বর"]};
function head(before,en,bang){before.prepend(make("p","up-h",B(en,bang)))}
function profile(){const f=$("#fProf");if(!f||f.dataset.up)return;f.dataset.up=1;head(f,"Personal details","ব্যক্তিগত তথ্য");
 for(const[n,[e,b]]of Object.entries(names)){const i=f.elements[n];if(i)i.parentNode.firstChild.textContent=B(e,b)}
 const ph=$("#fPhone");if(ph&&!ph.dataset.up){ph.dataset.up=1;head(ph,"Contact number","যোগাযোগ নম্বর")}}
// activity filters
const list=$("#list");let mode="all",q="";
const bar=make("div","up-bar"),find=make("input");find.type="search";find.placeholder=B("Search hospital or blood group","হাসপাতাল বা গ্রুপ খুঁজুন");
function filter(){const cards=[...list.children].filter(c=>c.classList.contains("up-card"));bar.hidden=!cards.length;
 const n={all:cards.length,open:0,past:0};
 cards.forEach(c=>{const past=!c.querySelector("button,[data-a]");c.classList.toggle("up-past",past);n[past?"past":"open"]++;
  c.hidden=(mode!=="all"&&(mode==="past")!==past)||!c.textContent.toLowerCase().includes(q)});
 bar.querySelectorAll("button").forEach(b=>{b.textContent=`${B(b.dataset.en,b.dataset.b)} (${n[b.dataset.m]})`;b.setAttribute("aria-pressed",b.dataset.m===mode)})}
if(list){for(const[m,e,b]of[["all","All","সব"],["open","Needs action","চলমান"],["past","Past","আগের"]]){const x=make("button");x.type="button";Object.assign(x.dataset,{m,en:e,b});x.onclick=()=>{mode=m;filter()};bar.append(x)}
 find.oninput=()=>{q=find.value.toLowerCase();filter()};bar.append(find);list.before(bar);bar.hidden=true;
 const cards=()=>{[...list.children].filter(c=>c.tagName==="DIV"||c.tagName==="ARTICLE").forEach(c=>c.classList.add("up-card"));filter()};
 new MutationObserver(cards).observe(list,{childList:true});cards()}
new MutationObserver(profile).observe(document.body,{childList:true,subtree:true});profile()})();
