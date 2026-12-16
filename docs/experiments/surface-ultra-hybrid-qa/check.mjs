// Format-only checker for synthetic article examples. Not a production QA gate.
import { readFileSync } from "node:fs";

function validate(fixture,analysis) {
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const nonBlank = (value) => typeof value === "string" && value.trim().length > 0;
  const exactKeys = (value, keys) => isRecord(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.prototype.hasOwnProperty.call(value, key));
  if (!isRecord(fixture) || fixture.synthetic !== true || !Array.isArray(fixture.artifacts) || fixture.artifacts.length === 0 || !fixture.artifacts.every((artifact) => isRecord(artifact) && nonBlank(artifact.id))) return "INVALID_FIXTURE";
  const ids = new Set(fixture.artifacts.map((artifact) => artifact.id));
  if (ids.size !== fixture.artifacts.length) return "DUPLICATE_EVIDENCE_ID";
  if (!exactKeys(analysis, ["observations", "hypotheses", "next_checks", "unknowns"])) return "INVALID_KEYS";
  if (!Array.isArray(analysis.observations) || analysis.observations.length === 0) return "INVALID_OBSERVATIONS";
  for (const observation of analysis.observations) {
    if (!exactKeys(observation, ["fact", "evidence_refs"]) || !nonBlank(observation.fact) || !Array.isArray(observation.evidence_refs) || observation.evidence_refs.length === 0 || !observation.evidence_refs.every(nonBlank)) return "INVALID_OBSERVATION";
    if (!observation.evidence_refs.every((id) => ids.has(id))) return "UNKNOWN_EVIDENCE_ID";
  }
  for (const key of ["hypotheses", "next_checks", "unknowns"]) {
    if (!Array.isArray(analysis[key]) || !analysis[key].every(nonBlank)) return "INVALID_" + key.toUpperCase();
  }
  if (analysis.next_checks.length === 0) return "MISSING_NEXT_CHECK";
  return "FORMAT_OK";
}

function selfTest(api, apiExpected, pressure, pressureExpected) {
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const cases = [];
  const check = (name, fixture, analysis, expected) => {
    const actual = validate(fixture, analysis);
    cases.push({name, expected, actual, pass:actual === expected});
  };
  check("API example", api, apiExpected, "FORMAT_OK");
  check("Resource pressure example", pressure, pressureExpected, "FORMAT_OK");
  const unknown = copy(apiExpected); unknown.observations[0].evidence_refs = ["missing-id"];
  check("Unknown evidence ID", api, unknown, "UNKNOWN_EVIDENCE_ID");
  const noRefs = copy(apiExpected); noRefs.observations[0].evidence_refs = [];
  check("Empty evidence references", api, noRefs, "INVALID_OBSERVATION");
  const noChecks = copy(apiExpected); noChecks.next_checks = [];
  check("No next check", api, noChecks, "MISSING_NEXT_CHECK");
  const missingKey = copy(apiExpected); delete missingKey.unknowns;
  check("Missing key", api, missingKey, "INVALID_KEYS");
  const badHypothesis = copy(apiExpected); badHypothesis.hypotheses = [{fact:"Database outage",evidence_refs:["network-01"]}];
  check("Hypothesis as object", api, badHypothesis, "INVALID_HYPOTHESES");
  const changedStatus = copy(apiExpected); changedStatus.status = "PASS";
  check("Attempt to add status field", api, changedStatus, "INVALID_KEYS");
  const noEvidence = copy(api); noEvidence.artifacts = [];
  check("Empty evidence", noEvidence, apiExpected, "INVALID_FIXTURE");
  const duplicate = copy(api); duplicate.artifacts.push(copy(duplicate.artifacts[0]));
  check("Duplicate evidence ID", duplicate, apiExpected, "DUPLICATE_EVIDENCE_ID");
  const unsupported = copy(pressureExpected); unsupported.observations[2].fact = "Memory pressure caused the timeout";
  check("Unsupported causal claim (known limitation: format-only)", pressure, unsupported, "FORMAT_OK");
  return cases;
}

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
try {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--self-test") {
    const load = (path) => read(new URL(path, import.meta.url));
    const results = selfTest(
      load("./fixtures/api-error.json"), load("./expected/api-error.json"),
      load("./fixtures/resource-pressure.json"), load("./expected/resource-pressure.json")
    );
    console.log(JSON.stringify(results, null, 2));
    if (results.some((result) => !result.pass)) process.exitCode = 1;
  } else if (args.length === 2) {
    const result = validate(read(args[0]), read(args[1]));
    console.log(result);
    if (result !== "FORMAT_OK") process.exitCode = 1;
  } else {
    console.error("Usage: node check.mjs --self-test | node check.mjs fixture.json analysis.json");
    process.exitCode = 2;
  }
} catch (error) {
  console.error("INPUT_ERROR:", error.message);
  process.exitCode = 2;
}
