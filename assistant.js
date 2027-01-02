(()=>{if(!window.db&&typeof db==="undefined")return;if(!db)return;
const isBn=()=>{const v=document.querySelector("#ll header select")?.value;return v==="bn"||v!=="en"&&typeof bn!=="undefined"&&!!bn},T=(e,b)=>isBn()?b:e;
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
document.head.append(el("style",{textContent:`#ll-w{position:fixed;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:999}#ll-w[hidden]{display:none}
#ll-w button{margin:0;padding:0;border:0;cursor:pointer;box-shadow:0 4px 14px #8f102566}
#ll-b{width:54px;height:54px;border-radius:50%;background:#C81932;color:#fff;font-weight:800;touch-action:none}
#ll-n{position:absolute;top:-8px;left:-8px;width:24px;height:24px;border-radius:50%;background:#fff;color:#8F1025}
#ll-w.min{right:0}#ll-w.min #ll-b{width:22px;height:44px;border-radius:12px 0 0 12px;font-size:9px;opacity:.75}#ll-w.min #ll-n{display:none}
#ll{position:fixed;right:16px;bottom:80px;z-index:999;width:min(380px,calc(100vw - 32px));height:min(580px,calc(100dvh - 100px));display:flex;flex-direction:column;background:#FFF1F2;color:#171923;border-radius:18px;overflow:hidden;box-shadow:0 12px 40px #8f102555}#ll[hidden]{display:none}
#ll header{background:#8F1025;color:#fff;padding:12px;display:flex;gap:8px;align-items:center}#ll header b{flex:1}#ll-acts{flex:none;display:flex;gap:6px;overflow-x:auto;padding:8px 10px;border-bottom:1px solid #e6395033;scrollbar-width:none}#ll-acts a{flex:none;font-size:13px;font-weight:700;text-decoration:none;background:#fff;color:#8F1025;border:1px solid #E63950;border-radius:99px;padding:7px 12px}#ll-acts a.sos{background:#b3001b;border-color:#b3001b;color:#fff}
#ll .sos-card{background:#b3001b;color:#fff;border-radius:14px;padding:12px;margin:0 0 10px;white-space:normal}#ll .sos-card b{display:block;margin-bottom:8px}#ll .sos-card a{display:inline-block;background:#fff;color:#b3001b;font-weight:800;text-decoration:none;border-radius:99px;padding:8px 14px;margin:0 6px 4px 0}
#ll .dots i{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#C81932;animation:ll-dot 1s infinite}#ll .dots i:nth-child(2){animation-delay:.15s}#ll .dots i:nth-child(3){animation-delay:.3s}@keyframes ll-dot{40%{transform:translateY(-6px)}}@media(prefers-reduced-motion:reduce){#ll .dots i{animation:none}}
#ll header img{width:28px;background:#fff;border-radius:50%}
#ll-log{flex:1;overflow:auto;padding:12px}#ll .m{background:#fff;padding:9px 12px;border-radius:14px 14px 14px 3px;margin:0 30px 10px 0;white-space:pre-wrap}#ll .u{background:#C81932;color:#fff;margin:0 0 10px 30px}#ll small{display:block;opacity:.7}#ll a{color:#8F1025;text-decoration:underline}
#ll button,#ll select{width:auto;margin:2px;padding:4px 9px;font-size:13px;background:#fff;color:#8F1025;border:1px solid #E63950;border-radius:14px}#ll form{display:flex;padding:8px;gap:6px;margin:0}#ll input{flex:1;margin:0;min-width:0;background:#fff;color:#171923}
#ll header{flex-wrap:wrap;justify-content:flex-start;position:relative;padding:10px 60px 10px 12px;padding-top:calc(10px + env(safe-area-inset-top))}
#ll header b{color:#fff!important}#ll header b:before{display:none!important}
#ll header select,#ll header button{width:auto!important;min-height:34px;height:34px;margin:0}
#ll header #ll-x{position:absolute;right:10px;top:calc(10px + env(safe-area-inset-top));width:42px!important;height:42px;border-radius:50%;font-size:20px;font-weight:800;padding:0}
#ll input{font-size:16px!important}
#ll,#ll *{box-sizing:border-box}#ll{margin:0;padding:0}#ll-log{min-height:0}
#ll>small{flex:none;display:block;width:100%;margin:0;padding:6px 14px;font-size:11px;line-height:1.35;text-align:center;white-space:normal;overflow-wrap:anywhere;border-top:1px solid #e6395033}
#ll form{flex:none;width:100%}#ll form button{flex:none}
@media(max-width:600px){#ll{right:12px;bottom:calc(80px + env(safe-area-inset-bottom));width:min(340px,calc(100vw - 24px));height:min(440px,65dvh)}#ll header{padding-top:10px}#ll header #ll-x{top:10px}#ll.kb>small{display:none}#ll.kb header select,#ll.kb header button:not(#ll-x){display:none}#ll.kb header{min-height:60px}}
html[data-theme=dark] #ll{background:#1c1215;color:#fbf3f4}html[data-theme=dark] #ll .m,html[data-theme=dark] #ll input,html[data-theme=dark] #ll textarea,html[data-theme=dark] #ll select,html[data-theme=dark] #ll button,html[data-theme=dark] #ll-acts a{background:#2b1c20;color:#fbf3f4}html[data-theme=dark] #ll .u{background:#C81932}html[data-theme=dark] #ll a{color:#ff8593}html[data-theme=dark] #ll header{background:#6e0d20}html[data-theme=dark] #ll-acts a.sos{background:#b3001b;color:#fff}html[data-theme=dark] #ll .sos-card a{color:#b3001b}
@media(max-width:600px){#ll{left:8px;right:8px;width:auto;height:min(600px,calc(100dvh - 96px));bottom:calc(86px + env(safe-area-inset-bottom))}}`}));
const log=el("div",{id:"ll-log",role:"log",ariaLive:"polite"}),lang=el("select",{ariaLabel:"Language",onchange:()=>relabel()},...[["auto","Auto"],["en","English"],["bn","বাংলা"]].map(([v,t])=>new Option(t,v)));
const input=el("input",{maxLength:600,ariaLabel:"Your question"}),send=el("button",{textContent:"Send"}),form=el("form",{},input,send);
const btn=(t,f)=>el("button",{type:"button",textContent:t,onclick:f});
const clearB=btn("",()=>{chat=[];save();draw()}),supportB=btn("",support),note=el("small"),acts=el("nav",{id:"ll-acts"});
const box=el("section",{id:"ll",hidden:true,ariaLabel:"LifeLink AI"},el("header",{},el("img",{src:"logo.svg",alt:""}),el("b",{textContent:"LifeLink AI"}),lang,clearB,supportB,Object.assign(btn("✕",toggle),{id:"ll-x",ariaLabel:"Exit assistant",title:"Exit"})),acts,log,note,form);
const fab=el("button",{id:"ll-b",type:"button",textContent:"24/7",ariaLabel:"Ask LifeLink AI (drag to move)"});
const mini=el("button",{id:"ll-n",type:"button",textContent:"–",ariaLabel:"Minimize AI button"}),wrap=el("div",{id:"ll-w"},fab);document.body.append(box,wrap);
let pos={};try{pos=JSON.parse(localStorage.llpos||"{}")}catch{}
delete pos.min;const keep=()=>{try{localStorage.llpos=JSON.stringify(pos)}catch{}};
function place(){wrap.classList.toggle("min",!!pos.min);if(pos.y==null)return;
 wrap.style.bottom="auto";wrap.style.right="auto";
 wrap.style.top=Math.max(10,Math.min(pos.y,innerHeight-64))+"px";
 wrap.style.left=(pos.min?document.documentElement.clientWidth-22:Math.max(10,Math.min(pos.x,document.documentElement.clientWidth-64)))+"px"}
let start,moved=false;
fab.onpointerdown=e=>{const r=wrap.getBoundingClientRect();start={x:e.clientX,y:e.clientY,l:r.left,t:r.top};moved=false;fab.setPointerCapture(e.pointerId)};
fab.onpointermove=e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)>6)moved=true;if(moved){pos.x=start.l+dx;pos.y=start.t+dy;place()}};
fab.onpointerup=fab.onpointercancel=()=>{start=null;keep()};
fab.onclick=()=>{if(moved){moved=false;return}if(pos.min){pos.min=false;keep();place()}else toggle()};
addEventListener("resize",place);place();
let chat=[],busy=false;try{chat=JSON.parse(sessionStorage.llchat||"[]")}catch{}
const save=()=>{try{sessionStorage.llchat=JSON.stringify(chat.slice(-20))}catch{}};
const vv=window.visualViewport;
function fit(){const kb=!!vv&&document.activeElement===input&&innerHeight-vv.height*vv.scale>120||!!vv&&document.activeElement===input&&matchMedia("(pointer:coarse)").matches&&vv.height<520;
 box.classList.toggle("kb",kb);
 box.style.bottom=kb?Math.max(0,innerHeight-vv.height-vv.offsetTop)+6+"px":"";
 box.style.height=kb?Math.min(440,vv.height-12)+"px":"";
 if(kb)log.scrollTop=log.scrollHeight}
