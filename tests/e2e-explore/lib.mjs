// Shared helpers for the exploratory journeys: a local server with the live CSP, and probes that run twice.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

// E2E_ROOT serves another copy of the app, e.g. the version before a fix.
export const root = process.env.E2E_ROOT || new URL('../..', import.meta.url).pathname;
export const shots = new URL('./screenshots', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });

const csp = readFileSync(join(root, 'netlify.toml'), 'utf8').match(/Content-Security-Policy = "([^"]+)"/)[1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
export const net = { hang: false }; // hang: accept requests but never answer (one bar of signal)
const server = createServer((req, res) => {
    if (net.hang) return;
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = join(root, p);
    if (!existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp });
    res.end(readFileSync(f));
}).listen(0);
export const base = `http://localhost:${server.address().port}/`;

// Nothing but localhost can be reached, so no live service is ever contacted.
const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });

export const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };

export async function session(size, options = {}) {
    const ctx = await browser.newContext({ viewport: SIZES[size], permissions: ['clipboard-read', 'clipboard-write'], locale: 'en-GB', timezoneId: 'Europe/London', ...options });
    await ctx.route(/raw\.githubusercontent\.com/, (r) => r.fulfill({ path: join(root, 'icons/icon-192.png') }));
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    const log = { errors: [], failed: [], requests: [], dialogs: [] };
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.errors.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => log.errors.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => log.failed.push(`${r.url()} ${r.failure()?.errorText}`));
    page.on('response', (r) => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.url()}`); });
    page.on('request', (r) => log.requests.push(`${r.method()} ${r.url()}`));
    return { ctx, page, log };
}

export async function open(page, id) {
    await page.goto('about:blank');
    await page.goto(`${base}#t/${id}`);
    await page.waitForSelector('.note-form');
}
export const note = (page) => page.textContent('#noteText');
export const clip = (page) => page.evaluate(() => navigator.clipboard.readText());
export const copyBtn = (size) => (size === 'phone' ? '#copyBarBtn' : '#copyBtn');
// On screen, and not underneath the sticky copy bar.
export const onScreen = (page, sel) => page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e || !e.textContent.trim()) return false;
    const r = e.getBoundingClientRect();
    const bar = document.querySelector('.copy-bar');
    const bottom = bar && getComputedStyle(bar).display !== 'none' ? Math.min(innerHeight, bar.getBoundingClientRect().top) : innerHeight;
    return r.height > 0 && r.top >= 0 && r.bottom <= bottom + 1;
}, sel);

// Each probe runs twice in a fresh browser context. `run` returns { ok, actual }.
export const results = [];
export async function probe(id, name, sizes, run, options) {
    for (const size of sizes) {
        const out = [];
        for (let n = 1; n <= 2; n++) {
            const s = await session(size, options);
            try { out.push(await run({ ...s, size })); }
            catch (e) { out.push({ ok: false, actual: `script error: ${e.message.split('\n')[0]}` }); }
            if (!out.at(-1).ok) await s.page.screenshot({ path: join(shots, `${id}-${size}.png`) }).catch(() => {}); // evidence of a fault
            await s.ctx.close();
        }
        const verdict = out.every((o) => o.ok) ? 'OK  ' : out.every((o) => !o.ok) ? 'BUG ' : 'FLAKY';
        results.push({ id, name, size, verdict: verdict.trim(), actual: out.map((o) => o.actual) });
        console.log(`${verdict} ${id} [${size}] ${name}\n       1: ${out[0].actual}\n       2: ${out[1].actual}`);
    }
}
export async function finish() { await browser.close(); server.closeAllConnections(); server.close(); }
