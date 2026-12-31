const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();
app.use(express.json({ limit: "20mb" }));
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  const files = ["index.html", "public/index.html"];
  for (const f of files) {
    const p = path.join(__dirname, f);
    if (fs.existsSync(p)) return res.sendFile(p);
  }
  res.send("EMMY AI running");
});

async function cloudflareImage(prompt, imageBase64) {
  const accountId = process.env.CF_ACCOUNT_ID;
  const token = process.env.CF_API_TOKEN;
  if (!accountId || !token) throw new Error("CF_ACCOUNT_ID or CF_API_TOKEN missing for Render");
  const cleanPrompt = prompt || "Edit this image, keep it clean and professional";

  if (imageBase64) {
    const bytes = Array.from(Buffer.from(imageBase64, "base64"));
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/runwayml/stable-diffusion-v1-5-img2img`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: cleanPrompt, image: bytes, strength: 0.65, num_steps: 20, guidance: 7.5 })
    });
    if (!r.ok) throw new Error("Cloudflare image error: " + await r.text());
    const buf = Buffer.from(await r.arrayBuffer());
    return "data:image/png;base64," + buf.toString("base64");
  }

  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: cleanPrompt, steps: 4 })
  });
  const data = await r.json();
  if (!r.ok || !data.result?.image) throw new Error("Cloudflare image error: " + JSON.stringify(data));
  return "data:image/jpeg;base64," + data.result.image;
}

async function handleChat(req, res) {
  try {
    const body = req.body || {};
    const message = body.message || body.prompt || body.text || body.input || "";
    let image = body.image || body.imageData || body.file || null;
    let mimeType = body.mimeType || "image/jpeg";
    if (image && image.includes(",")) {
      const m = image.match(/^data:(.*?);base64,/);
      if (m) mimeType = m[1];
      image = image.split(",")[1];
    }
    const wantsImage = /\b(image|edit|flyer|poster|picture|photo|draw|generate|change|background|design)\b/i.test(message) && (image || /\b(generate|draw|create|make)\b/i.test(message));

    if (wantsImage) {
      const outImage = await cloudflareImage(message, image);
      const reply = "Done, na your image be this.";
      return res.json({ reply, text: reply, response: reply, image: outImage, imageData: outImage, imageUrl: outImage });
    }

    const parts = [{ text: message || "Hello" }];
    if (image) parts.push({ inlineData: { mimeType, data: image } });
    const contents = [];
    if (Array.isArray(body.history)) {
      for (const h of body.history.slice(-10)) {
        const t = h.content || h.text || h.message;
        if (t) contents.push({ role: h.role === "assistant" || h.role === "model" ? "model" : "user", parts: [{ text: String(t) }] });
      }
    }
    contents.push({ role: "user", parts });

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are EMMY AI, a friendly helpful assistant. Reply in the same language style as the user." }] },
        contents,
        generationConfig: { temperature: 0.7 }
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || JSON.stringify(data));
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "No response";
    res.json({ reply, text: reply, response: reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ reply: "Error: " + e.message, text: "Error: " + e.message, error: e.message });
  }
}

app.post("/chat", handleChat);
app.post("/api/chat", handleChat);
app.post("/api/generate", handleChat);
app.post("/generate", handleChat);
app.post("/message", handleChat);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("EMMY AI running on port " + PORT));
