import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4182, strictPort: true },
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://test.invalid"),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("mock"),
  },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(60000);
  page.on("pageerror", (e) => console.log(e.message));
  let offline = false,
    db = [],
    posts = [];
  await page.route("https://test.invalid/**", async (route) => {
    const req = route.request();
    if (offline)
      return route.fulfill({ status: 403, json: { message: "offline" } });
    if (req.method() === "POST") {
      const rows = req.postDataJSON();
      posts.push(...rows);
      db = rows;
      return route.fulfill({ status: 201, body: "" });
    }
    return route.fulfill({ json: db });
  });
  await page.goto("http://127.0.0.1:4182");
  await page.getByText("Cloud Synced: Supabase").waitFor();
  await page.getByLabel("Review mode").selectOption("1");
  const ids = Array.from(
    { length: 20 },
    (_, i) => "CLIP_" + String(i + 1).padStart(3, "0"),
  );
  const csv =
    "id,reference_label,birdnet_guess,latitude\n" +
    ids.map((id) => id + ",HiddenTruth,HiddenGuess,REDACTED").join("\n");
  await page
    .locator('input[accept=".csv"]')
    .first()
    .setInputFiles({
      name: "input.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
  await page.getByText(/Stripped columns/).waitFor();
  await page.evaluate(async (ids) => {
    const { demo } = await import("/src/lib/demoGenerator.js");
    const blob = demo()[0].blob;
    const transfer = new DataTransfer();
    for (const id of [...ids, "INVALID_NAME"])
      transfer.items.add(new File([blob], id + ".wav", { type: "audio/wav" }));
    document
      .querySelector(".drop")
      .dispatchEvent(
        new DragEvent("drop", { bubbles: true, dataTransfer: transfer }),
      );
  }, ids);
  await page.getByText(/Skipped 1 file/).waitFor();
  await page.getByText("Start review").click();
  await page.getByText("0 / 3 reviewed").waitFor();
  await page.locator("summary").click();
  assert(
    !/HiddenTruth|HiddenGuess|INVALID_NAME|REDACTED/.test(
      await page.locator("body").innerText(),
    ),
  );
  await page.keyboard.press("1");
  const save = () => page.getByText("Save & Next").click();
  await page.locator("textarea").fill("12.3456");
  await save();
  await page.getByText(/Privacy check failed/).waitFor();
  assert.equal(posts.length, 0);
  await page.locator("textarea").fill("rain");
  offline = true;
  await save();
  await page.getByText("1 / 3 reviewed").waitFor();
  assert.equal(posts.length, 0);
  offline = false;
  await page.reload();
  await page.getByText("Cloud Synced: Supabase").waitFor();
  assert.equal(posts.length, 1);
  assert.equal(posts[0].review_mode, "blind_relabel");
  assert.equal(Object.keys(posts[0]).length, 22);
  assert.equal(posts[0].predicted_label, "HiddenGuess");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByText("Records", { exact: true }).click();
  await page.getByText("CLIP_001", { exact: true }).waitFor();
  console.log(
    "PASS simulated API only: filtered intake, blind subset, privacy block, offline retry, remote-only reload",
  );
} finally {
  await browser.close();
  await server.close();
}
