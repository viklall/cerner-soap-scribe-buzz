// Steps 2-4 (diarize, transcribe, SOAP draft) — offline, no AWS/API keys.
//
// Transcription: faster-whisper (tiny.en, CPU) via transcribe.py.
// Diarization: pause-based heuristic (speaker turn = gap > 1.2s) in transcribe.py.
// SOAP drafting: keyword-based section classifier in soap.js.
//
// This trades clinical-grade NLP for something that runs entirely locally
// with no external service or credential dependency. The output is a draft
// for a clinician to review and edit, not a finished note — see soap.js.

const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { buildSoapNote } = require("./soap");

function transcribe(audioPath) {
  return new Promise((resolve, reject) => {
    const proc = spawn("python3", [path.join(__dirname, "transcribe.py"), audioPath]);
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (chunk) => (stdout += chunk));
    proc.stderr.on("data", (chunk) => (stderr += chunk));
    proc.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error(`transcribe.py exited ${code}: ${stderr || stdout}`));
      }
      try {
        const parsed = JSON.parse(stdout);
        if (parsed.error) return reject(new Error(parsed.error));
        resolve(parsed.segments);
      } catch (err) {
        reject(new Error(`Failed to parse transcribe.py output: ${err.message}`));
      }
    });
    proc.on("error", (err) => reject(new Error(`Failed to spawn python3: ${err.message}`)));
  });
}

async function processVisit(audioBuffer) {
  const tmpPath = path.join(os.tmpdir(), `visit-${Date.now()}.webm`);
  fs.writeFileSync(tmpPath, audioBuffer);
  try {
    const segments = await transcribe(tmpPath);
    const noteText = buildSoapNote(segments);
    return { segments, noteText };
  } finally {
    fs.unlink(tmpPath, () => {});
  }
}

module.exports = { processVisit };
