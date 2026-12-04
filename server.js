const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "18mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    provider: "Google Gemini",
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: "Render Environment में GEMINI_API_KEY सेट नहीं है।" });
    }

    const { frames, reelUrl, category, caption, context } = req.body || {};
    if (!Array.isArray(frames) || frames.length === 0) {
      return res.status(400).json({ error: "कृपया Reel वीडियो अपलोड करें ताकि उसके फ्रेम का विश्लेषण हो सके।" });
    }

    const prompt = `तुम एक उपयोगी Instagram Reels content auditor हो। नीचे दिए गए वीडियो के चुने हुए visual frames और यूज़र के संदर्भ के आधार पर हिंदी/हिंग्लिश में व्यावहारिक रिपोर्ट बनाओ।
किसी भी बात को तथ्य की तरह मत बताओ यदि वह फ्रेम से साबित नहीं होती। जहाँ अनुमान हो, उसे अनुमान कहो।
100% viral होने, निश्चित views या followers की गारंटी मत देना।
रिपोर्ट में ये headings रखो:
1. Overall Audit
2. Reel की अच्छी बातें
3. सुधार की ज़रूरत (केवल दिखने वाली बातें)
4. शुरुआत के 3 Hook विकल्प
5. Editing और pacing सुझाव
6. 3 Title विकल्प
7. बेहतर Caption
8. 8-12 relevant Hashtags
9. 5-10 Search Keywords
10. अगली 3 Reel Ideas
11. Upload से पहले Checklist
12. Instagram Insights में किन metrics को देखना चाहिए

यूज़र की जानकारी:
Reel URL: ${reelUrl || "नहीं दिया"}
Category: ${category || "नहीं बताई"}
मौजूदा Caption: ${caption || "नहीं दिया"}
अतिरिक्त संदर्भ: ${context || "नहीं दिया"}

उत्तर स्पष्ट, ईमानदार और लागू करने योग्य रखो।`;

    const parts = [{ text: prompt }];
    for (const frame of frames.slice(0, 6)) {
      if (!frame || typeof frame.data !== "string") continue;
      const mimeType = frame.mimeType || "image/jpeg";
      parts.push({ inline_data: { mime_type: mimeType, data: frame.data } });
    }

    if (parts.length === 1) {
      return res.status(400).json({ error: "वीडियो से कोई मान्य फ्रेम नहीं मिला। MP4 या WebM वीडियो आज़माएँ।" });
    }

    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const apiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 3500 }
      })
    });

    const payload = await apiResponse.json().catch(() => ({}));
    if (!apiResponse.ok) {
      const message = payload?.error?.message || `Gemini API request failed (${apiResponse.status})`;
      return res.status(apiResponse.status).json({ error: message });
    }

    const text = (payload.candidates?.[0]?.content?.parts || [])
      .map(part => part.text || "")
      .join("\n")
      .trim();

    if (!text) return res.status(502).json({ error: "Gemini से खाली जवाब मिला। दोबारा कोशिश करें।" });
    res.json({ result: text });
  } catch (error) {
    console.error("Analyze error:", error);
    res.status(500).json({ error: "सर्वर में समस्या आई। Render के Logs देखें और फिर कोशिश करें।" });
  }
});

app.listen(PORT, () => console.log(`Viral Reels AI running on port ${PORT}`));
