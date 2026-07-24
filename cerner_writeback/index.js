// Express router for step 5 (Cerner OAuth + write-back). Mounted in server.js.
//
// Flow:
//   GET  /auth/cerner/login    -> redirects to Cerner's authorize screen
//   GET  /auth/cerner/callback -> exchanges the code for a token, stores it
//   POST /api/writeback        -> pushes a SOAP note to the authenticated patient
//
// Token storage is in-memory and single-tenant (fine for a sandbox demo with
// one clinician session at a time) — swap for per-session storage before
// this handles concurrent real users.

const express = require("express");
const { generatePkcePair, buildAuthorizeUrl, exchangeCodeForToken } = require("./oauth");
const { writeSoapNote } = require("./writeback");

const router = express.Router();

let pending = null; // { state, codeVerifier } while the OAuth redirect is in flight
let session = null; // { accessToken, refreshToken, patient, expiresAt }

router.get("/auth/cerner/login", (req, res) => {
  const { verifier, challenge } = generatePkcePair();
  const state = require("crypto").randomBytes(16).toString("hex");
  pending = { state, codeVerifier: verifier };
  try {
    const url = buildAuthorizeUrl({ state, codeChallenge: challenge });
    res.redirect(url);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function handleCallback(req, res) {
  const { code, state } = req.query;
  if (!pending || state !== pending.state) {
    return res.status(400).json({ error: "missing or mismatched state — restart /auth/cerner/login" });
  }
  try {
    const token = await exchangeCodeForToken({ code, codeVerifier: pending.codeVerifier });
    session = {
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      patient: token.patient,
      expiresAt: Date.now() + token.expires_in * 1000,
    };
    pending = null;
    res.json({ connected: true, patient: session.patient });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

router.get("/auth/cerner/callback", handleCallback);
// Also served at the exact path of the registered sandbox redirect URI
// (http://localhost:8080/callback) — Cerner will redirect the browser here,
// not to /auth/cerner/callback, so the server must answer at this path too
// when CERNER_REDIRECT_URI points at it (see cerner_writeback/README.md).
router.get("/callback", handleCallback);

router.post("/api/writeback", express.json(), async (req, res) => {
  if (!session) {
    return res.status(401).json({ error: "not connected to Cerner — visit /auth/cerner/login first" });
  }
  const { patientId, encounterId, noteText, author } = req.body || {};
  try {
    const result = await writeSoapNote({
      accessToken: session.accessToken,
      patientId: patientId || session.patient,
      encounterId,
      noteText,
      author,
    });
    res.json(result);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
