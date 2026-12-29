(()=>{const $i=i=>document.getElementById(i),T=(e,b)=>bn?b:e;
if($i("sf")){const q=new URLSearchParams(location.search);if(q.get("g"))$i("sg").value=q.get("g");if(q.get("a"))$i("sa").value=q.get("a")}
const f=$i("hs");if(!f)return;
$i("ha").innerHTML=P.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join("");
f.onsubmit=e=>{e.preventDefault();const g=f.querySelector("[name=g]:checked");if(!g)return $i("herr").textContent=T("Choose a blood group first.","আগে রক্তের গ্রুপ বাছুন।");location.href=`search.html?g=${encodeURIComponent(g.value)}&a=${$i("ha").value}`};
f.onchange=()=>$i("herr").textContent="";
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;if(still)document.querySelector(".travel")?.remove();
function count(el,n){el.classList.remove("skel");if(still)return el.textContent=n;let t0;const step=t=>{t0??=t;const k=Math.min(1,(t-t0)/900);el.textContent=Math.round(n*k);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
(async()=>{const nums=[...document.querySelectorAll("[data-k]")];
 const s=db?await db.rpc("landing_stats"):{error:1};
 nums.forEach(el=>{if(s.error){el.classList.remove("skel");el.textContent="—"}else if(s.data[el.dataset.k])count(el,s.data[el.dataset.k]);else el.parentNode.hidden=true});
 if(nums.every(el=>el.parentNode.hidden))document.querySelector(".h-stats").hidden=true;
 if(s.error)$i("serr").textContent=T("Figures are not available right now.","পরিসংখ্যান এখন পাওয়া যাচ্ছে না।");
 const r=db?await db.rpc("landing_requests"):{error:1};
 $i("hr").innerHTML=r.error?`<p>${T("Requests could not be loaded.","অনুরোধ লোড হয়নি।")}</p>`:r.data.length?r.data.map(x=>`<article><b>${esc(x.grp)}</b><span class="tag ${esc(x.priority)}">${esc(x.priority)}</span><h3>${esc(x.hospital)}</h3><p>${esc(x.area)}, Dhaka · ${x.units} ${T("unit(s)","ব্যাগ")} · ${esc(x.status)}<br><small>${T("Needed by","প্রয়োজন")} ${new Date(x.needed_by).toLocaleString(bn?"bn-BD":"en-BD")}</small></p></article>`).join(""):`<p>${T("No active requests right now.","এখন কোনো চলমান অনুরোধ নেই।")}</p>`})()})();
