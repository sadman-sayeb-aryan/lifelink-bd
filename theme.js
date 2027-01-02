// never show the site inside someone else's frame (clickjacking)
if(window.top!==window.self){document.documentElement.style.display="none";try{window.top.location=window.location.href}catch{}}
(()=>{const root=document.documentElement;let saved;try{saved=localStorage.theme}catch{}
const set=m=>{root.dataset.theme=m;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",m==="dark"?"#160f11":"#FDE8EA");
 const b=document.getElementById("theme");if(b){const d=m==="dark";b.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");
  b.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.500 17.500L5 19"/>':'<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>'}</svg>`}};
set(saved||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
addEventListener("DOMContentLoaded",()=>{const lang=document.getElementById("lang");if(!lang)return;const b=document.createElement("button");b.type="button";b.id="theme";lang.before(b);
 b.onclick=()=>{const m=root.dataset.theme==="dark"?"light":"dark";try{localStorage.theme=m}catch{}set(m)};set(root.dataset.theme)})})();
// Skeleton handoff: the page you leave fades into a skeleton, and the next page opens on the same one
(()=>{const root=document.documentElement,calm=matchMedia("(prefers-reduced-motion:reduce)");let safety,started=Date.now();
const store=(k,v)=>{try{if(v===undefined)return sessionStorage[k];v===null?sessionStorage.removeItem(k):sessionStorage[k]=v}catch{}};
const clear=()=>{clearTimeout(safety);root.classList.remove("sk","sk-out")};
function leave(){const h=document.querySelector("body>header");if(h){const y=Math.max(0,Math.round(h.getBoundingClientRect().bottom));root.style.setProperty("--sk-top",y+"px");store("sk-top",y)}
 root.classList.remove("sk-out");root.classList.add("sk");store("sk",Date.now());clearTimeout(safety);safety=setTimeout(clear,6000)}
// Arriving: show the skeleton before the first paint, then hand over to the real page
if(Date.now()-store("sk")<8000&&!calm.matches){root.style.setProperty("--sk-top",(store("sk-top")||0)+"px");root.classList.add("sk");safety=setTimeout(clear,4000);
 addEventListener("DOMContentLoaded",()=>setTimeout(()=>{root.classList.add("sk-out");setTimeout(clear,320)},Math.max(0,220-(Date.now()-started))))}
store("sk",null);
addEventListener("click",e=>{const a=e.target.closest?.("a[href]");if(!a||calm.matches||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute("download"))return;
 const u=new URL(a.href,location.href);if(u.origin!==location.origin||!/(\.html|\/)$/.test(u.pathname)||(u.pathname===location.pathname&&u.search===location.search))return;
 // The bottom toolbar holds its own click for a moment so its pill can glide first
 if(a.closest("nav.tabs"))setTimeout(leave,150);else if(!e.defaultPrevented)leave()});
addEventListener("pageshow",e=>{if(e.persisted){clear();store("sk",null)}})})();
// Storage notice: the site keeps only what it needs (sign-in, settings), so there is nothing to opt into
(()=>{const EV=["scroll","pointerup","keydown"];let done;const show=()=>{if(done)return;done=1;EV.forEach(e=>removeEventListener(e,show));setTimeout(()=>{let seen,bn;try{seen=localStorage.consent;bn=localStorage.lang==="bn"}catch{return}if(seen)return;
 const box=document.createElement("aside");box.id="consent";box.setAttribute("aria-label",bn?"কুকি নোটিশ":"Cookie notice");
 const css=document.createElement("style");css.textContent="#consent{position:fixed;left:10px;right:10px;margin:0 auto;max-width:560px;z-index:9999;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 14px;border-radius:16px;background:var(--card,#fff);color:var(--ink,#1b1416);border:1px solid #8f102540;box-shadow:0 10px 30px #0004;font-size:14px;line-height:1.45}#consent p{margin:0;flex:1 1 220px}#consent a{color:inherit;text-decoration:underline}#consent button{min-height:44px;width:auto;margin:0 0 0 auto;padding:0 22px;border:0;border-radius:99px;background:#8f1025;color:#fff;font:inherit;font-weight:700;cursor:pointer}@media print{#consent{display:none}}";
 const p=document.createElement("p"),a=document.createElement("a"),b=document.createElement("button");
 p.textContent=bn?"সাইট চালাতে যা দরকার শুধু সেটুকুই (লগইন ও সেটিংস) এই ডিভাইসে রাখা হয়। কোনো বিজ্ঞাপন বা ট্র্যাকিং নেই। ":"We only save what the site needs on this device: your sign-in and settings. No ads or tracking. ";
 a.href="privacy.html";a.textContent=bn?"গোপনীয়তা নীতি":"Privacy Policy";p.append(a);
 b.type="button";b.textContent=bn?"ঠিক আছে":"OK";b.onclick=()=>{try{localStorage.consent="1"}catch{}box.remove()};
 box.append(p,b);document.head.append(css);document.body.append(box);
 const place=()=>{const n=document.querySelector("nav.tabs"),r=n&&n.getBoundingClientRect();box.style.bottom=r&&r.height&&r.top>innerHeight/2?innerHeight-r.top+10+"px":"calc(12px + env(safe-area-inset-bottom))"};
 place();setTimeout(place,600);addEventListener("resize",place)},300)};
// waits for the first scroll or tap, so it never counts as the page's main content while loading
EV.forEach(e=>addEventListener(e,show,{passive:true}))})();
