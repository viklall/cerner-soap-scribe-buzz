# cerner_writeback

Step 5 of the pipeline: SMART-on-FHIR OAuth (authorization-code + PKCE) against
the Cerner/Oracle Health sandbox, then push the finished SOAP note in as a FHIR
R4 `DocumentReference`.

## Required env vars

| Var | Notes |
|---|---|
| `CERNER_CLIENT_ID` | Defaults to the sandbox client already registered: `c52afd29-60bd-4ddf-800f-b175bd91be59` |
| `CERNER_TENANT_ID` | `ec2458f2-1e24-41c8-b71b-0e701af7583d` — Cerner's public open sandbox tenant. Confirmed live against this app registration: hitting `/auth/cerner/login` and following the redirect returns Cerner's real login/consent page (200), not an auth-server error. |
| `CERNER_REDIRECT_URI` | `http://localhost:8080/callback` — matches the app's registered Redirect URI on code.cerner.com exactly. |

No client secret — sandbox apps register as public clients using PKCE instead.

**Run the server on port 8080** (`PORT=8080 npm start`) when testing this flow end to end —
the registered redirect URI is `http://localhost:8080/callback`, which is a different
host:port + path than this app's own `/auth/cerner/callback` route. The router now also
answers at the bare `/callback` path (see `index.js`) so the two line up, but the port
still has to match: on `:3000` the OAuth redirect would land on a route nothing is
listening on.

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

- The full callback -> token exchange -> `POST /api/writeback` path — verified
  up through the login redirect landing on Cerner's real consent page; actually
  logging in and completing a write has not been exercised yet.
- Whether `DocumentReference` (vs. a Cerner-specific note-write endpoint) is
  what the sandbox expects — this is the FHIR-standard way to write a clinical
  note, but Cerner sandboxes sometimes gate specific resource types per app
  registration.
