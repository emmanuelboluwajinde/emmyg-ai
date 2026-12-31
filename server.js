const http = require("http");
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;

const html = `<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EMMY AI</title>
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/icon.svg">
<meta name="theme-color" content="#7c3aed">
<style>
*{margin:0;box-sizing:border-box;font-family:Arial}
body{background:#050a1f;color:#fff;height:100vh;display:flex;flex-direction:column}
header{text-align:center;padding:20px}h1{color:#38bdf8;letter-spacing:3px}
p{color:#94a3b8;font-size:12px;letter-spacing:2px}
#chat{flex:1;overflow:auto;padding:15px;display:flex;flex-direction:column;gap:10px}
.msg{max-width:80%;padding:12px;border-radius:18px;white-space:pre-wrap;word-wrap:break-word}
.user{align-self:flex-end;background:#2563eb}.bot{align-self:flex-start;background:#1e293b}
.msg img{max-width:100%;border-radius:12px;margin-bottom:8px}
#preview{display:none;padding:10px 15px;background:#0f172a}
#preview img{height:70px;border-radius:10px}
#preview button{background:#ef4444;color:#fff;border:0;border-radius:50%;width:28px;height:28px;margin-left:8px}
form{display:flex;gap:8px;padding:15px;background:#0f172a;align-items:center}
input[type=text]{flex:1;padding:14px;border-radius:25px;border:1px solid #334155;background:#020617;color:#fff}
button{padding:0 18px;height:48px;border:0;border-radius:25px;background:#38bdf8;font-weight:bold}
#plus{width:48px;padding:0;font-size:24px;background:#7c3aed;color:#fff}
</style></head><body>
<header><h1>EMMY AI</h1><p>POWERING THE FUTURE</p></header>
<div id="chat"><div class="msg bot">Hello, I am EMMY AI. Ask me anything, or upload an image 📸</div></div>
<div id="preview"><img id="pimg"><button type="button" id="remove">×</button></div>
<form id="f">
<button type="button" id="plus">+</button>
<input type="file" id="file" accept="image/*" hidden>
<input type="text" id="i" placeholder="Message EMMY AI...">
<button>Send</button>
</form>
<script>
const chat=document.getElementById('chat'),f=document.getElementById('f'),i=document.getElementById('i');
const file=document.getElementById('file'),preview=document.getElementById('preview'),pimg=document.getElementById('pimg');
let imageData=null,imageType=null,lastImage=null,lastType=null,history=[];
document.getElementById('plus').onclick=()=>file.click();
file.onchange=()=>{let img=file.files[0];if(!img)return;imageType=img.type;let r=new FileReader();r.onload=()=>{imageData=r.result;pimg.src=r.result;preview.style.display='block'};r.readAsDataURL(img)};
document.getElementById('remove').onclick=()=>{imageData=null;file.value='';preview.style.display='none'};
function add(t,w,img){let d=document.createElement('div');d.className='msg '+w;if(img){let im=document.createElement('img');im.src=img;d.appendChild(im)}let s=document.createElement('div');s.textContent=t;d.appendChild(s);chat.appendChild(d);chat.scrollTop=chat.scrollHeight;return {box:d,text:s}}
f.onsubmit=async e=>{e.preventDefault();let text=i.value.trim();if(!text&&!imageData)return;if(!text)text='Describe this image';
let sendImg=imageData,sendType=imageType;
if(sendImg){lastImage=sendImg;lastType=sendType}
else if(lastImage && /image|picture|photo|background|change|edit|remove|add|make|am|it|this|that/i.test(text)){sendImg=lastImage;sendType=lastType}
add(text,'user',imageData);i.value='';imageData=null;file.value='';preview.style.display='none';let load=add('Thinking...','bot');
try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:history,image:sendImg?sendImg.split(',')[1]:null,mimeType:sendType})});
let data=await r.json();load.text.textContent=data.reply||'Done';
if(data.image){let im=document.createElement('img');im.src=data.image;load.box.prepend(im);lastImage=data.image;lastType=data.image.split(';')[0].split(':')[1];chat.scrollTop=chat.scrollHeight}
history.push({role:'user',text:text});history.push({role:'model',text:data.reply||'I edited the image.'});history=history.slice(-20);
}catch(err){load.text.textContent='Error: '+err.message}};
</script></body></html>`;

const manifest = JSON.stringify({name:"EmmyG AI",short_name:"EmmyG",start_url:"/",display:"standalone",background_color:"#050a1f",theme_color:"#7c3aed",icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}]});
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#7c3aed"/><text x="50" y="68" font-size="55" text-anchor="middle">🤖</text></svg>`;

http.createServer((req,res)=>{
  if(req.url==="/manifest.json"){res.writeHead(200,{"Content-Type":"application/json"});return res.end(manifest)}
  if(req.url==="/icon.svg"){res.writeHead(200,{"Content-Type":"image/svg+xml"});return res.end(icon)}
  if(req.url==="/api/chat"&&req.method==="POST"){
    let body="";req.on("data",c=>body+=c);
    req.on("end",async()=>{
      res.writeHead(200,{"Content-Type":"application/json"});
      try{
        if(!API_KEY)return res.end(JSON.stringify({reply:"Add GEMINI_API_KEY for Render first."}));
        const {message,image,mimeType,history}=JSON.parse(body);
        const text=message||"Describe this image";
        const wantsEdit=/\b(edit|change|remove|replace|add|make|turn|background|draw|generate|create image)\b/i.test(text);
        const model=(wantsEdit&&(image||/draw|generate|create image/i.test(text)))?"gemini-3.1-flash-image":let model = isImageEdit ? "gemini-2.5-flash-image":"gemini-3.5-flash-lite";
        let contents=[];
        if(model==="gemini-3.5-flash-lite"){
          contents=(history||[]).slice(-20).map(h=>({role:h.role==="model"?"model":"user",parts:[{text:h.text}]}));
        }
        let parts=[{text}];
        if(image)parts.push({inline_data:{mime_type:mimeType||"image/jpeg",data:image}});
        contents.push({role:"user",parts});
        let payload={contents};
        if(model.includes("image"))payload.generationConfig={responseModalities:["TEXT","IMAGE"]};
        let r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`,{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
        });
        let data=await r.json();
        let outParts=data.candidates?.[0]?.content?.parts||[];
        let reply=outParts.map(p=>p.text||"").join("")||data.error?.message||"No reply from Gemini";
        let imgPart=outParts.find(p=>p.inlineData||p.inline_data);
        let imgData=imgPart?.inlineData||imgPart?.inline_data;
        let outImage=imgData?`data:${imgData.mimeType||imgData.mime_type||"image/png"};base64,${imgData.data}`:null;
        if(outImage&&!outParts.some(p=>p.text))reply="Done 🎨";
        res.end(JSON.stringify({reply,image:outImage}));
      }catch(err){res.end(JSON.stringify({reply:"Error: "+err.message}))}
    });return;
  }
  res.writeHead(200,{"Content-Type":"text/html"});res.end(html);
}).listen(PORT,()=>console.log("EMMY AI running"));
