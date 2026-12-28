(()=>{const root=document.documentElement;let saved;try{saved=localStorage.theme}catch{}
const set=m=>{root.dataset.theme=m;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",m==="dark"?"#160f11":"#FDE8EA");
 const b=document.getElementById("theme");if(b){const d=m==="dark";b.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");
  b.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.500 17.500L5 19"/>':'<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>'}</svg>`}};
set(saved||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
addEventListener("DOMContentLoaded",()=>{const lang=document.getElementById("lang");if(!lang)return;const b=document.createElement("button");b.type="button";b.id="theme";lang.before(b);
 b.onclick=()=>{const m=root.dataset.theme==="dark"?"light":"dark";try{localStorage.theme=m}catch{}set(m)};set(root.dataset.theme)})})();
