import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import Papa from "papaparse";
import { headers, auditExport } from "../src/lib/privacyGuard.js";
import { preview } from "vite";
const live = process.env.REVIEW_URL;
const server = live
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4181, strictPort: true },
    });
const url = live || "http://127.0.0.1:4181";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1480, height: 1020 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const session = "QA-" + Date.now();
  mkdirSync("evidence", { recursive: true });
  const shot = (id) =>
    page.screenshot({ path: "evidence/" + id + ".png", fullPage: true });
  assert.equal((await page.goto(url)).status(), 200);
  await page.getByLabel("Session ID").fill(session);
  assert.equal(await page.locator('input[type=file]:visible').count(), 0);
  if (live) await page.getByText("Cloud Synced: Supabase").waitFor();
  await page.getByText(/Launch Synthetic/).click();
  for (let i = 1; i <= 3; i++) {
    await page.waitForFunction(
      (id) => document.querySelector("strong")?.textContent === id,
      "DEMO_00" + i,
    );
    await page.waitForFunction(() => {
      const c = document.querySelector("canvas");
      return (
        c?.height === 512 &&
        new Set(c.getContext("2d").getImageData(0, 0, c.width, c.height).data)
          .size > 50
      );
    });
    await click("Play");
    await page.waitForFunction(
      () => document.querySelector("audio").currentTime > 0.4,
    );
    if (i === 1) await shot("TS3363");
    await click("Pause");
    await page.keyboard.press(String(i));
    if (i === 2) await click("No Target Call / Noise Only");
    if (i === 3) {
      await page.locator("summary").click();
      await shot("TS3364-panel");
    }
    await click("Save & Next ↵");
    await page.getByText(i + " / 3 reviewed", { exact: true }).waitFor();
    if (live) await page.getByText("Cloud Synced: Supabase").waitFor();
  }
  if (live) await page.evaluate(() => localStorage.clear());
  await page.reload();
  await click("Records");
  await page.getByLabel("Session filter").selectOption(session);
  assert.equal(await page.locator("tbody tr").count(), 3);
  await shot("TS3365");
  await click("Export CSV");
  await page.getByText(/0 banned columns/).waitFor();
  await shot("TS3364-audit");
  const pending = page.waitForEvent("download");
  await click("Download Redacted CSV");
  const file = await pending;
  const csv = readFileSync(await file.path(), "utf8");
  assert.equal(csv.split("\r\n")[0], headers.join(","));
  const rows = Papa.parse(csv, { header: true }).data.sort((a, b) =>
    a.clip_id.localeCompare(b.clip_id),
  );
  assert.deepEqual(
    rows.map((r) => r.reviewer_decision),
    ["Confirm", "Correct/Reject", "Uncertain"],
  );
  assert(
    rows.every((r) => r.session_id === session && r.review_mode === "demo"),
  );
  assert(auditExport(rows).ok);
  assert.deepEqual(errors, []);
  await file.saveAs("sample_demo_export_TS3364.csv");
  console.log(
    "PASS",
    url,
    session,
    "3 canvases, playback, decisions, reload and audited export",
  );
} finally {
  await browser.close();
  server?.httpServer.close();
}

