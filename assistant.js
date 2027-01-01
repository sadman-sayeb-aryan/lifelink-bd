(()=>{if(!window.db&&typeof db==="undefined")return;if(!db)return;
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
document.head.append(el("style",{textContent:`#ll-w{position:fixed;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:999}#ll-w[hidden]{display:none}
#ll-w button{margin:0;padding:0;border:0;cursor:pointer;box-shadow:0 4px 14px #8f102566}
#ll-b{width:54px;height:54px;border-radius:50%;background:#C81932;color:#fff;font-weight:800;touch-action:none}
#ll-n{position:absolute;top:-8px;left:-8px;width:24px;height:24px;border-radius:50%;background:#fff;color:#8F1025}
#ll-w.min{right:0}#ll-w.min #ll-b{width:22px;height:44px;border-radius:12px 0 0 12px;font-size:9px;opacity:.75}#ll-w.min #ll-n{display:none}
#ll{position:fixed;right:16px;bottom:80px;z-index:999;width:min(380px,calc(100vw - 32px));height:min(580px,calc(100dvh - 100px));display:flex;flex-direction:column;background:#FFF1F2;color:#171923;border-radius:18px;overflow:hidden;box-shadow:0 12px 40px #8f102555}#ll[hidden]{display:none}
#ll header{background:#8F1025;color:#fff;padding:12px;display:flex;gap:8px;align-items:center}#ll header b{flex:1}#ll header img{width:28px;background:#fff;border-radius:50%}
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
@media(max-width:600px){#ll{right:12px;bottom:calc(80px + env(safe-area-inset-bottom));width:min(340px,calc(100vw - 24px));height:min(440px,65dvh)}#ll header{padding-top:10px}#ll header #ll-x{top:10px}#ll.kb>small{display:none}#ll.kb header select,#ll.kb header button:not(#ll-x){display:none}#ll.kb header{min-height:60px}}`}));
const log=el("div",{id:"ll-log",role:"log",ariaLive:"polite"}),lang=el("select",{ariaLabel:"Language"},...[["auto","Auto"],["en","English"],["bn","বাংলা"]].map(([v,t])=>new Option(t,v)));
const input=el("input",{maxLength:600,placeholder:"Ask / প্রশ্ন করুন",ariaLabel:"Your question"}),form=el("form",{},input,el("button",{textContent:"Send"}));
const btn=(t,f)=>el("button",{type:"button",textContent:t,onclick:f});
const box=el("section",{id:"ll",hidden:true,ariaLabel:"LifeLink AI"},el("header",{},el("img",{src:"logo.svg",alt:""}),el("b",{textContent:"LifeLink AI"}),lang,btn("Clear",()=>{chat=[];save();draw()}),btn("Support",support),Object.assign(btn("✕",toggle),{id:"ll-x",ariaLabel:"Exit assistant",title:"Exit"})),log,el("small",{textContent:"AI can be wrong. Don’t share personal or medical details; free AI providers may use messages. Emergency: 999."}),form);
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
function bubble(m,i){const d=el("div",{className:"m"+(m.role==="user"?" u":"")});
 m.content.split(/(\[[a-z]+\.html\])/).forEach(p=>{const x=p.match(/^\[((index|about|account|activity|contact|donor|notifications|privacy|request|search|terms)\.html)\]$/);d.append(x?el("a",{href:x[1],textContent:x[2]}):p.replace(/\*\*/g,""))});
 d.append(el("small",{textContent:m.at||""}));
 if(m.role!=="user"){const rate=h=>async e=>{e.target.disabled=true;const {error}=await db.from("ai_feedback").insert({question:(chat[i-1]?.content||"").replace(/\S+@\S+|\d{6,}/g,"…"),answer:m.content.slice(0,3900),helpful:h});e.target.textContent=error?"Not saved":"Thanks"};
  d.append(btn("Copy",()=>navigator.clipboard.writeText(m.content)),btn("👍",rate(true)),btn("👎",rate(false)))}
 log.append(d)}
function draw(){log.replaceChildren();bubble({role:"a0",content:"Hello! I'm LifeLink AI, your 24/7 assistant.\nআপনাকে কীভাবে সাহায্য করতে পারি?"});
 if(!chat.length)["How do I become a donor?","How can I request blood?","How can I track my request?","কীভাবে জরুরি রক্তের অনুরোধ করব?"].forEach(q=>log.append(btn(q,()=>ask(q))));
 chat.forEach(bubble);log.scrollTop=log.scrollHeight}
async function ask(q){if(busy)return;if(q)chat.push({role:"user",content:q,at:new Date().toLocaleTimeString([],{timeStyle:"short"})});busy=true;draw();
 const wait=el("div",{className:"m",textContent:"Typing…"});log.append(wait);log.scrollTop=log.scrollHeight;
 const {data,error}=await db.functions.invoke("help-ai",{body:{messages:chat.map(({role,content})=>({role,content})),lang:lang.value}});
 busy=false;
 if(data?.reply){chat.push({role:"assistant",content:data.reply,at:new Date().toLocaleTimeString([],{timeStyle:"short"})});save();return draw()}
 const s=error?.context?.status;wait.textContent=s===429?"The free AI limit is reached. Try later.":"The AI is unavailable right now.";
 const {data:kb}=await db.rpc("ai_faq");(kb||[]).forEach(k=>log.append(el("details",{className:"m"},el("summary",{textContent:k.title}),k.body)));
 log.append(btn("Retry",()=>ask()))}
async function support(){const {data:{session}}=await db.auth.getSession();log.replaceChildren();
 if(!session)return log.append(el("div",{className:"m",textContent:"Sign in to send a support request, or email lifelink.bangladesh@gmail.com. It is not monitored around the clock."}),btn("Back",draw));
 const cat=el("select",{},...["Account","Donor verification","Blood request","Technical","Privacy","Suspicious activity","General"].map(c=>new Option(c))),msg=el("textarea",{maxLength:1500,rows:5,ariaLabel:"Describe the problem"});
 log.append("Reviewed later, not a live chat. Include how we can reach you.",cat,msg,btn("Send request",async()=>{const {error}=await db.from("ai_tickets").insert({category:cat.value,message:msg.value});log.append(el("p",{textContent:error?"Not sent: write at least 5 characters and try again.":"Sent."}))}),btn("Back",draw))}
form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q&&!busy){input.value="";ask(q)}};draw()})();
