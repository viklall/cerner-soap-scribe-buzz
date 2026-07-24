// Steps 2-4 (diarize, transcribe, SOAP draft) via AWS HealthScribe.
// Step 5 (Cerner write-back) is Fizz's piece — see README "Ownership".
//
// NOT WIRED UP YET: this environment has no AWS credentials, no S3 bucket to
// stage audio for HealthScribe, and no Cerner client secret. Calling
// processVisit() today will throw. Filling this in requires:
//   - AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_REGION (us-east-1, per
//     RESEARCH/ASR_DIARIZATION_OPTIONS.md — HealthScribe is region-limited)
//   - an S3 bucket HealthScribe can read the uploaded audio from
//   - the HealthScribe StartMedicalScribeJob / GetMedicalScribeJob calls
//     (see AWS SDK healthscribe / transcribe-service client)

async function processVisit(audioBuffer) {
  if (!process.env.AWS_ACCESS_KEY_ID) {
    throw new Error(
      "AWS credentials not configured — see pipeline.js header for what's needed"
    );
  }

  // TODO: upload audioBuffer to S3, start a HealthScribe job, poll for
  // completion, return the diarized transcript + SOAP note draft.
  throw new Error("processVisit is not implemented yet");
}

module.exports = { processVisit };
