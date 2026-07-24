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

Scaffolding only — no pipeline code yet. Open questions (note-template format,
audio capture surface) are tracked in the plan doc above.

## Ownership

- Steps 1-3 (capture/diarize/transcribe/draft): Bumble
- Step 5 (Cerner OAuth + write-back): Fizz — sandbox Client ID already registered.
