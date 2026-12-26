// End-to-end check in Chromium at phone and desktop sizes, served with the live CSP header.
// Run: node tests/e2e.mjs [screenshotDir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('..', import.meta.url).pathname;
const csp = readFileSync(join(root, 'netlify.toml'), 'utf8').match(/Content-Security-Policy = "([^"]+)"/)[1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const failing = new Set(); // paths that answer 503, to act out a hosting fault
let delay = 0;             // milliseconds before each answer
let served = 0;            // sent as a header, to tell a fresh answer from a saved one
let hanging = false;       // accept requests but never answer, to act out a very poor signal
const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (hanging) return;
    if (delay) await new Promise((done) => setTimeout(done, delay));
    if (failing.has(p)) { res.writeHead(503); return res.end('unavailable'); }
    if (p.endsWith('/')) p += 'index.html';
    const f = join(root, p);
    if (!existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp, 'X-Served': String(++served) });
    res.end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });

let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failures++; };

// The logo is on another site: answer it locally so the checks never need the network.
const stubLogo = (ctx) => ctx.route(/raw\.githubusercontent\.com/, (r) => r.fulfill({ path: join(root, 'icons/icon-192.png') }));

// Open a note, discarding any unfinished one first.
async function open(page, id) {
    // Start from a fresh page load: a hash change from a filled note opens the leave prompt a moment later,
    // which could otherwise race the checks below and leave the old note on screen.
    await page.goto('about:blank');
    await page.goto(`${base}#t/${id}`);
    const discard = page.locator('#discardBtn');
    if (await discard.isVisible()) await discard.click();
    await page.waitForFunction((x) => location.hash === `#t/${x}` && document.querySelector('.note-form'), id);
}

