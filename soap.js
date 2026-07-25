// Keyword-based SOAP section classifier — offline, no AWS/API keys.
// Buckets each transcript segment into Subjective/Objective/Assessment/Plan
// by simple keyword scoring. This is a heuristic draft, not clinical NLP —
// intended to give a clinician a structured starting point to edit, not a
// final note.

const KEYWORDS = {
  objective: ["temperature", "exam", "vitals", "blood pressure", "pulse", "listen to", "auscultat", "inspect", "palpat"],
  assessment: ["assessment", "diagnos", "signs of", "consistent with", "impression", "likely"],
  plan: ["plan is", "prescribe", "follow up", "follow-up", "recommend", "refer", "return if", "continue"],
};

function classify(text) {
  const lower = text.toLowerCase();
  for (const [section, keywords] of Object.entries(KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) return section;
  }
  return "subjective";
}

function buildSoapNote(segments) {
  const sections = { subjective: [], objective: [], assessment: [], plan: [] };
  for (const seg of segments) {
    sections[classify(seg.text)].push(seg.text);
  }

  const format = (lines) => (lines.length ? lines.join(" ") : "(none noted)");

  return [
    "SOAP Note (auto-drafted from visit recording — review and edit before signing)",
    "",
    "Subjective:",
    format(sections.subjective),
    "",
    "Objective:",
    format(sections.objective),
    "",
    "Assessment:",
    format(sections.assessment),
    "",
    "Plan:",
    format(sections.plan),
  ].join("\n");
}

module.exports = { buildSoapNote, classify };
