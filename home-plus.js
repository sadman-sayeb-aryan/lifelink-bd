(()=>{const T=(e,b)=>typeof bn!=="undefined"&&bn?b:e;
const bar=Object.assign(document.createElement("div"),{id:"bar"}),up=Object.assign(document.createElement("button"),{id:"up",type:"button",textContent:"↑",ariaLabel:"Back to top",hidden:true});
document.body.append(bar,up);up.onclick=()=>scrollTo({top:0,behavior:"smooth"});
addEventListener("scroll",()=>{const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${max>0?scrollY/max:0})`;up.hidden=scrollY<600},{passive:true});
if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}));
 document.querySelectorAll(".h section:not(.h-hero) > .w,.h .sos").forEach(x=>{x.classList.add("reveal");io.observe(x)})}
const share=document.getElementById("share");
if(share)share.onclick=async()=>{const data={title:"LifeLink BD",text:T("Find blood donors in Dhaka.","ঢাকায় রক্তদাতা খুঁজুন।"),url:location.href};
 try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);share.textContent=T("Link copied","লিংক কপি হয়েছে")}}catch{}};
})();