const browser = await chromium.launch();
for (const [name, viewport] of [['phone', { width: 360, height: 740 }], ['small-phone', { width: 320, height: 640 }], ['desktop', { width: 1280, height: 860 }]]) {
    const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
    await stubLogo(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/raw\.githubusercontent/.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(base);
    check(await page.locator('.template-card').count() === 11, `${name}: 11 templates on home`);
    if (shots) await page.screenshot({ path: `${shots}/${name}-home.png`, fullPage: true });

    await page.click('text=Deteriorating patient');
    await page.waitForSelector('#f-rr');
    for (const [id, val] of [['rr', '26'], ['spo2', '92'], ['sbp', '95'], ['hr', '118'], ['temp', '38.6'], ['prevNews', '4']]) {
        await page.fill(`#f-${id}`, val);
    }
    await page.click('[data-field="spo2scale"] >> text=Scale 1');
    await page.click('[data-field="oxygen"] >> text=Oxygen');
    await page.fill('#f-o2detail', 'nasal cannulae 2 L/min');
    await page.click('[data-field="acvpu"] >> text=Confusion (new)');
    await page.click('[data-field="escalatedTo"] >> text=Critical care outreach');
    const note = await page.textContent('#noteText');
    check(/NEWS2: 15, high clinical risk/.test(note), `${name}: NEWS2 15 in note`);
    check(/Rising \(up 11 from 4\)/.test(note), `${name}: trend in note`);
    check(await page.isVisible('[data-field="newsAdvice"] .callout.red'), `${name}: red RCP advice shown`);

    // tapping a selected choice again clears it
    await page.click('[data-field="acvpu"] >> text=Confusion (new)');
    check(/At least/.test(await page.textContent('#noteText')), `${name}: choice can be cleared`);
    await page.click('[data-field="acvpu"] >> text=Confusion (new)');

    await page.fill('#f-situation', 'Spoke to Mrs Jones about her NHS number 943 476 5919');
    check(await page.isVisible('#idWarning'), `${name}: identifier warning shown`);
    await page.fill('#f-situation', 'NEWS2 15 with new confusion');
    check(!(await page.isVisible('#idWarning')), `${name}: warning clears`);
    if (shots) await page.screenshot({ path: `${shots}/${name}-deteriorating.png`, fullPage: true });

    const copyBtn = name.includes('phone') ? '#copyBarBtn' : '#copyBtn';
    await page.click(copyBtn);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    check(clip.startsWith('Nursing note: Deteriorating patient') && clip.includes('NEWS2 15'), `${name}: copy puts the note on the clipboard`);

    // storage holds no patient data
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    check(!/26|92|confusion|NEWS2/i.test(stored), `${name}: nothing from the form is in storage (${stored})`);

    // skin template rows
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    const sel = page.locator('.row-item select');
    await sel.nth(0).selectOption('Sacrum');
    await sel.nth(2).selectOption('Category 2');
    check(/Sacrum, Category 2/.test(await page.textContent('#noteText')), `${name}: skin row in note`);
    check(await page.isVisible('[data-field="damageAdvice"] .callout.amber'), `${name}: category 2 advice shown`);
    if (shots) await page.screenshot({ path: `${shots}/${name}-skin.png`, fullPage: true });

    // every template opens without errors and without horizontal scroll
    for (const id of ['first-contact', 'post-fall', 'nutrition', 'falls', 'comfort', 'cannula', 'catheter', 'handover', 'declined']) {
        await open(page, id);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        check(!overflow, `${name}: ${id} has no sideways scroll`);
        if (shots && name === 'phone' && id === 'cannula') await page.screenshot({ path: `${shots}/${name}-cannula.png`, fullPage: true });
    }

    // dark mode toggle
    await page.click('#themeBtn');
    check(['dark', 'light'].includes(await page.evaluate(() => document.documentElement.dataset.theme)), `${name}: theme toggles`);
    if (shots) await page.screenshot({ path: `${shots}/${name}-dark.png`, fullPage: false });

    check(errors.length === 0, `${name}: no console errors ${errors.join(' | ')}`);
    await ctx.close();
}
// ---------------------------------------------------------------------------------------------
// Faults from docs/perplexity-review-astra.md. Each runs on a fresh small phone or desktop page.
// ---------------------------------------------------------------------------------------------
async function fault(name, viewport, run) {
    const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
    await stubLogo(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(4000);
    try { await run(page, ctx); } catch (e) { check(false, `${name}: ${e.message.split('\n')[0]}`); }
    await ctx.close();
}
const PHONE = { width: 320, height: 640 };
const DESKTOP = { width: 1280, height: 860 };
const noteOf = (page) => page.textContent('#noteText');
// Wait (up to the page timeout) for something the app updates asynchronously, e.g. after a clipboard write.
const until = (page, fn, arg) => page.waitForFunction(fn, arg).then(() => true, () => false);
const clipboard = (page) => page.evaluate(() => navigator.clipboard.readText());
const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.textContent);

await fault('B01', PHONE, async (page) => {
    await open(page, 'deteriorating');
    for (const [id, v] of [['rr', '16'], ['spo2', '198'], ['sbp', '120'], ['hr', '80'], ['temp', '37']]) await page.fill(`#f-${id}`, v);
    await page.click('[data-field="oxygen"] >> text=Air');
    await page.click('[data-field="acvpu"] >> text=Alert');
    check(/missing SpO2/.test(await noteOf(page)), 'B01: SpO2 198 is not scored');
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.click('#copyBarBtn');
    check(await clipboard(page) === 'before' && await focused(page) === 'f-spo2', 'B01: copy stops and goes to the wrong value');
    check(await page.isVisible('#f-spo2-msg.error') && await page.getAttribute('#f-spo2', 'aria-invalid') === 'true', 'B01: the error is shown on the control');
    await page.fill('#f-spo2', '98');
    await page.click('#copyBarBtn');
    check(/NEWS2: 0, low/.test(await clipboard(page)), 'B01: copy works once corrected');
});

await fault('B02', PHONE, async (page) => {
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    const sel = page.locator('.row-item select');
    check(await sel.nth(0).inputValue() === '' && await sel.nth(2).inputValue() === '', 'B02: site and finding start empty');
    await page.locator('.row-item input').fill('2 cm');
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.click('#copyBarBtn');
    check(await clipboard(page) === 'before', 'B02: an incomplete area is not copied');
    await sel.nth(0).selectOption({ index: 1 });
    await sel.nth(2).selectOption({ index: 1 });
    check(/Back of head, Blanching redness, 2 cm/.test(await noteOf(page)), 'B02: the first real choices reach the note');
    check((await sel.nth(0).boundingBox()).width > 180, 'B02: selects are full width on a small phone');
});

await fault('B03', PHONE, async (page) => {
    await open(page, 'post-fall');
    const box = page.locator('[data-field="injuries"]');
    await box.getByText('None seen').click();
    await box.getByText('Head injury').click();
    check(/Injuries found: Head injury\n/.test(await noteOf(page) + '\n'), 'B03: a finding clears "None seen"');
    await box.getByText('None seen').click();
    check(/Head injury/.test(await noteOf(page)) && await page.isVisible('#f-injuries-msg.error'), 'B03: "None seen" never removes a finding');
});

await fault('B04', PHONE, async (page) => {
    for (const id of ['cannula', 'catheter']) {
        await open(page, id);
        await page.fill('#timeOfCare', '2025-01-05T14:00');
        await page.fill('#f-inserted', '2025-01-03');
        check(await until(page, () => /In place for: 2 days/.test(document.querySelector('#noteText').textContent)), `B04: ${id} days run to the time of care`);
        await page.fill('#timeOfCare', '2025-01-04T14:00');
        check(/In place for: 1 day /.test(await noteOf(page)), `B04: ${id} days follow a changed time of care`);
    }
});

await fault('B05', PHONE, async (page) => {
    await page.goto(base);
    await page.click('text=Deteriorating patient');
    await page.fill('#f-rr', '22');
    await page.focus('.skip');
    await page.keyboard.press('Enter');
    check(await page.inputValue('#f-rr') === '22' && await focused(page) === 'main', 'B05: skip link keeps the note');
    await page.goBack();
    check(await page.isVisible('#keepBtn') && await page.inputValue('#f-rr') === '22', 'B05: Back asks first');
    await page.click('#keepBtn');
    check(await page.inputValue('#f-rr') === '22' && page.url().endsWith('#t/deteriorating'), 'B05: the note can be kept');
    await page.click('.back');
    await page.click('#discardBtn');
    await page.waitForSelector('.hero');
    check(await page.locator('.template-card').count() > 0, 'B05: the note can be discarded');
    await open(page, 'comfort');
    await page.click('.back');
    check(await page.locator('.hero').waitFor().then(() => true, () => false), 'B05: an empty note does not ask');
});

await fault('B06', PHONE, async (page) => {
    await open(page, 'deteriorating');
    await page.fill('#f-situation', 'DOB on wristband checked');
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.click('#copyBarBtn');
    const top = (await page.locator('#idWarning').boundingBox()).y;
    check(await clipboard(page) === 'before', 'B06: flagged text is not copied straight away');
    check(top >= 0 && top < 640 && await focused(page) === 'idWarning', 'B06: the warning is on screen and focused');
    if (shots) await page.screenshot({ path: `${shots}/fault-id-warning.png` });
    await page.click('#idGoTo');
    check(await focused(page) === 'f-situation', 'B06: goes to the flagged text');
    await page.click('#copyBarBtn');
    await page.click('#idCopy');
    check(/DOB on wristband/.test(await clipboard(page)), 'B06: a false alarm can be copied');
});

await fault('B07', PHONE, async (page) => {
    const saved = () => page.evaluate(() => localStorage.getItem('nn-role'));
    await open(page, 'comfort');
    await page.fill('#role', 'Staff nurse');
    check(await saved() === null, 'B07: the role is not saved unless asked');
    await page.fill('#role', 'DOB 1/1/50');
    check(await page.isDisabled('#rememberRole'), 'B07: a flagged role cannot be saved');
    await page.fill('#role', 'Staff nurse');
    await page.check('#rememberRole');
    await page.reload();
    check(await page.inputValue('#role') === 'Staff nurse' && await page.isChecked('#rememberRole'), 'B07: a chosen role is remembered');
    await page.uncheck('#rememberRole');
    check(await saved() === null, 'B07: the role can be forgotten');
    await page.evaluate(() => localStorage.setItem('nn-role', 'DOB 1/1/50'));
    await page.reload();
    check(await page.inputValue('#role') === '' && await saved() === null, 'B07: a flagged role saved by an older version is removed');
});

await fault('B08', DESKTOP, async (page) => {
    await open(page, 'nutrition');
    await page.fill('#f-weight', '101');
    await page.click('#copyBtn');
    check(await until(page, () => /^Copied/.test(document.querySelector('#copyStatus').textContent)), 'B08: copy is confirmed');
    await page.fill('#f-weight', '96');
    check(/Changed since copy/.test(await page.textContent('#copyStatus')) && /Copy note/.test(await page.textContent('#copyBtn')), 'B08: an edit withdraws the confirmation');
    await page.evaluate(() => { navigator.clipboard.writeText = () => new Promise((done) => { window.finishCopy = done; }); });
    await page.click('#copyBtn');
    await page.fill('#f-weight', '95');
    await page.evaluate(() => window.finishCopy());
    check(!/^Copied/.test(await page.textContent('#copyStatus')), 'B08: a late copy of an old version is not confirmed');
});

await fault('B09', PHONE, async (page) => {
    await open(page, 'comfort');
    await page.click('[data-field="state"] >> text=Awake');
    await page.fill('#timeOfCare', '');
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.click('#copyBarBtn');
    check(await clipboard(page) === 'before' && await focused(page) === 'timeOfCare', 'B09: a note without a time is not copied');
});

await fault('B10 and B11', PHONE, async (page) => {
    await page.goto(base + 'privacy.html');
    await page.evaluate(async () => { await caches.open('other-app-v1'); await caches.open('nn-v0.0.1'); });
    await page.goto(base);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const names = await page.evaluate(() => caches.keys());
    check(names.includes('other-app-v1'), "B11: another app's cache is left alone");
    check(!names.includes('nn-v0.0.1'), 'B11: our own old cache is removed');
    failing.add('/js/app.js');
    await page.reload();
    check(await page.locator('.template-card').count() === 11, 'B10: the offline copy is used when the host returns 503');
    failing.clear();
    failing.add('/not-ours.txt');
    check(await page.evaluate(() => fetch('not-ours.txt').then((r) => r.status)) === 503, 'B10: other failures are not hidden');
    failing.clear();
});

await fault('B12', DESKTOP, async (page) => {
    await open(page, 'cannula');
    await page.focus('.section-nav [data-sec="1"]');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    check(await page.evaluate(() => !!document.activeElement.closest('[data-field="vip"]')), 'B12: Tab carries on inside the chosen section');
    check(page.url().endsWith('#t/cannula'), 'B12: the address still points at the note');
});

await fault('B13', DESKTOP, async (page) => {
    await open(page, 'cannula');
    const radio = (name) => page.locator(`[data-field="side"] [data-value="${name}"]`);
    await radio('Left').click();
    await page.keyboard.press('ArrowRight');
    check(await radio('Right').getAttribute('aria-checked') === 'true' && /Side: Right/.test(await noteOf(page)), 'B13: arrow keys choose an option');
    check(await page.locator('[data-field="side"] [tabindex="0"]').count() === 1, 'B13: one Tab stop per group');
    await page.focus('[data-format="list"]');
    await page.keyboard.press('ArrowRight');
    check(await page.getAttribute('[data-format="paragraph"]', 'aria-checked') === 'true', 'B13: arrow keys work on the note layout');
});

await fault('B14', DESKTOP, async (page) => {
    await open(page, 'post-fall');
    const contrast = (selector) => page.evaluate((s) => {
        const lum = (c) => {
            const [r, g, b] = c.match(/\d+/g).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const style = getComputedStyle(document.querySelector(s));
        const pair = [lum(style.outlineColor), lum(getComputedStyle(document.querySelector('.card')).backgroundColor)].sort((a, b) => b - a);
        return style.outlineStyle === 'solid' ? (pair[0] + 0.05) / (pair[1] + 0.05) : 0;
    }, selector);
    for (const theme of ['light', 'dark']) {
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        await page.focus('#f-account');
        await page.keyboard.press('Tab'); // "Tick all"
        await page.keyboard.press('Tab'); // first tick box
        const tile = await contrast('.option.check:has(input:focus-visible)');
        await page.focus('#f-pain');
        await page.keyboard.press('Tab');
        const flag = await contrast('#f-neuro');
        await page.focus('#role');
        await page.focus('#f-where');
        await page.keyboard.press('Shift+Tab');
        const choice = await contrast(':focus-visible');
        check(Math.min(tile, flag, choice) >= 3, `B14: ${theme} focus ring is at least 3:1 (${[tile, flag, choice].map((x) => x.toFixed(1)).join(', ')})`);
    }
});

// ---------------------------------------------------------------------------------------------
// Faults from docs/perplexity-e2e-findings.md (same numbers).
// ---------------------------------------------------------------------------------------------
// Fully on screen, and not underneath the sticky copy bar.
const onScreen = (page, selector) => page.evaluate((s) => {
    const box = document.querySelector(s).getBoundingClientRect();
    const bar = document.querySelector('.copy-bar').getBoundingClientRect();
    return box.height > 0 && box.top >= 0 && box.bottom <= (bar.height ? Math.min(bar.top, innerHeight) : innerHeight) + 1;
}, selector);

await fault('E01 to E03', PHONE, async (page) => {
    await open(page, 'comfort');
    await page.click('#copyBarBtn');
    check(/Nothing to copy/.test(await page.textContent('#copyStatus')) && await onScreen(page, '#copyStatus'), 'E01: an empty copy says why on screen');
    await page.click('[data-field="state"] >> text=Awake');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); document.execCommand = () => false; });
    await page.click('#copyBarBtn');
    check(await until(page, () => /by hand/.test(document.querySelector('#copyStatus').textContent)) && await onScreen(page, '#copyStatus'), 'E02: a blocked copy says so on screen');
    await page.fill('#timeOfCare', '');
    await page.click('#copyBarBtn');
    check(await page.isVisible('#timeOfCare-msg') && await onScreen(page, '#timeOfCare-msg'), 'E03: a missing time is explained next to the box');
    await page.click('text=Now');
    check(!(await page.isVisible('#timeOfCare-msg')), 'E03: the message goes once there is a time');
});

