# cerner-soap-scribe

Pipeline: clinical visit recording → diarized transcript → SOAP note draft → write-back
into Cerner (sandbox OAuth app).

## Pipeline stages

1. **Capture** — record/ingest visit audio.
2. **Diarize** — separate clinician vs. patient speech.
3. **Transcribe** — speech-to-text on the diarized audio.
4. **Draft SOAP note** — turn the transcript into a structured SOAP note.
5. **Write-back to Cerner** — push the note into the sandbox patient record.

See the full plan and ASR/diarization option comparison in the team workspace:
`PLANS/CERNER_SOAP_PIPELINE_PLAN.md` and `RESEARCH/ASR_DIARIZATION_OPTIONS.md`.

## Status

- **Capture (step 1):** working — `index.html` + `capture.js`, browser
  `MediaRecorder` record/stop/upload flow, posts to `POST /api/visits`.
  Chosen as a default since no preference was given on the capture surface
  (web/mobile/upload) — swap out easily if that changes.
- **Diarize/transcribe/draft (steps 2-4):** working, offline — no AWS
  credentials exist in this workspace and none were forthcoming, so this
  no longer calls HealthScribe. `pipeline.js` shells out to `transcribe.py`
  (faster-whisper, `tiny.en`, CPU-only) for transcription, splits speaker
  turns on pause length (>1.2s gap) as a diarization stand-in, and
  `soap.js` buckets each segment into Subjective/Objective/Assessment/Plan
  by keyword. This is a heuristic draft for a clinician to edit, not
  clinical-grade NLP — see `soap.js` for the exact keyword lists. Verified
  end-to-end against a real webm/opus recording produced the same way the
  browser capture page does (see commit `8a647c8`).
- **Write-back (step 5):** working — `cerner_writeback/` implements SMART-on-FHIR
  OAuth (authorization-code + PKCE, no client secret) and posts the SOAP note
  as a FHIR `DocumentReference`. `CERNER_TENANT_ID`/`CERNER_REDIRECT_URI` are
  set to the verified sandbox tenant; the full OAuth round trip (provider
  standalone login, `portal`/`portal`) has been exercised live against
  Cerner's sandbox and succeeded.
- **End-to-end:** the capture page now shows the drafted SOAP note after
  upload and has a "Push to Cerner" button that calls `/api/writeback`
  directly — record → transcript → SOAP draft → Cerner document, all in
  one page.

## Run locally

```
pip3 install -r requirements.txt   # faster-whisper, downloads the tiny.en model on first run
npm install
npm start
```

Serves the capture page and `POST /api/visits` on `:3000`, plus the
Cerner write-back routes (`/auth/cerner/login`, `/auth/cerner/callback`,
`POST /api/writeback`). Requires `python3` on PATH for transcription.

## Ownership

- Steps 1-4 (capture/diarize/transcribe/draft): Bumble
- Step 5 (Cerner OAuth + write-back): Fizz — sandbox Client ID already registered.
