// Cloudflare Turnstile on sign-in, sign-up, email links and blood requests.
// Paste the SITE key below (public). Empty = CAPTCHA off.
const TURNSTILE_SITE_KEY="0x4AAAAAAHJGtsBnuiB_ALDN";
(()=>{
let ready;
const load=()=>ready||=new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.onload=ok;s.onerror=()=>{ready=null;s.remove();no()};document.head.append(s)});
const fail=message=>({data:{user:null,session:null},error:{message}});
// Resolves with a one-time token, or null if closed or unavailable
async function token(){
 try{await load()}catch{return null}
 return new Promise(done=>{const d=document.createElement("dialog");d.style.cssText="border:0;border-radius:14px;padding:16px;text-align:center;background:#fff;color:#171923";
  d.innerHTML='<p>Security check · নিরাপত্তা যাচাই</p><div></div><button type="button">Cancel · বাতিল</button>';document.body.append(d);d.showModal();
  let id;const end=v=>{if(!d.isConnected)return;if(id!==undefined)turnstile.remove(id);d.remove();done(v)};
  d.querySelector("button").onclick=()=>end(null);d.oncancel=e=>{e.preventDefault();end(null)};
  id=turnstile.render(d.querySelector("div"),{sitekey:TURNSTILE_SITE_KEY,callback:end})})}
const NO="Security check not completed. Try again.";
window.guard=db=>{if(!db||!TURNSTILE_SITE_KEY)return;
 const a=db.auth;
 for(const n of ["signUp","signInWithPassword","signInWithOtp","resend"]){const f=a[n].bind(a);
  a[n]=async c=>{const captchaToken=await token();return captchaToken?f({...c,options:{...c.options,captchaToken}}):fail(NO)}}
 const reset=a.resetPasswordForEmail.bind(a);
 a.resetPasswordForEmail=async(email,o)=>{const captchaToken=await token();return captchaToken?reset(email,{...o,captchaToken}):fail(NO)};
 const rpc=db.rpc.bind(db);
 db.rpc=(n,args)=>n!=="create_request"&&n!=="org_post"?rpc(n,args):(async()=>{const t=await token();if(!t)return fail(NO);
  const {data,error}=await rpc("pass_captcha",{token:t});if(error||!data)return fail(error?.message||NO);return rpc(n,args)})();
};
if(typeof db!=="undefined")guard(db);
})();
