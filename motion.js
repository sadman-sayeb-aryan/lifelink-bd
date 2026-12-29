// Gliding pill for the bottom toolbar and segmented controls, plus switch squash
(()=>{const SEL="nav.tabs,#act .seg,#acc .seg,#card .seg,.auth-tabs",last={};
const key=b=>b.matches("nav")?"tabs":b.matches(".auth-tabs")?"auth":b.closest("#act")?"act":b.closest("#card")?"card":"acc";
const reduce=matchMedia("(prefers-reduced-motion:reduce)");
function set(p,r){p.style.transform=`translate(${r.x}px,${r.y}px)`;p.style.width=r.w+"px";p.style.height=r.h+"px";p.style.opacity=1}
function place(box){
 let p=box.querySelector(":scope>.glide");const fresh=!p;
 if(fresh){p=document.createElement("span");p.className="glide";p.setAttribute("aria-hidden","true");p.style.opacity=0;box.prepend(p);box.classList.add("has-glide");
  new ResizeObserver(queue).observe(box)}
 const item=box.target||box.querySelector(":scope>[aria-current],:scope>[aria-selected=true]");
 box.querySelectorAll(":scope>a,:scope>button").forEach(i=>i.classList.toggle("on",i===item));
 if(!item||!item.offsetWidth){p.style.opacity=0;return}
 const k=key(box),r={x:item.offsetLeft,y:item.offsetTop,w:item.offsetWidth,h:item.offsetHeight},old=last[k];
 // A redrawn control starts from where the old pill was, so it still glides
 if(fresh){p.style.transition="none";set(p,old||r);p.offsetWidth;p.style.transition=""}
 if(old&&old.x!==r.x){p.classList.remove("moving");p.offsetWidth;p.classList.add("moving")}
 set(p,r);last[k]=r}
let waiting=false;
function queue(){if(waiting)return;waiting=true;requestAnimationFrame(()=>{waiting=false;document.querySelectorAll(SEL).forEach(place)})}
new MutationObserver(queue).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["aria-selected","aria-current"]});
addEventListener("resize",queue);document.fonts?.ready.then(queue);queue();
// Toolbar: let the pill arrive before opening the next page
let timer;
document.addEventListener("click",e=>{const a=e.target.closest("nav.tabs a");
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||reduce.matches||a.hasAttribute("aria-current"))return;
 e.preventDefault();clearTimeout(timer);const box=a.parentElement;box.target=a;place(box);timer=setTimeout(()=>location.href=a.href,230)});
addEventListener("pageshow",()=>{document.querySelectorAll("nav.tabs").forEach(b=>b.target=null);queue()});
document.addEventListener("change",e=>{const i=e.target;if(!i.matches(":is(#act,#fDonor) .sw input"))return;i.classList.remove("squash");i.offsetWidth;i.classList.add("squash")});
// iOS only shows :active styles when a touch listener exists
document.addEventListener("touchstart",()=>{},{passive:true})})();
