const recordBtn = document.getElementById("recordBtn");
const stopBtn = document.getElementById("stopBtn");
const uploadBtn = document.getElementById("uploadBtn");
const preview = document.getElementById("preview");
const status = document.getElementById("status");
const noteSection = document.getElementById("noteSection");
const noteText = document.getElementById("noteText");
const pushBtn = document.getElementById("pushBtn");
const pushStatus = document.getElementById("pushStatus");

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
    const result = await res.json();
    status.textContent = "Transcribed and drafted. Review the note below before pushing.";
    noteText.value = result.noteText;
    noteSection.hidden = false;
  } catch (err) {
    status.textContent = `Error: ${err.message}`;
    uploadBtn.disabled = false;
  }
});

pushBtn.addEventListener("click", async () => {
  pushStatus.textContent = "Pushing to Cerner...";
  pushBtn.disabled = true;

  try {
    const res = await fetch("/api/writeback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noteText: noteText.value, author: "cerner-soap-scribe" }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || `Push failed: ${res.status}`);
    pushStatus.textContent = `Pushed — Cerner DocumentReference id: ${result.id}`;
  } catch (err) {
    pushStatus.textContent = `Error: ${err.message}. If not connected yet, click "Connect to Cerner" first.`;
  } finally {
    pushBtn.disabled = false;
  }
});
