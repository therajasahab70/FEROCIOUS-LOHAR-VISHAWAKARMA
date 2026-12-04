# Viral Reels AI — Gemini + Render

यह Node.js वेबसाइट है, Android app/APK नहीं। यह Google Gemini API को server-side call करती है।

## Render पर deploy
1. इस project की सभी files GitHub repository में upload करें।
2. Render में **New + → Web Service** चुनें और GitHub repository connect करें।
3. Runtime: **Node**
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Render → Environment में:
   - Key: `GEMINI_API_KEY`
   - Value: Google AI Studio से मिली अपनी Gemini API key
   - Optional Key: `GEMINI_MODEL`
   - Optional Value: `gemini-3.8-flash`
7. Save करें और deploy करें।

## Gemini API key
Google AI Studio में API key बनाएँ: https://aistudio.google.com/app/apikey

## सुरक्षा
- API key केवल Render Environment में रखें। इसे HTML/JavaScript या GitHub में न डालें।
- API key किसी के साथ साझा न करें।
- Gemini API की उपलब्धता, limits और billing आपके Google AI Studio project पर निर्भर हैं।

## सीमाएँ
- Instagram URL अपने-आप download/fetch नहीं होता। वीडियो फाइल upload करना आवश्यक है।
- Browser वीडियो से अधिकतम 6 visual sample frames निकालता है। यह version audio, हर frame की motion, private Instagram Insights, watch time या audience analytics नहीं पढ़ता।
- AI के सुझाव views या viral reach की गारंटी नहीं देते।
- Video file server पर save नहीं होती; browser में frames बनाए जाते हैं और चुने हुए frames analysis के लिए Gemini को भेजे जाते हैं।
