// "Donor list" button under Next on Find blood; opens the list with the chosen group and area.
(()=>{const f=document.getElementById("fReq");if(!f)return;
const a=Object.assign(document.createElement("a"),{className:"dl-link"});f.after(a);
const draw=()=>{const E=f.elements;a.href=`donors.html?${new URLSearchParams({g:E.group.value,a:E.place.value})}`;
 a.innerHTML=`<span class="drop">${esc(E.group.value)}</span><span><b>${bn?"রক্তদাতা তালিকা":"Donor list"}</b><small>${bn?"কাছের দাতা দেখুন ও অনুরোধ করুন":"See donors near you and send a request"}</small></span><i aria-hidden="true">›</i>`};
f.addEventListener("change",draw);f.addEventListener("click",()=>setTimeout(draw));
document.getElementById("lang").addEventListener("click",()=>setTimeout(draw));draw()})();