vv?.addEventListener("resize",fit);vv?.addEventListener("scroll",fit);
input.addEventListener("focus",()=>setTimeout(fit,300));input.addEventListener("blur",()=>setTimeout(fit,200));
function toggle(){box.hidden=!box.hidden;wrap.hidden=!box.hidden;(box.hidden?fab:matchMedia("(pointer:coarse)").matches?box.querySelector("#ll-x"):input).focus();fit()}
box.onkeydown=e=>{if(e.key==="Escape")toggle()};
const PAGES={index:["Home","হোম"],about:["About","পরিচিতি"],account:["My account","আমার অ্যাকাউন্ট"],activity:["My activity","আমার কার্যক্রম"],contact:["Contact","যোগাযোগ"],donor:["Become a donor","রক্তদাতা হোন"],notifications:["Notifications","নোটিফিকেশন"],privacy:["Privacy Policy","গোপনীয়তা নীতি"],request:["Find blood","রক্ত খুঁজুন"],terms:["Terms","শর্তাবলি"],"blood-banks":["Blood banks","ব্লাড ব্যাংক"]};
// Text only ever goes in as text nodes, so a reply can't inject markup
function rich(d,text){text.split(/(\*\*[^*]+\*\*|\[[a-z-]+\.html(?:\?emergency=1)?\]|\b01[3-9]\d{8}\b|\b999\b)/).forEach(p=>{let x;
 if((x=p.match(/^\*\*([^*]+)\*\*$/)))d.append(el("b",{textContent:x[1]}));
 else if((x=p.match(/^\[([a-z-]+)\.html(\?emergency=1)?\]$/))&&PAGES[x[1]])d.append(el("a",{href:x[1]+".html"+(x[2]||""),textContent:T(...PAGES[x[1]])}));
 else if(/^(01[3-9]\d{8}|999)$/.test(p))d.append(el("a",{href:"tel:"+p,textContent:p}));
 else d.append(p.replace(/^[*-] /gm,"• "))})}
