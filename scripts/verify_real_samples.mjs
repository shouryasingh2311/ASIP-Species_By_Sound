// Run from the repo root with the separate Task 2 workspace next to it.
// By default this only checks intake and playback. --save-qa writes one test row.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import Papa from "papaparse";
import { audioId, auditExport, headers } from "../src/lib/privacyGuard.js";

const workspace = realpathSync("../ASIP_Sample_Workspace");
assert(
  relative(realpathSync("."), workspace).startsWith(".." + sep),
  "Use a sibling workspace",
);
const session = "TS3365_E2E_VERIFY",
  reviewer = "R_QA";
const note = "Automated persistence check only. Exclude from evaluation.";
const url =
  process.env.REVIEW_URL || "https://asip-sound-review-workflow.vercel.app/";
const write = process.argv.includes("--save-qa");
const folder = join(workspace, "audio");
const original = join(
  workspace,
  "TS3361_Updated_Provenance_and_Readiness_Manifest_Smriti.csv",
);
const compat = process.argv.includes("--compat");
const manifest = compat
  ? join(workspace, "TS3365_compat_manifest.csv")
  : original;
if (compat) {
  const expected = readFileSync(original, "utf8")
    .replace(/^\uFEFF/, "")
    .replaceAll(
      "no raw audio or place details in ProjeX/GitHub",
      "no raw audio or recording details in ProjeX/GitHub",
    );
  assert(
    readFileSync(manifest, "utf8") === expected,
    "Unexpected compatibility manifest differences",
  );
}
console.log(
  compat ? "Using reworded handling guidance" : "Using original manifest",
);
const predictions = join(workspace, "Task3_BirdNET_Predictions_Matched.csv");
const ids = Array.from(
  { length: 25 },
  (_, i) => "CLIP_" + String(i + 1).padStart(3, "0"),
);
const files = readdirSync(folder).sort();
assert.deepEqual(files.map(audioId), ids);
assert(files.every((f) => statSync(join(folder, f)).size > 2048));
function csv(path) {
  const parsed = Papa.parse(readFileSync(path, "utf8"), {
    header: true,
    skipEmptyLines: true,
  });
  assert.equal(parsed.errors.length, 0);
  return parsed;
}
const guesses = csv(predictions).data;
assert.deepEqual(guesses.map((r) => r.Clip_ID).sort(), ids);
assert.deepEqual(
  csv(manifest)
    .data.map((r) => r.Clip_ID)
    .sort(),
  ids,
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1480, height: 960 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(30000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const cloud = () =>
    page.getByText("Cloud Synced: Supabase", { exact: true }).waitFor();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.name));
  // Block all mutations except the single, audited QA payload.
  let writes = 0;
  await page.route("**/*", (route) => {
    const req = route.request();
    if (["GET", "OPTIONS", "HEAD"].includes(req.method()))
      return route.continue();
    const endpoint = new URL(req.url());
    if (
      write &&
      req.method() === "POST" &&
      endpoint.hostname.endsWith(".supabase.co") &&
      endpoint.pathname === "/rest/v1/review_records" &&
      req.headers()["content-type"]?.includes("application/json")
    ) {
      const payload = req.postDataJSON();
      const row = payload[0];
      if (
        payload.length === 1 &&
        row?.session_id === session &&
        row.reviewer_id === reviewer &&
        row.clip_id === ids[0] &&
        row.reviewer_notes === note &&
        row.reviewer_decision === "Uncertain" &&
        auditExport(payload).ok
      ) {
        writes++;
        return route.continue();
      }
    }
    errors.push("Unexpected upload");
    return route.abort();
  });
  assert.equal((await page.goto(url)).status(), 200);
  if (write) await cloud();
  await page.getByLabel("Session ID").fill(session);
  await page.getByLabel("Reviewer ID").fill(reviewer);
  await page.locator("input[webkitdirectory]").setInputFiles(folder);
  await page.getByText("25 clips matched").waitFor();
  for (const [index, path] of [manifest, predictions].entries()) {
    const input = page.locator('input[accept=".csv"]').nth(index);
    await input.setInputFiles(path);
    await page.waitForFunction(
      (i) =>
        /\d+/.test(
          document.querySelectorAll('input[accept=".csv"]')[i].parentElement
            .textContent,
        ),
      index,
    );
    if (await page.getByRole("alert").count())
      throw Error(
        "Intake rejected input: " +
          (await page.getByRole("alert").allInnerTexts())
            .map((s) =>
              s.startsWith("Skipped") ? s : "privacy or intake warning",
            )
            .join(", "),
      );
    assert.match(await input.locator("..").innerText(), /\b25\b/);
  }
  await click("Start review");
  await page.getByText("Clip queue").waitFor();
  assert.deepEqual(await page.locator(".queue button").allInnerTexts(), ids);
  console.log(
    "PASS 25 audio, manifest and prediction IDs matched with no warnings",
  );
  for (const id of ["CLIP_001", "CLIP_012", "CLIP_024"]) {
    await click(id);
    await page.locator("strong").filter({ hasText: id }).waitFor();
    const guess = guesses.find((r) => r.Clip_ID === id);
    assert(
      (await page.locator("h2").allTextContents()).some((t) =>
        t.startsWith(guess.Predicted_Label),
      ),
    );
    await page.waitForFunction(() => {
      const c = document.querySelector("canvas"),
        a = document.querySelector("audio");
      if (c?.height !== 512 || !(a?.duration > 0)) return false;
      const data = c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height).data;
      const colors = new Set();
      for (let i = 0; i < data.length; i += 4)
        colors.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]);
      return colors.size > 10;
    });
    await click("Play");
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.35,
    );
    await click("Pause");
    console.log("PASS decode, nonblank STFT and playback", id);
  }
  if (write) {
    await click(ids[0]);
    await page.locator("strong").filter({ hasText: ids[0] }).waitFor();
    await page.getByRole("button", { name: /Uncertain/ }).click();
    await page.locator("textarea").fill(note);
    const saved = page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        r.url().includes("/rest/v1/review_records"),
    );
    await click("Save & Next ↵");
    assert((await saved).ok());
    await page.getByText(/CLIP_001 saved to Supabase/).waitFor();
    await cloud();
    assert.equal(writes, 1);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await cloud();
    await click("Records");
    await page.getByLabel("Session filter").selectOption(session);
    const rows = page.locator("tbody tr");
    assert.equal(await rows.count(), 1);
    assert.deepEqual((await rows.locator("td").allInnerTexts()).slice(0, 4), [
      ids[0],
      "standard",
      reviewer,
      "Uncertain",
    ]);
    await page.screenshot({
      path: join(workspace, "TS3365_post_reload_proof.png"),
    });
    await click("Export CSV");
    await page.getByText(/22\/22 columns present/).waitFor();
    await page
      .getByText("0 banned columns · 0 GPS patterns detected")
      .waitFor();
    const pending = page.waitForEvent("download");
    await click("Download Redacted CSV");
    const download = await pending;
    const result = csv(await download.path());
    assert.deepEqual(result.meta.fields, headers);
    assert.equal(result.data.length, 1);
    assert(auditExport(result.data).ok);
    const row = result.data[0];
    assert.equal(row.session_id, session);
    assert.equal(row.reviewer_id, reviewer);
    assert.equal(row.clip_id, ids[0]);
    assert.equal(row.reviewer_notes, note);
    assert.equal(
      row.predicted_label,
      guesses.find((r) => r.Clip_ID === ids[0]).Predicted_Label,
    );
    await download.saveAs(join(workspace, "TS3365_export_check.csv"));
    console.log(
      "PASS Supabase upsert, cleared-storage reload, audit and 22-column CSV",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
