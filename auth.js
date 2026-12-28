// Sign in / Create account tabs on top of the email form from me.js
(()=>{const guest=document.querySelector(".guest"),f=document.getElementById("fMail");if(!guest||!f)return;
const inBtn=f.querySelector('[name="in"]'),upBtn=f.querySelector('[name="up"]'),forgot=f.querySelector("#forgot"),pw=f.pw;
guest.innerHTML=`<div class="auth-top"><img src="logo.svg" alt=""><h1></h1><p></p></div><div class="auth-tabs" role="tablist"><button type="button" role="tab"></button><button type="button" role="tab"></button></div>`;guest.append(f);
pw.closest("label").insertAdjacentHTML("afterend",`<label class="show"><input type="checkbox"><span></span></label>`);
f.querySelector(".show input").onchange=e=>pw.type=e.target.checked?"text":"password";
const tabs=guest.querySelectorAll('[role="tab"]');upBtn.classList.remove("alt");let up=false;
function draw(){const T=(e,b)=>bn?b:e;
 guest.querySelector("h1").textContent=up?T("Join LifeLink BD","LifeLink BD-তে যোগ দিন"):T("Welcome back","আবার স্বাগতম");
 guest.querySelector("p").textContent=up?T("Create a free account with your email.","ইমেইল দিয়ে বিনামূল্যে অ্যাকাউন্ট খুলুন।"):T("Sign in with your email.","ইমেইল দিয়ে লগইন করুন।");
 tabs[0].textContent=T("Sign in","লগইন");tabs[1].textContent=T("Create account","অ্যাকাউন্ট খুলুন");tabs.forEach((b,i)=>b.setAttribute("aria-selected",!!i===up));
 inBtn.textContent=T("Sign in","লগইন");upBtn.textContent=T("Create my account","অ্যাকাউন্ট তৈরি করুন");
 f.querySelector(".show span").textContent=T("Show password","পাসওয়ার্ড দেখুন");
 // the active button goes first so the Enter key uses it
 const on=up?upBtn:inBtn,off=up?inBtn:upBtn;f.insertBefore(on,forgot);f.insertBefore(off,forgot);on.hidden=on.disabled=false;off.hidden=off.disabled=true;
 forgot.hidden=up;pw.autocomplete=up?"new-password":"current-password"}
tabs.forEach((b,i)=>b.onclick=()=>{up=!!i;draw()});
document.getElementById("lang")?.addEventListener("click",()=>setTimeout(draw));draw()})();
