(()=>{if(typeof db==="undefined"||!db)return;
document.head.insertAdjacentHTML("beforeend",`<style>.pf{width:96px;height:96px;border-radius:50%;object-fit:cover;background:#FFF1F2;border:3px solid #C81932}.pf-s{width:24px;height:24px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:4px}.pf-box{text-align:center;margin:12px 0}.pf-box input{display:block;margin:8px auto;max-width:100%}.pf-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}</style>`);
const T=(e,b)=>typeof bn!=="undefined"&&bn?b:e;
let uid=null,src="",has=false;
const label=(a,en,bang)=>{a.dataset.en=en;a.dataset.bn=bang;a.textContent=T(en,bang)};
function links(){document.querySelectorAll('header nav a[href="account.html"], nav.tabs a[href="account.html"]').forEach(a=>{
 label(a,uid?"Profile":"Sign in",uid?"প্রোফাইল":"লগইন");
 if(src&&a.closest("header"))a.prepend(Object.assign(new Image(),{src,className:"pf-s",alt:""}))})}
function paint(){links();document.querySelectorAll("img.pf").forEach(i=>{if(src)i.src=src;else i.removeAttribute("src")})}
async function load(){if(src)URL.revokeObjectURL(src);src="";has=false;
 if(uid){const {data}=await db.storage.from("avatars").download(uid+"");if(data){src=URL.createObjectURL(data);has=true}}paint()}
async function upload(file){if(!file||!uid)return;
 try{const im=await createImageBitmap(file),s=Math.min(im.width,im.height),c=Object.assign(document.createElement("canvas"),{width:400,height:400});
  c.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,400,400);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.85));
  const {error}=await db.storage.from("avatars").upload(uid,blob,{upsert:true,contentType:"image/jpeg"});
  if(error)return say(error.message);say(T("Photo saved.","ছবি সংরক্ষিত।"));load()}
 catch{say(T("Choose a JPG or PNG photo.","JPG বা PNG ছবি দিন।"))}}
function picker(){const d=document.createElement("div");d.className="pf-box";
 d.innerHTML=`<img class="pf" alt="Profile photo"><label><span data-bn="প্রোফাইল ছবি (রক্তদাতার জন্য আবশ্যক)">Profile photo (required for donors)</span><input type="file" accept="image/*"></label>`;
 d.querySelector("input").onchange=e=>upload(e.target.files[0]);return d}
const member=document.querySelector(".member"),donor=document.querySelector("#fDonor");
if(member){member.prepend(picker());
 member.insertAdjacentHTML("beforeend",`<p class="pf-links">${[["activity","My activity","আমার কার্যক্রম"],["notifications","Notifications","নোটিফিকেশন"],["donor","Donor profile","দাতা প্রোফাইল"],["contact","Help and support","সহায়তা"],["privacy","Privacy","গোপনীয়তা"]].map(([p,e,b])=>`<a class="btn line" href="${p}.html" data-bn="${b}">${e}</a>`).join("")}</p>`);
 const out=document.querySelector("#out");if(out){label(out,"Log out","লগআউট");member.append(out)}}
if(donor)donor.prepend(picker());
document.addEventListener("submit",e=>{if(e.target.id==="fDonor"&&uid&&!has){e.preventDefault();e.stopImmediatePropagation();say(T("Add a profile photo first.","আগে প্রোফাইল ছবি দিন।"))}},true);
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(paint));
db.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{const id=s?.user?.id||null;if(id!==uid){uid=id;load()}},0));
})();
