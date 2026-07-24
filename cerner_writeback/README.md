# cerner_writeback

Step 5 of the pipeline: SMART-on-FHIR OAuth (authorization-code + PKCE) against
the Cerner/Oracle Health sandbox, then push the finished SOAP note in as a FHIR
R4 `DocumentReference`.

## Required env vars

| Var | Notes |
|---|---|
| `CERNER_CLIENT_ID` | Defaults to the sandbox client already registered: `c52afd29-60bd-4ddf-800f-b175bd91be59` |
| `CERNER_TENANT_ID` | Sandbox tenant id from the app registration in code.cerner.com — **not yet known, must be supplied** |
| `CERNER_REDIRECT_URI` | Must exactly match the redirect URI on that registration — **not yet known, must be supplied** |

No client secret — sandbox apps register as public clients using PKCE instead.

## Why PKCE and not a secret

The plan doc only recorded a Client ID, no secret. Cerner/Oracle Health's code
console registers sandbox SMART apps as public clients by default, which use
PKCE for the authorization-code exchange instead of a secret. If the actual
registration for this Client ID is confidential (has a secret), token exchange
will need `client_secret` added to `oauth.js` — flag if that's the case.

## Flow

1. `GET /auth/cerner/login` — redirects to Cerner's authorize screen.
2. `GET /auth/cerner/callback` — exchanges the code for a token (in-memory,
   single-session — fine for a sandbox demo, not for concurrent real users).
3. `POST /api/writeback` with `{ patientId, encounterId, noteText, author }`
   — posts the note as a `DocumentReference` to the authenticated patient.

`noteText` is written in as-is (matches the "use HealthScribe's SOAP output
as-is, no custom template" decision already reflected in the root README).

## Not yet verified

- `CERNER_TENANT_ID` and `CERNER_REDIRECT_URI` — need the actual app
  registration details from code.cerner.com before this can hit a real sandbox.
- Whether `DocumentReference` (vs. a Cerner-specific note-write endpoint) is
  what the sandbox expects — this is the FHIR-standard way to write a clinical
  note, but Cerner sandboxes sometimes gate specific resource types per app
  registration.