await fault('E04', PHONE, async (page) => {
    for (const [id, field, keys, whole] of [['deteriorating', 'escTime', '14', '14:10'], ['cannula', 'inserted', '03', '2025-01-03']]) {
        await open(page, id);
        await page.click(id === 'cannula' ? '[data-field="side"] >> text=Left' : '[data-field="oxygen"] >> text=Air');
        await page.evaluate(() => navigator.clipboard.writeText('before'));
        await page.focus(`#f-${field}`);
        await page.keyboard.type(keys);
        await page.click('#copyBarBtn');
        await page.waitForTimeout(100);
        check(await clipboard(page) === 'before' && await focused(page) === `f-${field}`, `E04: a half-typed ${field} is not left out of the copy`);
        check(await page.isVisible(`#f-${field}-msg.error`), `E04: the half-typed ${field} is explained`);
        await page.fill(`#f-${field}`, whole);
        check(!(await page.isVisible(`#f-${field}-msg`)), `E04: a finished ${field} is accepted`);
    }
    // leaving with the cursor still in a half-typed box must not raise an error
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, 'cannula');
    await page.focus('#f-inserted');
    await page.keyboard.type('03');
    await page.evaluate(() => { location.hash = ''; });
    await page.waitForSelector('.hero');
    check(errors.length === 0, `E04: leaving a half-typed date is clean ${errors.join(' | ')}`);
});

