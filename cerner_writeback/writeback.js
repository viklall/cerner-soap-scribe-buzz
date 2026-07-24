// Step 5: push a finished SOAP note into the Cerner sandbox as a FHIR R4
// DocumentReference, using the access token from oauth.js.
//
// Input shape (from steps 1-4): { patientId, encounterId, noteText, author }
// noteText is used as-is (HealthScribe's SOAP output, per the earlier research
// decision) — no custom template mapping applied.

const { fhirBaseUrl } = require("./oauth");

function buildDocumentReference({ patientId, encounterId, noteText, author }) {
  if (!patientId) throw new Error("patientId is required");
  if (!noteText) throw new Error("noteText is required");

  return {
    resourceType: "DocumentReference",
    status: "current",
    type: {
      coding: [
        {
          system: "http://loinc.org",
          code: "34109-9",
          display: "Note",
        },
      ],
    },
    subject: { reference: `Patient/${patientId}` },
    context: encounterId ? { encounter: [{ reference: `Encounter/${encounterId}` }] } : undefined,
    author: author ? [{ display: author }] : undefined,
    content: [
      {
        attachment: {
          contentType: "text/plain",
          data: Buffer.from(noteText, "utf-8").toString("base64"),
        },
      },
    ],
  };
}

async function writeSoapNote({ accessToken, patientId, encounterId, noteText, author }) {
  const documentReference = buildDocumentReference({ patientId, encounterId, noteText, author });

  const res = await fetch(`${fhirBaseUrl()}/DocumentReference`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/fhir+json",
      Accept: "application/fhir+json",
    },
    body: JSON.stringify(documentReference),
  });

  if (!res.ok) {
    throw new Error(`Cerner write-back failed: ${res.status} ${await res.text()}`);
  }

  return res.json(); // created DocumentReference, including its Cerner-assigned id
}

module.exports = { buildDocumentReference, writeSoapNote };
