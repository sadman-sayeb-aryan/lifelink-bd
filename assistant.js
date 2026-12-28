(()=>{if(!window.db&&typeof db==="undefined")return;if(!db)return;
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
document.head.append(el("style",{textContent:`#ll-b{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:999;background:#C81932;color:#fff;border:0;border-radius:30px;padding:14px 18px;font-weight:700}
#ll{position:fixed;right:16px;bottom:80px;z-index:999;width:min(380px,calc(100vw - 32px));height:min(580px,calc(100dvh - 100px));display:flex;flex-direction:column;background:#FFF1F2;color:#171923;border-radius:18px;overflow:hidden;box-shadow:0 12px 40px #8f102555}#ll[hidden]{display:none}
#ll header{background:#8F1025;color:#fff;padding:12px;display:flex;gap:8px;align-items:center}#ll header b{flex:1}#ll header img{width:28px;background:#fff;border-radius:50%}
#ll-log{flex:1;overflow:auto;padding:12px}#ll .m{background:#fff;padding:9px 12px;border-radius:14px 14px 14px 3px;margin:0 30px 10px 0;white-space:pre-wrap}#ll .u{background:#C81932;color:#fff;margin:0 0 10px 30px}#ll small{display:block;opacity:.7}#ll a{color:#8F1025;text-decoration:underline}
#ll button,#ll select{width:auto;margin:2px;padding:4px 9px;font-size:13px;background:#fff;color:#8F1025;border:1px solid #E63950;border-radius:14px}#ll form{display:flex;padding:8px;gap:6px;margin:0}#ll input{flex:1;margin:0;min-width:0;background:#fff;color:#171923}`}));
const log=el("div",{id:"ll-log",role:"log",ariaLive:"polite"}),lang=el("select",{ariaLabel:"Language"},...[["auto","Auto"],["en","English"],["bn","বাংলা"]].map(([v,t])=>new Option(t,v)));
const input=el("input",{maxLength:600,placeholder:"Ask / প্রশ্ন করুন",ariaLabel:"Your question"}),form=el("form",{},input,el("button",{textContent:"Send"}));
const btn=(t,f)=>el("button",{type:"button",textContent:t,onclick:f});
const box=el("section",{id:"ll",hidden:true,ariaLabel:"LifeLink AI"},el("header",{},el("img",{src:"logo.svg",alt:""}),el("b",{textContent:"LifeLink AI"}),lang,btn("Clear",()=>{chat=[];save();draw()}),btn("Support",support),btn("✕",toggle)),log,el("small",{textContent:"AI can be wrong. Don’t share personal or medical details; free AI providers may use messages. Emergency: 999."}),form);
const fab=el("button",{id:"ll-b",textContent:"Ask LifeLink AI",onclick:toggle});document.body.append(box,fab);
let chat=[],busy=false;try{chat=JSON.parse(sessionStorage.llchat||"[]")}catch{}
const save=()=>{try{sessionStorage.llchat=JSON.stringify(chat.slice(-20))}catch{}};
function toggle(){box.hidden=!box.hidden;(box.hidden?fab:input).focus()}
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
 if(!session)return log.append(el("div",{className:"m",textContent:"Sign in to send a support request, or email sadmansayebaryan@gmail.com. It is not monitored around the clock."}),btn("Back",draw));
 const cat=el("select",{},...["Account","Donor verification","Blood request","Technical","Privacy","Suspicious activity","General"].map(c=>new Option(c))),msg=el("textarea",{maxLength:1500,rows:5,ariaLabel:"Describe the problem"});
 log.append("Reviewed later, not a live chat. Include how we can reach you.",cat,msg,btn("Send request",async()=>{const {error}=await db.from("ai_tickets").insert({category:cat.value,message:msg.value});log.append(el("p",{textContent:error?"Not sent: write at least 5 characters and try again.":"Sent."}))}),btn("Back",draw))}
form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q&&!busy){input.value="";ask(q)}};draw()})();