await fault('E06 and E07', PHONE, async (page) => {
    await open(page, 'handover');
    await page.fill('#f-situation', 'Near Miss');
    await page.fill('#f-background', 'Known asthma');
    check(!(await page.isVisible('#idWarning')), 'E06: words in two boxes are not joined into a name');
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    await page.locator('.row-item input').fill('Mrs Jones, 2 cm');
    await page.click('#idGoTo');
    check(await page.evaluate(() => document.activeElement.value) === 'Mrs Jones, 2 cm', 'E07: goes to the flagged text in a skin area');
});

await fault('E09', PHONE, async (page) => {
    await open(page, 'handover');
    await page.fill('#f-situation', '   ');
    check(await page.textContent('#sec-1 .count') === '', 'E09: spaces are not counted as an answer');
    await page.click('.back');
    check(await page.locator('.hero').waitFor().then(() => true, () => false), 'E09: spaces alone do not ask to discard');
});

await fault('E10', PHONE, async (page) => {
    await page.goto(base + 'privacy.html');
    await page.goto(base);
    await page.click('text=Handover (SBAR)');
    await page.fill('#f-situation', 'x');
    await page.goBack();
    await page.click('#discardBtn');
    await page.waitForSelector('.hero');
    await page.goBack();
    check(await until(page, () => location.pathname.endsWith('privacy.html')), 'E10: Back after discarding does not reopen the note');
});

