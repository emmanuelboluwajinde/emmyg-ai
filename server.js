const http = require("http");
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EMMY AI</title>
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/icon.svg">
<meta name="theme-color" content="#7c3aed">
<meta name="monetag" content="d2e63188b3f4f4d0f4539026008acd99">
<style>
*{margin:0;box-sizing:border-box;font-family:Arial}
body{background:#050a1f;color:#fff;height:100vh;display:flex;flex-direction:column}
header{text-align:center;padding:20px;position:relative}h1{color:#38bdf8;letter-spacing:3px}
p{color:#94a3b8;font-size:12px;letter-spacing:2px}
#logout{position:absolute;right:12px;top:18px;background:#334155;color:#fff;border:0;padding:8px 12px;border-radius:20px;font-size:12px}
#login{position:fixed;inset:0;background:#050a1f;display:flex;align-items:center;justify-content:center;padding:20px;z-index:10}
.card{width:100%;max-width:360px;background:#0f172a;padding:28px;border-radius:22px;text-align:center}
.card h2{color:#38bdf8;letter-spacing:2px;margin-bottom:6px}
.card input{width:100%;padding:14px;margin-top:12px;border-radius:14px;border:1px solid #334155;background:#020617;color:#fff}
.card button{width:100%;padding:14px;margin-top:16px;border:0;border-radius:14px;background:#7c3aed;color:#fff;font-weight:bold;font-size:16px}
#switch{background:none;color:#38bdf8;font-size:14px;margin-top:10px}
#chat{flex:1;overflow:auto;padding:15px;display:flex;flex-direction:column;gap:10px}
.msg{max-width:80%;padding:12px;border-radius:18px;white-space:pre-wrap;word-wrap:break-word}
.user{align-self:flex-end;background:#2563eb}.bot{align-self:flex-start;background:#1e293b}
.msg img{max-width:100%;border-radius:12px;margin-bottom:8px}
.dl{display:inline-block;margin-top:8px;background:#22c55e;color:#fff;padding:8px 14px;border-radius:20px;text-decoration:none;font-weight:bold;font-size:14px}
#preview{display:none;padding:10px 15px;background:#0f172a}
#preview img{height:70px;border-radius:10px}
#preview button{background:#ef4444;color:#fff;border:0;border-radius:50%;width:28px;height:28px;margin-left:8px}
form{display:flex;gap:6px;padding:12px;background:#0f172a;align-items:center}
#msg{flex:1;padding:14px;border-radius:25px;border:1px solid #334155;background:#020617;color:#fff;min-width:0}
form button{padding:0 14px;height:48px;border:0;border-radius:25px;background:#38bdf8;font-weight:bold}
#plus{width:48px;padding:0;font-size:22px;background:#7c3aed;color:#fff;flex-shrink:0}
#mic,#voice{padding:0 10px;font-size:13px;background:#7c3aed;color:#fff;flex-shrink:0}
#voice.off{background:#334155}
</style></head><body>
<div id="login"><div class="card">
<h2>EMMY AI</h2><p id="subtitle">SIGN IN TO CONTINUE</p>
<input id="name" placeholder="Your name" style="display:none">
<input id="email" type="email" placeholder="Email address">
<input id="pass" type="password" placeholder="Password">
<button id="signin">Sign In</button>
<button id="switch">New here? Create account</button>
</div></div>
<header><h1>EMMY AI</h1><p>POWERING THE FUTURE</p><button id="logout">Logout</button></header>
<div id="chat"><div class="msg bot" id="welcome">Hello, I am EMMY AI. Ask me anything, or upload an image.</div></div>
<div id="preview"><img id="pimg"><button type="button" id="remove">X</button></div>
<form id="f">
<button type="button" id="plus">+</button>
<input type="file" id="file" accept="image/*" hidden>
<input type="text" id="msg" placeholder="Message EMMY AI...">
<button type="button" id="mic">Mic</button>
<button type="button" id="voice" class="off">Voice Off</button>
<button>Send</button>
</form>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script>
const chat=document.getElementById('chat'),f=document.getElementById('f'),i=document.getElementById('msg');
const file=document.getElementById('file'),preview=document.getElementById('preview'),pimg=document.getElementById('pimg');
const loginEl=document.getElementById('login'),welcomeEl=document.getElementById('welcome');
let imageData=null,imageType=null,lastImage=null,lastType=null,history=[],voiceOn=false,signUpMode=false;
document.getElementById('plus').onclick=()=>file.click();
document.getElementById('voice').onclick=e=>{voiceOn=!voiceOn;e.target.textContent=voiceOn?'Voice On':'Voice Off';e.target.className=voiceOn?'':'off';if(!voiceOn)speechSynthesis.cancel()};
document.getElementById('mic').onclick=()=>{let SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('Voice input does not work in this browser. Please try Chrome.');return}let rec=new SR();rec.lang='en-NG';rec.onresult=e=>{i.value=e.results[0][0].transcript};rec.start()};
function speak(t){if(!voiceOn)return;speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t.replace(/[*#]/g,''));u.lang='en-NG';speechSynthesis.speak(u)}
file.onchange=()=>{let img=file.files[0];if(!img)return;let r=new FileReader();r.onload=()=>{let im=new Image();im.onload=()=>{let s=Math.min(1,512/Math.max(im.width,im.height));let c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);imageType='image/jpeg';imageData=c.toDataURL('image/jpeg',0.85);pimg.src=imageData;preview.style.display='block'};im.src=r.result};r.readAsDataURL(img)};
document.getElementById('remove').onclick=()=>{imageData=null;file.value='';preview.style.display='none'};
function add(t,w,img){let d=document.createElement('div');d.className='msg '+w;if(img){let im=document.createElement('img');im.src=img;d.appendChild(im)}let s=document.createElement('div');s.textContent=t;d.appendChild(s);chat.appendChild(d);chat.scrollTop=chat.scrollHeight;return {box:d,text:s}}
function addDownload(box,img){let a=document.createElement('a');a.className='dl';a.href=img;a.download='emmy-ai-image.jpg';a.textContent='Download Edited Pic';box.appendChild(a)}
const sb=supabase.createClient('https://rhxhqevrqrnnietrazua.supabase.co','sb_publishable_I9ZFEII-71aVa-L1Nwm73A_GAzkcRe7');
let currentUser=null,lastSaved='';
async function loadChats(){let q=await sb.from('chats').select('data').eq('user_id',currentUser.id).maybeSingle();if(q.data&&Array.isArray(q.data.data)&&q.data.data.length){history=q.data.data;chat.innerHTML='';history.forEach(m=>add(m.text,m.role=='user'?'user':'bot'));lastSaved=JSON.stringify(history)}}
async function saveChats(){if(!currentUser)return;let cur=JSON.stringify(history);if(cur==lastSaved)return;lastSaved=cur;await sb.from('chats').upsert({user_id:currentUser.id,data:history})}
setInterval(saveChats,3000);
async function showApp(user){currentUser=user;loginEl.style.display='none';let nm=localStorage.getItem('emmyName')||user.email;welcomeEl.textContent='Hello '+nm+', I am EMMY AI. Ask me anything, or upload an image.';await loadChats()}
sb.auth.getSession().then(r=>{if(r.data.session)showApp(r.data.session.user);else loginEl.style.display='flex'});
document.getElementById('switch').onclick=()=>{
signUpMode=!signUpMode;
document.getElementById('name').style.display=signUpMode?'block':'none';
document.getElementById('signin').textContent=signUpMode?'Create Account':'Sign In';
document.getElementById('subtitle').textContent=signUpMode?'CREATE YOUR ACCOUNT':'SIGN IN TO CONTINUE';
document.getElementById('switch').textContent=signUpMode?'Already have an account? Sign in':'New here? Create account';
};
document.getElementById('signin').onclick=async()=>{
let name=document.getElementById('name').value.trim();
let email=document.getElementById('email').value.trim();
let pass=document.getElementById('pass').value;
if(!email.includes('@')||pass.length<6){alert('Enter correct email and password of 6 or more');return}
if(name)localStorage.setItem('emmyName',name);
let r;
if(signUpMode){r=await sb.auth.signUp({email:email,password:pass})}
else{r=await sb.auth.signInWithPassword({email:email,password:pass})}
if(r.error){alert(r.error.message);return}
if(!r.data.session){alert('Account created. Now sign in.');return}
showApp(r.data.session.user);
};
document.getElementById('logout').onclick=async()=>{await saveChats();await sb.auth.signOut();location.reload()};
f.onsubmit=async e=>{e.preventDefault();let text=i.value.trim();if(!text&&!imageData)return;if(!text)text='Describe this image';
let sendImg=imageData,sendType=imageType;
if(sendImg){lastImage=sendImg;lastType=sendType}
else if(lastImage && /\b(image|picture|photo|background|change|edit|remove|add|make|it|this|that)\b/i.test(text)){sendImg=lastImage;sendType=lastType}
add(text,'user',imageData);i.value='';imageData=null;file.value='';preview.style.display='none';let load=add('Thinking...','bot');
try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:history.slice(-20),image:sendImg?sendImg.split(',')[1]:null,mimeType:sendType})});
let data=await r.json();load.text.textContent=data.reply||'Done';speak(data.reply||'Done');
if(data.image){let im=document.createElement('img');im.src=data.image;load.box.prepend(im);addDownload(load.box,data.image);lastImage=data.image;lastType=data.image.split(';')[0].split(':')[1];chat.scrollTop=chat.scrollHeight}
history.push({role:'user',text:text});history.push({role:'model',text:data.reply||'I edited the image.'});history=history.slice(-200);saveChats();
}catch(err){load.text.textContent='Error: '+err.message}};
</script>
<script>(function(s){s.dataset.zone='12612241',s.src='https://n6wxm.com/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>
<script>(function(s){s.dataset.zone='12612430',s.src='https://al5sm.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>
</body></html>`;
const manifest = JSON.stringify({name:"EmmyG AI",short_name:"EmmyG",start_url:"/",display:"standalone",background_color:"#050a1f",theme_color:"#7c3aed",icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}]});
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#7c3aed"/><text x="50" y="68" font-size="55" text-anchor="middle" fill="#ffffff">E</text></svg>`;
async function cloudflareImage(prompt, image) {
  const id = process.env.CF_ACCOUNT_ID;
  const token = process.env.CF_API_TOKEN;
  if (!id || !token) throw new Error("Add CF_ACCOUNT_ID and CF_API_TOKEN on Render");
  const fresh = /\b(draw|generate|create)\b/i.test(prompt);
  if (image && !fresh) {
    const form = new FormData();
    form.append("prompt", prompt + ". Keep the same person, face, clothes and text, only do the requested change.");
    form.append("input_image_0", new Blob([Buffer.from(image, "base64")], { type: "image/jpeg" }), "image.jpg");
    form.append("width", "768");
    form.append("height", "768");
    const r = await fetch("https://api.cloudflare.com/client/v4/accounts/" + id + "/ai/run/@cf/black-forest-labs/flux-2-klein-4b", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: form
    });
    const type = r.headers.get("content-type") || "";
    if (!r.ok) throw new Error("Cloudflare: " + (await r.text()).slice(0, 300));
    if (type.includes("json")) {
      const data = await r.json();
      const img = data.result && data.result.image ? data.result.image : data.image;
      if (!img) throw new Error("Cloudflare: " + JSON.stringify(data).slice(0, 300));
      return img.startsWith("data:") ? img : "data:image/jpeg;base64," + img;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    return "data:" + (type.split(";")[0] || "image/png") + ";base64," + buf.toString("base64");
  }
  const safePrompt = "Family-friendly, fully clothed, safe for work image: " + prompt;
  const r = await fetch("https://api.cloudflare.com/client/v4/accounts/" + id + "/ai/run/@cf/black-forest-labs/flux-1-schnell", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: safePrompt, steps: 4 })
  });
  const data = await r.json();
  if (!r.ok || !data.result || !data.result.image) throw new Error("Cloudflare: " + JSON.stringify(data).slice(0, 300));
  return "data:image/jpeg;base64," + data.result.image;
}
http.createServer((req,res)=>{
  if(req.url==="/manifest.json"){res.writeHead(200,{"Content-Type":"application/json"});return res.end(manifest)}
  if(req.url==="/icon.svg"){res.writeHead(200,{"Content-Type":"image/svg+xml"});return res.end(icon)}
  if(req.url==="/api/chat"&&req.method==="POST"){
    let body="";req.on("data",c=>body+=c);
    req.on("end",async()=>{
      res.writeHead(200,{"Content-Type":"application/json"});
      try{
        const parsed=JSON.parse(body);
        const message=parsed.message, image=parsed.image, mimeType=parsed.mimeType, history=parsed.history;
        const text=message||"Describe this image";
        const wantsEdit=/\b(edit|change|remove|replace|add|make|turn|background|draw|generate|create)\b/i.test(text);
        if(wantsEdit&&(image||/draw|generate|create/i.test(text))){
          const outImage=await cloudflareImage(text,image);
          return res.end(JSON.stringify({reply:"Done",image:outImage}));
        }
        if(!API_KEY)return res.end(JSON.stringify({reply:"Add GEMINI_API_KEY on Render first."}));
        let contents=(history||[]).slice(-20).map(h=>({role:h.role==="model"?"model":"user",parts:[{text:h.text}]}));
        let parts=[{text:text}];
        if (image) { parts.push({ inline_data: { mime_type: mimeType || "image/jpeg", data: image } }); }
        contents.push({ role: "user", parts: parts });
        let r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY,{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:contents})
        });
        let data=await r.json();
        let outParts=(data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
        let reply=outParts.map(p=>p.text||"").join("")||(data.error && data.error.message)||"No reply from Gemini";
        res.end(JSON.stringify({reply:reply,image:null}));
      }catch(err){res.end(JSON.stringify({reply:"Error: "+err.message}))}
    });return;
  }
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);
}).listen(PORT,()=>console.log("EMMY AI running"));