function bubble(m,i){const d=el("div",{className:"m"+(m.role==="user"?" u":"")});
 rich(d,m.content);d.append(el("small",{textContent:m.at||""}));
 if(m.role!=="user"&&m.role!=="a0"){const rate=h=>async e=>{e.target.disabled=true;const {error}=await db.from("ai_feedback").insert({question:(chat[i-1]?.content||"").replace(/\S+@\S+|\d{6,}/g,"…"),answer:m.content.slice(0,3900),helpful:h});e.target.textContent=error?T("Not saved","সংরক্ষণ হয়নি"):T("Thanks","ধন্যবাদ")};
  const copy=btn(T("Copy","কপি"),async()=>{try{await navigator.clipboard.writeText(m.content);copy.textContent=T("Copied","কপি হয়েছে")}catch{}});d.append(copy,btn("👍",rate(true)),btn("👎",rate(false)))}
 log.append(d)}
// Urgent words bring up the emergency steps at once, without waiting for the AI
const URGENT=/emergency|urgent|asap|right now|bleeding|accident|জরুরি|জরুরী|এখনই|রক্তক্ষরণ|দুর্ঘটনা|joruri|jaruri|ekhoni/i;
const sosCard=()=>el("div",{className:"sos-card",role:"alert"},el("b",{textContent:T("Emergency? Do these now. Don't wait for a chat reply.","জরুরি অবস্থা? এখনই এগুলো করুন। চ্যাটের উত্তরের অপেক্ষা করবেন না।")}),el("a",{href:"tel:999",textContent:T("📞 Call 999","📞 ৯৯৯-এ কল করুন")}),el("a",{href:"request.html?emergency=1",textContent:T("🚨 Emergency request","🚨 জরুরি অনুরোধ")}),el("a",{href:"blood-banks.html",textContent:T("🏥 Blood banks","🏥 ব্লাড ব্যাংক")}));
const STARTERS={"request.html":[["Which blood groups can I receive from?","আমি কোন কোন গ্রুপের রক্ত নিতে পারি?"],["What happens after I send a request?","অনুরোধ পাঠানোর পর কী হয়?"]],"donor.html":[["Who can usually donate blood?","সাধারণত কারা রক্ত দিতে পারেন?"],["Is my phone number public?","আমার ফোন নম্বর কি সবাই দেখে?"]],"activity.html":[["How can I get donors faster?","কীভাবে দ্রুত দাতা পাব?"],["What is a backup donor?","বিকল্প দাতা কী?"]]};
const COMMON=[["How can I request blood?","কীভাবে রক্তের অনুরোধ করব?"],["How do I become a donor?","কীভাবে রক্তদাতা হব?"],["Show blood banks near me","কাছের ব্লাড ব্যাংক দেখান"]];
function chips(){const here=location.pathname.split("/").pop();const row=el("div");[...(STARTERS[here]||[]),...COMMON].slice(0,4).forEach(([e,b])=>row.append(btn(T(e,b),()=>ask(T(e,b)))));return row}
function draw(){log.replaceChildren();bubble({role:"a0",content:T("Hello! I'm LifeLink AI. Ask me about requesting blood, donating, or blood banks.","আসসালামু আলাইকুম! আমি LifeLink AI। রক্ত চাওয়া, রক্ত দেওয়া বা ব্লাড ব্যাংক নিয়ে জিজ্ঞেস করুন।")});
 if(!chat.length)log.append(chips());
 chat.forEach((m,i)=>{bubble(m,i);if(m.role==="user"&&URGENT.test(m.content))log.append(sosCard())});log.scrollTop=log.scrollHeight}
