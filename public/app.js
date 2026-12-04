const form = document.getElementById("auditForm");
const videoInput = document.getElementById("video");
const statusBox = document.getElementById("status");
const submitBtn = document.getElementById("submitBtn");
const resultCard = document.getElementById("resultCard");
const resultBox = document.getElementById("result");

function captureFrames(file, maxFrames = 6) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = async () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        URL.revokeObjectURL(url); return reject(new Error("वीडियो की अवधि पढ़ी नहीं जा सकी।"));
      }
      const count = Math.min(maxFrames, Math.max(1, Math.ceil(duration / 4)));
      const times = Array.from({length: count}, (_, i) =>
        count === 1 ? Math.min(0.2, duration / 2) : Math.min(duration - 0.1, (duration * (i + 1)) / (count + 1))
      );
      const frames = [];
      try {
        for (const time of times) {
          await new Promise((ok, fail) => {
            video.onseeked = ok;
            video.onerror = fail;
            video.currentTime = time;
          });
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 900 / video.videoWidth);
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
          frames.push({ mimeType: "image/jpeg", data: dataUrl.split(",")[1] });
        }
        URL.revokeObjectURL(url);
        resolve(frames);
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(new Error("वीडियो के फ्रेम नहीं पढ़ पाए। MP4 वीडियो आज़माएँ।"));
      }
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("यह वीडियो format browser में नहीं खुला। MP4/WebM आज़माएँ।")); };
    video.src = url;
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = videoInput.files[0];
  if (!file) return;
  submitBtn.disabled = true;
  resultCard.hidden = true;
  statusBox.textContent = "वीडियो के sample frames तैयार हो रहे हैं...";
  try {
    const frames = await captureFrames(file);
    statusBox.textContent = "Gemini AI आपकी Reel का विश्लेषण कर रहा है...";
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        frames,
        reelUrl: document.getElementById("reelUrl").value,
        category: document.getElementById("category").value,
        caption: document.getElementById("caption").value,
        context: document.getElementById("context").value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request पूरा नहीं हुआ।");
    resultBox.textContent = data.result;
    resultCard.hidden = false;
    statusBox.textContent = "Audit पूरा हुआ।";
  } catch (error) {
    statusBox.textContent = error.message;
  } finally {
    submitBtn.disabled = false;
  }
});

document.getElementById("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(resultBox.textContent);
    statusBox.textContent = "Report copy हो गई।";
  } catch {
    statusBox.textContent = "Copy नहीं हुआ; report को select करके copy करें।";
  }
});
