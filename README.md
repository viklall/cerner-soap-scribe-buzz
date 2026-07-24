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
- **Diarize/transcribe/draft (steps 2-4):** not wired up — `pipeline.js` calls
  out to AWS HealthScribe per the recommendation in
  `RESEARCH/ASR_DIARIZATION_OPTIONS.md` (its SOAP output is used as-is, no
  custom template — also no preference given), but there are no AWS
  credentials in this environment yet, so `processVisit()` throws until
  those are supplied. See the header comment in `pipeline.js` for exactly
  what's needed.
- **Write-back (step 5):** working — `cerner_writeback/` implements SMART-on-FHIR
  OAuth (authorization-code + PKCE, no client secret) and posts the SOAP note
  as a FHIR `DocumentReference`. Blocked on two registration details not yet
  in the workspace: `CERNER_TENANT_ID` and `CERNER_REDIRECT_URI` (see
  `cerner_writeback/README.md`) — the routes return clean errors until those
  are set, rather than guessing.

## Run locally

```
npm install
npm start
```

Serves the capture page and `POST /api/visits` on `:3000`, plus the
Cerner write-back routes (`/auth/cerner/login`, `/auth/cerner/callback`,
`POST /api/writeback`). Upload will fail until AWS credentials are set (see
`pipeline.js`); write-back will fail until `CERNER_TENANT_ID` and
`CERNER_REDIRECT_URI` are set (see `cerner_writeback/README.md`).

## Ownership

- Steps 1-4 (capture/diarize/transcribe/draft): Bumble
- Step 5 (Cerner OAuth + write-back): Fizz — sandbox Client ID already registered.