function relabel(){clearB.textContent=T("Clear","মুছুন");supportB.textContent=T("Support","সহায়তা");send.textContent=T("Send","পাঠান");input.placeholder=T("Type your question","প্রশ্ন লিখুন");
 note.textContent=T("AI can be wrong. Don’t share personal or medical details; free AI providers may use messages. Emergency: 999.","AI ভুল করতে পারে। ব্যক্তিগত বা চিকিৎসার তথ্য দেবেন না; ফ্রি AI সেবা বার্তা ব্যবহার করতে পারে। জরুরি: ৯৯৯।");
 acts.replaceChildren(...[["request.html?emergency=1",T("🚨 Emergency","🚨 জরুরি"),"sos"],["tel:999","📞 999"],["request.html",T("Find blood","রক্ত খুঁজুন")],["donor.html",T("Donate","রক্ত দিন")],["blood-banks.html",T("Blood banks","ব্লাড ব্যাংক")]].map(([href,textContent,className=""])=>el("a",{href,textContent,className})));draw()}
async function ask(q){if(busy)return;if(q)chat.push({role:"user",content:q,at:new Date().toLocaleTimeString([],{timeStyle:"short"})});busy=true;send.disabled=true;save();draw();
 const wait=el("div",{className:"m dots",ariaLabel:T("Typing","লিখছে")},el("i"),el("i"),el("i"));log.append(wait);log.scrollTop=log.scrollHeight;
 let data,error;try{({data,error}=await db.functions.invoke("help-ai",{body:{messages:chat.filter(m=>m.role==="user"||m.role==="assistant").map(({role,content})=>({role,content})),lang:lang.value==="auto"&&typeof bn!=="undefined"&&bn?"bn":lang.value,page:location.pathname.split("/").pop()||"index.html"}}))}catch(x){error=x}
 busy=false;send.disabled=false;
 if(data?.reply){chat.push({role:"assistant",content:data.reply,at:new Date().toLocaleTimeString([],{timeStyle:"short"})});save();return draw()}
 wait.className="m";wait.textContent=error?.context?.status===429?T("The free AI limit is reached. Try later. These answers may help:","ফ্রি AI সীমা শেষ। পরে চেষ্টা করুন। এই উত্তরগুলো কাজে লাগতে পারে:"):T("The AI is unavailable right now. These answers may help:","AI এখন পাওয়া যাচ্ছে না। এই উত্তরগুলো কাজে লাগতে পারে:");
 const {data:kb}=await db.rpc("ai_faq");(kb||[]).forEach(k=>log.append(el("details",{className:"m"},el("summary",{textContent:k.title}),k.body)));
 log.append(btn(T("Retry","আবার চেষ্টা"),()=>ask()))}
