const http = require("http");
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const html = `<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EMMY AI</title><link rel="manifest" href="/manifest.json">
<link rel="icon" href="/icon.svg">
<meta name="theme-color" content="#7c3aed">
<style>
*{margin:0;box-sizing:border-box;font-family:Arial}
body{background:#050a1f;color:#fff;height:100vh;display:flex;flex-direction:column}
header{text-align:center;padding:20px}h1{color:#38bdf8;letter-spacing:3px}
p{color:#94a3b8;font-size:12px;letter-spacing:2px}
#chat{flex:1;overflow:auto;padding:15px;display:flex;flex-direction:column;gap:10px}
.msg{max-width:80%;padding:12px;border-radius:18px}
.user{align-self:flex-end;background:#2563eb}.bot{align-self:flex-start;background:#1e293b}
form{display:flex;gap:10px;padding:15px;background:#0f172a}
input{flex:1;padding:14px;border-radius:25px;border:1px solid #334155;background:#020617;color:#fff}
button{padding:0 22px;border:0;border-radius:25px;background:#38bdf8;font-weight:bold}
</style></head><body>
<header><h1>EMMY AI</h1><p>POWERING THE FUTURE</p></header>
<div id="chat"><div class="msg bot">Hello, I am EMMY AI. Ask me anything.</div></div>
<form id="f"><input id="i" placeholder="Message EMMY AI..."><button>Send</button></form>
<script>
const chat=document.getElementById('chat'),f=document.getElementById('f'),i=document.getElementById('i');
function add(t,w){let d=document.createElement('div');d.className='msg '+w;d.textContent=t;chat.appendChild(d);chat.scrollTop=chat.scrollHeight;return d}
f.onsubmit=async e=>{e.preventDefault();let text=i.value.trim();if(!text)return;add(text,'user');i.value='';let load=add('Thinking...','bot');
try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text})});
let data=await r.json();load.textContent=data.reply}catch(err){load.textContent='Error: '+err.message}};
</script></body></html>`;
http.createServer(async (req, res) => {if(req.url==="/manifest.json"){res.writeHead(200,{"Content-Type":"application/manifest+json"});return res.end(require("fs").readFileSync("manifest.json"));}
if(req.url==="/icon.svg"){res.writeHead(200,{"Content-Type":"image/svg+xml"});return res.end(require("fs").readFileSync("icon.svg"));}
  if (req.url === "/api/chat" && req.method === "POST") {
    let body = "";
    req.on("data", c => body += c);
    req.on("end", async () => {
      res.writeHead(200, {"Content-Type":"application/json"});
      try {
        if (!API_KEY) return res.end(JSON.stringify({reply:"Add GEMINI_API_KEY for SnapDeploy first."}));
        const {message} = JSON.parse(body);
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
          method:"POST",
          headers:{"Content-Type":"application/json","x-goog-api-key":API_KEY},
          body:JSON.stringify({contents:[{parts:[{text:message}]}]})
        });
        const data = await r.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data);
        res.end(JSON.stringify({reply}));
      } catch(e) { res.end(JSON.stringify({reply:"Server error: "+e.message})); }
    });
  } else {
    res.writeHead(200, {"Content-Type":"text/html"});
    res.end(html);
  }
}).listen(PORT, () => console.log("EMMY AI running"));