await fault('E11', PHONE, async (page) => {
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    hanging = true;
    const start = Date.now();
    try {
        await page.reload({ waitUntil: 'commit', timeout: 20000 });
        await page.waitForSelector('.template-card', { timeout: 20000 });
    } finally { hanging = false; }
    check(Date.now() - start < 8000, `E11: the saved copy opens on a very poor signal (${((Date.now() - start) / 1000).toFixed(1)} s)`);
});

await fault('E11 (good signal)', PHONE, async (page) => {
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const get = () => page.evaluate(() => fetch('styles.css').then((r) => Number(r.headers.get('X-Served'))));
    const first = await get();
    await page.waitForTimeout(4300); // past the 4 second limit of a request that was answered in time
    delay = 800;
    try { check(await get() > first, 'E11: after a good load, a slightly slow answer is still waited for'); } finally { delay = 0; }
});

await fault('E12', DESKTOP, async (page) => {
    await open(page, 'handover');
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 1047, height: 718 }); // A4 landscape, less margins
    const share = await page.evaluate(() => document.querySelector('#preview').offsetWidth / document.querySelector('.layout').offsetWidth);
    check(share > 0.95, `E12: the note uses the full width of landscape paper (${Math.round(share * 100)}%)`);
});

await fault('E13', DESKTOP, async (page) => {
    await page.goto(base);
    for (const name of ['Acute care', 'Assessments', 'Routine care', 'Communication']) {
        check(await page.getByRole('region', { name, exact: true }).count() === 1, `E13: the "${name}" section is named for screen readers`);
    }
});

