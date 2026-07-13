import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = process.argv[2] || "docs/shots";
mkdirSync(OUT, { recursive: true });
const base = "http://localhost:3000";

const shots = [
  { path: "/", name: "landing", full: false },
  { path: "/dashboard", name: "dashboard", full: false },
  { path: "/prospect/IDBI100009", name: "prospect", full: true },
  { path: "/analytics", name: "analytics", full: true },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const s of shots) {
  await page.goto(base + s.path, { waitUntil: "networkidle" });
  await page.waitForTimeout(900); // let charts/animations settle
  await page.screenshot({ path: `${OUT}/${s.name}.png`, fullPage: s.full });
  console.log("shot", s.name);
}
// a top-fold dashboard + prospect for the deck (viewport only)
await browser.close();
console.log("done");
