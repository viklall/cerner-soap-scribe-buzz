// Cerner/Oracle Health sandbox auth via SMART-on-FHIR authorization-code + PKCE.
// No client secret required — sandbox apps register as public clients.
//
// Required env vars:
//   CERNER_CLIENT_ID     (default below is the sandbox client already registered)
//   CERNER_TENANT_ID     sandbox tenant id from the app registration in code.cerner.com
//   CERNER_REDIRECT_URI  must exactly match the redirect URI on that registration
//
// Endpoint pattern below follows Cerner's documented SMART-v1 sandbox layout
// (authorization.cerner.com / fhir-ehr-code.cerner.com). Verify against the
// actual app registration before pointing this at anything but throwaway
// sandbox data — tenant id and redirect URI are registration-specific.

const crypto = require("crypto");

const CLIENT_ID = process.env.CERNER_CLIENT_ID || "c52afd29-60bd-4ddf-800f-b175bd91be59";
const TENANT_ID = process.env.CERNER_TENANT_ID;
const REDIRECT_URI = process.env.CERNER_REDIRECT_URI;

const AUTHORIZE_BASE = "https://authorization.cerner.com/tenants";
const TOKEN_PATH = "protocols/oauth2/profiles/smart-v1/token";
const AUTHORIZE_PATH = "protocols/oauth2/profiles/smart-v1/personas/provider/authorize";

function fhirBaseUrl() {
  requireTenant();
  return `https://fhir-ehr-code.cerner.com/r4/${TENANT_ID}`;
}

function requireTenant() {
  if (!TENANT_ID) {
    throw new Error(
      "CERNER_TENANT_ID not set — get this from the app registration in code.cerner.com"
    );
  }
}

function requireRedirect() {
  if (!REDIRECT_URI) {
    throw new Error(
      "CERNER_REDIRECT_URI not set — must match the redirect URI on the app registration"
    );
  }
}

function base64url(buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function generatePkcePair() {
  const verifier = base64url(crypto.randomBytes(32));
  const challenge = base64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

// state should be a per-session random value the caller stores and checks on callback.
function buildAuthorizeUrl({ state, codeChallenge, scope }) {
  requireTenant();
  requireRedirect();
  const url = new URL(`${AUTHORIZE_BASE}/${TENANT_ID}/${AUTHORIZE_PATH}`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", CLIENT_ID);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("scope", scope || "patient/DocumentReference.write launch/patient offline_access");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("aud", fhirBaseUrl());
  return url.toString();
}

async function exchangeCodeForToken({ code, codeVerifier }) {
  requireTenant();
  requireRedirect();
  const res = await fetch(`${AUTHORIZE_BASE}/${TENANT_ID}/${TOKEN_PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      code_verifier: codeVerifier,
    }),
  });
  if (!res.ok) {
    throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  }
  return res.json(); // { access_token, refresh_token, expires_in, patient, ... }
}

async function refreshAccessToken(refreshToken) {
  requireTenant();
  const res = await fetch(`${AUTHORIZE_BASE}/${TENANT_ID}/${TOKEN_PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: CLIENT_ID,
    }),
  });
  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

module.exports = {
  CLIENT_ID,
  generatePkcePair,
  buildAuthorizeUrl,
  exchangeCodeForToken,
  refreshAccessToken,
  fhirBaseUrl,
};
