// Maintainer tool: renders every example from dev/examples.js with example data and writes
// the screenshots to docs/images/ and the "Examples" section of the README.
// Needs a build (npm run build) and Playwright with Chromium on the machine.
const { chromium } = require("playwright");
const yaml = require("js-yaml");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "docs/images/examples");
const TYPES = { ".html": "text/html", ".js": "text/javascript" };

async function open(browser, query, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, locale: "en-GB", timezoneId: "Europe/Berlin" });
  // Files are served from disk inside the browser, no web server needed.
  await page.route("http://gw.local/**", (route) => {
    const file = path.join(ROOT, new URL(route.request().url()).pathname);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file) });
  });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  // A fixed afternoon, so the images look the same whenever they are regenerated.
  await page.clock.install({ time: new Date("2026-12-07T13:30:00+01:00") });
  await page.goto(`http://gw.local/dev/preview.html?lang=en-GB&${query}`);
  await page.waitForTimeout(3500);
  return page;
}

(async () => {
  const { groups, examples } = await import(path.join(ROOT, "dev/examples.js"));
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  const page = await open(browser, "cards=./examples.js", 1500, 5000);
  const cards = page.locator("graphwerk-card");
  for (let i = 0; i < examples.length; i++) await cards.nth(i).screenshot({ path: path.join(OUT, `${examples[i].id}.png`) });
  await page.close();

  const overview = "cards=./examples.js&only=two-axes,prices,flow-circles,panels,heatmap,xy";
  for (const theme of ["light", "dark"]) {
    const p = await open(browser, `${overview}&theme=${theme}`, 1440, 1100);
    await p.screenshot({ path: path.join(ROOT, `docs/images/overview-${theme}.png`), fullPage: true });
    await p.close();
  }
  await browser.close();

  const parts = [];
  for (const group of groups) {
    parts.push(`### ${group.title}\n`);
    for (const e of group.examples) {
      parts.push(`#### ${e.title}\n\n${e.text}\n\n<img src="docs/images/examples/${e.id}.png" alt="${e.title} (example data)" width="460">\n`);
      parts.push(`<details>\n<summary>YAML</summary>\n\n\`\`\`yaml\n${yaml.dump(e.config, { lineWidth: 120, noRefs: true }).trim()}\n\`\`\`\n\n</details>\n`);
    }
  }
  const file = path.join(ROOT, "README.md");
  const readme = fs.readFileSync(file, "utf8");
  const start = "<!-- examples:start -->";
  const end = "<!-- examples:end -->";
  if (!readme.includes(start) || !readme.includes(end)) throw new Error("README.md has no examples markers.");
  fs.writeFileSync(file, `${readme.slice(0, readme.indexOf(start) + start.length)}\n\n${parts.join("\n")}\n${readme.slice(readme.indexOf(end))}`);
  console.log(`${examples.length} examples written.`);
})();
