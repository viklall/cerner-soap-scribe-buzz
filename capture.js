const recordBtn = document.getElementById("recordBtn");
const stopBtn = document.getElementById("stopBtn");
const uploadBtn = document.getElementById("uploadBtn");
const preview = document.getElementById("preview");
const status = document.getElementById("status");

let mediaRecorder;
let chunks = [];
let audioBlob;

recordBtn.addEventListener("click", async () => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  mediaRecorder = new MediaRecorder(stream);
  chunks = [];

  mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
  mediaRecorder.onstop = () => {
    audioBlob = new Blob(chunks, { type: "audio/webm" });
    preview.src = URL.createObjectURL(audioBlob);
    preview.hidden = false;
    uploadBtn.disabled = false;
    stream.getTracks().forEach((track) => track.stop());
  };

  mediaRecorder.start();
  status.textContent = "Recording...";
  recordBtn.disabled = true;
  stopBtn.disabled = false;
});

stopBtn.addEventListener("click", () => {
  mediaRecorder.stop();
  status.textContent = "Recording stopped. Review, then upload.";
  recordBtn.disabled = false;
  stopBtn.disabled = true;
});

uploadBtn.addEventListener("click", async () => {
  status.textContent = "Uploading...";
  uploadBtn.disabled = true;

  try {
    const res = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "audio/webm" },
      body: audioBlob,
    });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
    status.textContent = "Uploaded. Processing will run diarize -> transcribe -> SOAP draft.";
  } catch (err) {
    status.textContent = `Error: ${err.message}`;
    uploadBtn.disabled = false;
  }
});