await fault('E14', DESKTOP, async (page) => {
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    await page.click('text=+ Add an area');
    await page.focus('[aria-label="Remove area 1"]');
    await page.keyboard.press('Enter');
    check(await page.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'Remove area 1', 'E14: focus stays in the list after removing an area');
    await page.keyboard.press('Enter');
    check(/Add an area/.test(await focused(page)), 'E14: focus moves to Add when the last area is removed');
});

await fault('E15', { width: 390, height: 844 }, async (page) => {
    await open(page, 'deteriorating');
    await page.focus('#timeOfCare');
    let covered = 0;
    for (let i = 0; i < 90; i++) {
        await page.keyboard.press('Tab');
        covered += await page.evaluate(() => {
            const a = document.activeElement;
            const top = (a.closest('.option') || a).getBoundingClientRect().top;
            return a.closest('.note-form') && top >= document.querySelector('.copy-bar').getBoundingClientRect().top - 2 && top < innerHeight ? 1 : 0;
        });
    }
    check(covered === 0, `E15: Tab never leaves a control hidden under the copy bar (${covered} hidden)`);
});

await fault('E16', DESKTOP, async (page) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(base);
    await page.emulateMedia({ colorScheme: 'dark' });
    check(await until(page, () => /light/.test(document.querySelector('#themeBtn').getAttribute('aria-label'))), 'E16: the theme button follows the device setting');
});

await fault('E17', DESKTOP, async (page) => {
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    await open(page, 'handover');
    await page.evaluate(() => { const box = document.querySelector('#f-situation'); box.value = 'Settled'; box.dispatchEvent(new Event('input')); }); // the form is hidden in print
    // Printing drops the dark background, so the text itself must be dark.
    const darkest = () => page.evaluate(() => Math.max(...getComputedStyle(document.querySelector('#noteText')).color.match(/\d+/g).slice(0, 3).map(Number)));
    check(await darkest() < 90, 'E17: dark mode from the device prints dark text');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    check(await darkest() < 90, 'E17: dark mode from the button prints dark text');
});

await browser.close();
server.closeAllConnections();
server.close();
console.log(failures ? `${failures} failure(s)` : 'All e2e checks passed');
process.exit(failures ? 1 : 0);