async function support(){const {data:{session}}=await db.auth.getSession();log.replaceChildren();
 if(!session)return log.append(el("div",{className:"m",textContent:T("Sign in to send a support request, or email lifelink.bangladesh@gmail.com. It is not monitored around the clock.","সহায়তার অনুরোধ পাঠাতে লগইন করুন, অথবা lifelink.bangladesh@gmail.com-এ ইমেইল করুন। এটি সারাক্ষণ দেখা হয় না।")}),btn(T("Back","পিছনে"),draw));
 const cat=el("select",{},...[["Account","অ্যাকাউন্ট"],["Donor verification","দাতা যাচাই"],["Blood request","রক্তের অনুরোধ"],["Technical","কারিগরি"],["Privacy","গোপনীয়তা"],["Suspicious activity","সন্দেহজনক কাজ"],["General","সাধারণ"]].map(([e,b])=>new Option(T(e,b),e))),msg=el("textarea",{maxLength:1500,rows:5,ariaLabel:T("Describe the problem","সমস্যাটি লিখুন")});
 log.append(T("Reviewed later, not a live chat. Include how we can reach you.","পরে দেখা হবে, এটি লাইভ চ্যাট নয়। কীভাবে যোগাযোগ করব তা লিখুন।"),cat,msg,btn(T("Send request","অনুরোধ পাঠান"),async e=>{e.target.disabled=true;const {error}=await db.from("ai_tickets").insert({category:cat.value,message:msg.value});e.target.disabled=!error;log.append(el("p",{textContent:error?T("Not sent: write at least 5 characters and try again.","পাঠানো যায়নি: অন্তত ৫টি অক্ষর লিখে আবার চেষ্টা করুন।"):T("Sent.","পাঠানো হয়েছে।")}))}),btn(T("Back","পিছনে"),draw))}
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(relabel,50));
form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q&&!busy){input.value="";ask(q)}};relabel()})();
