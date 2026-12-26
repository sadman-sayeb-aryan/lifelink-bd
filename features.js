// Live tracking, organisation accounts and admin tools
(()=>{if(!db)return;let box,timer;
const b=(act,id,label)=>`<button class="alt" data-x="${act}" data-id="${id}">${label}</button> `;
const step=p=>p==="arrived"?t("Arrived","পৌঁছেছেন"):p==="on_way"?t("On the way","পথে আছেন"):t("Accepted","রাজি হয়েছেন");
async function show(){
 const {data:roles,error}=await db.rpc("my_roles");if(error||!user)return;
 if($("#fReq")){if(roles.org?.approved)window.orgRpc="org_post";return}
 if(!$("#list"))return;
 if(!box){box=document.createElement("div");$("#list").before(box);box.onclick=click}
 const {data:tr}=await db.rpc("tracking");
 let h=(tr||[]).map(r=>`<div class="item"><b>${esc(r.hospital)}</b><br>${r.mine?t("You","আপনি"):esc(r.name)}: ${step(r.progress)}<br>`+
  (r.mine&&!r.progress?b("on_way",r.request_id,t("On my way","আমি আসছি")):"")+(r.mine&&r.progress!=="arrived"?b("arrived",r.request_id,t("I have arrived","আমি পৌঁছেছি")):"")+`</div>`).join("");
 h+=`<div class="item">`+(roles.org?`<b>${esc(roles.org.name)}</b>: ${roles.org.approved?t("Verified organisation","যাচাইকৃত প্রতিষ্ঠান"):t("Waiting for approval","অনুমোদনের অপেক্ষায়")}`:b("apply","",t("Register a hospital or blood bank","হাসপাতাল বা ব্লাড ব্যাংক নিবন্ধন")))+`</div>`;
 if(roles.admin){const {data:list}=await db.rpc("admin_list");
  const acts={report:[["dismiss","Dismiss"],["block_requester","Block requester"]],donor:[["verify","Verify"],["block","Block"]],org:[["approve","Approve"],["block","Block"]],blocked:[["unblock","Unblock"]]};
  h+=`<h2>Admin</h2>`+((list||[]).map(x=>`<div class="item"><b>${x.kind}</b>: ${esc(x.label)}<br>${acts[x.kind].map(a=>b(a[0],x.id,a[1])).join("")}</div>`).join("")||"<p>Nothing to review.</p>")}
 box.innerHTML=h}
async function click(e){const {x,id}=e.target.dataset;if(!x)return;let q;
 if(x==="apply"){const name=prompt(t("Organisation name","প্রতিষ্ঠানের নাম"));if(!name)return;q=db.rpc("apply_org",{p_name:name})}
 else if(x==="on_way"||x==="arrived")q=db.rpc("set_progress",{rid:id,step:x});
 else{if(x.startsWith("block")&&!confirm("Block this user?"))return;q=db.rpc("admin_act",{act:x,target:id})}
 const {error}=await q;if(error)say(error.message);show()}
db.auth.onAuthStateChange((_,s)=>setTimeout(()=>{clearInterval(timer);window.orgRpc=null;if(box)box.innerHTML="";
 if(s?.user){show();timer=setInterval(()=>document.hidden||show(),30000)}},0));
$("#lang").addEventListener("click",()=>user&&show());
})();
