(()=>{const page=location.pathname.split("/").pop().replace(".html","")||"index";document.body.dataset.page=page;
const items=[["activity","My activity","আমার কার্যক্রম"],["notifications","Notifications","নোটিফিকেশন"],["search","Find donors","দাতা খুঁজুন"],["donor","Donor profile","দাতা প্রোফাইল"],["card","My donor ID","আমার দাতা আইডি"],["account","Account","অ্যাকাউন্ট"]];
const main=document.querySelector("main");if(!main||page==="account"||!items.some(i=>i[0]===page))return;
const nav=document.createElement("nav");nav.className="side-nav";nav.setAttribute("aria-label","Dashboard");
const draw=()=>nav.innerHTML=items.map(([p,e,b])=>`<a href="${p}.html" ${p===page?'aria-current="page"':""}>${typeof bn!=="undefined"&&bn?b:e}</a>`).join("");
draw();main.prepend(nav);document.body.classList.add("dash");document.getElementById("lang")?.addEventListener("click",draw)})();
