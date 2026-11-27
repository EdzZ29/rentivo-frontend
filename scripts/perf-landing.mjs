// Landing page performance gate (SC-001, SC-007; research R10).
//
// Usage: npm run build && API_URL=http://localhost:4000/api/v1 npm run perf
//
// Starts `next start` on port 3013 against the production build, then loads `/` in the system
// Chrome with network throttling (150 ms RTT, 1.6 Mbps down, 750 kbps up — Lighthouse's mobile
// profile, stricter than DevTools "Fast 4G") and 4× CPU slowdown. Measures LCP, CLS and the
// slowest input event while typing in the search field (an INP proxy) over 5 runs after one
// warm-up, and sums the page's own client JavaScript (gzip, excluding the framework/runtime
// chunks listed as `rootMainFiles`/`polyfillFiles` in the build manifest).
// Fails when the median LCP > 2500 ms, CLS > 0.1, INP proxy > 200 ms, or JS > 100 KB.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = fileURLToPath(new URL("..", import.meta.url));
const PORT = 3013;
const BASE = `http://localhost:${PORT}`;
const RUNS = 5;
const BUDGET = { lcp: 2500, cls: 0.1, inp: 200, jsKb: 100 };

const manifest = JSON.parse(readFileSync(new URL("../.next/build-manifest.json", import.meta.url), "utf8"));
const frameworkFiles = new Set([...manifest.rootMainFiles, ...manifest.polyfillFiles].map((file) => `/_next/${file}`));

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  cwd: root,
  env: process.env,
  stdio: "ignore",
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      await fetch(BASE);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("server did not start");
}

async function measure(browser) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const scripts = new Set();
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === BASE && url.pathname.endsWith(".js")) scripts.add(url.pathname);
  });

  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, inp: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__perf.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.inp = Math.max(window.__perf.inp, entry.duration);
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });

  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForFunction(() => document.querySelectorAll('[aria-busy="true"]').length === 0, null, { timeout: 30_000 });
  await page.waitForTimeout(1000);
  // Interaction: focus the keyword field and type (LCP observation stops at first input).
  const lcp = await page.evaluate(() => window.__perf.lcp);
  await page.getByLabel("What do you need?").click();
  await page.keyboard.type("van", { delay: 50 });
  await page.waitForTimeout(500);
  const { cls, inp } = await page.evaluate(() => window.__perf);
  await context.close();
  return { lcp, cls, inp, scripts };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

let failed = false;
try {
  await waitForServer();
  const browser = await chromium.launch({ channel: "chrome" });
  await measure(browser); // warm-up: fills the 60 s catalog cache and the image cache
  const runs = [];
  for (let run = 0; run < RUNS; run++) runs.push(await measure(browser));
  await browser.close();

  const pageScripts = [...runs[0].scripts].filter((path) => !frameworkFiles.has(path));
  const jsBytes = pageScripts.reduce((sum, path) => {
    const file = new URL(`../.next/${path.replace("/_next/", "")}`, import.meta.url);
    return sum + gzipSync(readFileSync(file)).length;
  }, 0);

  const result = {
    lcpMs: Math.round(median(runs.map((r) => r.lcp))),
    cls: Number(median(runs.map((r) => r.cls)).toFixed(3)),
    inpProxyMs: Math.round(median(runs.map((r) => r.inp))),
    pageJsKbGzip: Number((jsBytes / 1024).toFixed(1)),
    runs: runs.map((r) => ({ lcp: Math.round(r.lcp), cls: Number(r.cls.toFixed(3)), inp: Math.round(r.inp) })),
  };
  console.log(JSON.stringify(result, null, 2));

  const checks = [
    ["LCP", result.lcpMs, BUDGET.lcp, "ms"],
    ["CLS", result.cls, BUDGET.cls, ""],
    ["INP proxy", result.inpProxyMs, BUDGET.inp, "ms"],
    ["Page JS (gzip)", result.pageJsKbGzip, BUDGET.jsKb, " KB"],
  ];
  for (const [name, value, limit, unit] of checks) {
    const ok = value <= limit;
    failed ||= !ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${value}${unit} (budget ${limit}${unit})`);
  }
} finally {
  server.kill();
}
process.exit(failed ? 1 : 0);
