// Awkward but realistic use, one probe per suspicion, each run twice. E numbers match docs/perplexity-e2e-findings.md.
// Run: node tests/e2e-explore/probes.mjs [id ...]
import { probe as run, finish, open, note, clip, copyBtn, onScreen, base, net } from './lib.mjs';

const only = process.argv.slice(2);
const probe = (id, ...rest) => (!only.length || only.includes(id) ? run(id, ...rest) : null);
const BOTH = ['phone', 'desktop'];

// ---- Copying ----
await probe('E01', 'Copy on an empty form: the reason is on screen', BOTH, async ({ page, size }) => {
    await open(page, 'comfort');
    await page.click(copyBtn(size));
    await page.waitForTimeout(600);
    return { ok: await onScreen(page, '#copyStatus'), actual: `status "${await page.textContent('#copyStatus')}", visible on screen: ${await onScreen(page, '#copyStatus')}` };
});
await probe('E02', 'Copy blocked by the browser: the reason is on screen', BOTH, async ({ page, size }) => {
    await open(page, 'comfort');
    await page.click('[data-field="state"] >> text=Awake');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); document.execCommand = () => false; });
    await page.click(copyBtn(size));
    await page.waitForTimeout(600);
    return { ok: await onScreen(page, '#copyStatus'), actual: `status "${await page.textContent('#copyStatus')}", visible: ${await onScreen(page, '#copyStatus')}` };
});
await probe('E03', 'Copy with no time of care: the reason is on screen', BOTH, async ({ page, size }) => {
    await open(page, 'comfort');
    await page.click('[data-field="state"] >> text=Awake');
    await page.fill('#timeOfCare', '');
    await page.click(copyBtn(size));
    await page.waitForTimeout(600);
    const near = await page.locator('.header-card').innerText();
    const ok = await onScreen(page, '#copyStatus') || /Enter the date and time/.test(near);
    return { ok, actual: `message visible: ${ok}; focus on ${await page.evaluate(() => document.activeElement.id)}` };
});

// ---- Half-typed dates and times ----
for (const [id, tpl, field, keys] of [['E04-time', 'deteriorating', 'escTime', '14'], ['E04-date', 'cannula', 'inserted', '0312']]) {
    await probe(id, `half-typed ${field} is not silently dropped`, BOTH, async ({ page, size }) => {
        await open(page, tpl);
        if (tpl === 'deteriorating') await page.fill('#f-situation', 'Seen');
        else await page.click('[data-field="side"] >> text=Left');
        await page.focus(`#f-${field}`);
        await page.keyboard.type(keys);
        const bad = await page.evaluate((f) => document.getElementById('f-' + f).validity.badInput, field);
        await page.click(copyBtn(size));
        await page.waitForTimeout(400);
        const status = await page.textContent('#copyStatus');
        return { ok: !/^Copied/.test(status), actual: `box half filled (badInput ${bad}); status "${status}"; in note: ${/Time escalated|Date inserted/.test(await note(page))}` };
    });
}

// ---- Free text ----
await probe('E08', 'paragraph layout keeps multi-line text readable', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', 'Settled overnight.\nPain controlled.\n\nEating well');
    await page.click('[data-format="paragraph"]');
    await page.locator('#preview').scrollIntoViewIfNeeded();
    const line = (await note(page)).split('\n').find((l) => l.startsWith('SBAR'));
    return { ok: !/\.,|, ,/.test(line), actual: line };
});
await probe('E09', 'spaces only do not count as an answer', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', '   ');
    const c = await page.locator('#sec-1 .count').textContent();
    await page.click('.back');
    const asks = await page.locator('#keepBtn').waitFor({ timeout: 800 }).then(() => true, () => false);
    return { ok: c === '' && !asks, actual: `section says "${c}", asks to discard: ${asks}, note empty: ${await page.evaluate(() => document.querySelector('#noteText')?.dataset.empty)}` };
});

// ---- Identifier warning ----
const IDS = ['Rang son on +44 7700 900123', 'Rang daughter on 0121 496 0123', 'Rang son 01632 960123', "Spoke to Mrs O'Neill", 'Spoke to Mrs J Smith', 'Spoke to Mr SMITH', 'Spoke to Mrs Smith', 'Rang 07700 900123'];
await probe('E05', 'identifier warning: phone numbers and titled names', ['phone', 'desktop'], async ({ page }) => {
    await open(page, 'handover');
    const missed = [];
    for (const t of IDS) { await page.fill('#f-situation', t); if (!(await page.isVisible('#idWarning'))) missed.push(t); }
    if (missed.length) await page.fill('#f-situation', missed[0]);
    return { ok: !missed.length, actual: `no warning for ${JSON.stringify(missed)}` };
});
await probe('E06', 'identifier warning does not join two boxes together', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', 'Lives with Miss');
    await page.fill('#f-background', 'Known asthma');
    await page.fill('#f-situation', 'Near Miss');
    const shown = await page.isVisible('#idWarning');
    if (shown) await page.click('#idGoTo');
    return { ok: !shown, actual: `warning shown: ${shown} "${await page.textContent('#idWarningText')}"; Go to the text goes to: ${await page.evaluate(() => document.activeElement.id)}` };
});
await probe('E07', '"Go to the text" reaches flagged text in a skin area', BOTH, async ({ page }) => {
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    await page.locator('.row-item select').nth(0).selectOption('Sacrum');
    await page.locator('.row-item select').nth(2).selectOption('Category 2');
    await page.locator('.row-item input').fill('Mrs Jones, 2 cm');
    await page.click('#idGoTo');
    const at = await page.evaluate(() => `${document.activeElement.tagName} "${document.activeElement.value}"`);
    return { ok: /Jones/.test(at), actual: `focus on ${at}` };
});

// ---- Back, reload, history ----
await probe('E10', 'after Back and Discard, Back from home does not reopen the note', BOTH, async ({ page }) => {
    await page.goto(base + 'privacy.html');
    await page.goto(base);
    await page.click('text=Handover (SBAR)');
    await page.fill('#f-situation', 'x');
    await page.goBack();
    await page.click('#discardBtn');
    await page.waitForSelector('.hero');
    await page.goBack({ waitUntil: 'load' }).catch(() => {});
    await page.waitForTimeout(300);
    return { ok: /privacy/.test(page.url()), actual: `Back from home went to ${page.url().replace(base, '/')}` };
});
await probe('P12', 'reload with an unfinished note asks first; keeping it loses nothing', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.click('#f-situation');
    await page.keyboard.type('half done');
    let asked = 0;
    page.on('dialog', (d) => { asked++; d.dismiss(); });
    await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
    await page.waitForTimeout(500);
    const v = await page.inputValue('#f-situation');
    return { ok: asked === 1 && v === 'half done', actual: `asked ${asked}, text "${v}"` };
});
await probe('P13', 'Back, Escape, Forward and repeated Back keep an unfinished note', BOTH, async ({ page }) => {
    await page.goto(base);
    await page.click('text=Handover (SBAR)');
    await page.fill('#f-situation', 'keep me');
    await page.goBack(); await page.waitForSelector('#keepBtn');
    await page.keyboard.press('Escape');
    await page.goBack(); await page.waitForSelector('#keepBtn');
    await page.goBack().catch(() => {}); await page.waitForTimeout(200);
    await page.click('#keepBtn');
    const v = await page.inputValue('#f-situation');
    return { ok: v === 'keep me' && page.url().endsWith('#t/handover'), actual: `text "${v}" at ${page.url().replace(base, '/')}` };
});
await probe('P14', 'unknown note address and direct links', BOTH, async ({ page, log }) => {
    await page.goto(`${base}#t/nope`);
    const home = await page.isVisible('.hero');
    await open(page, 'falls');
    return { ok: home && await page.isVisible('.note-form') && !log.errors.length, actual: `unknown -> home ${home}; errors ${log.errors.length}` };
});

// ---- Offline and poor signal ----
await probe('P15', 'offline after one visit: reload, open notes, copy, privacy page', BOTH, async ({ page, ctx, size, log }) => {
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await page.reload();
    const cards = await page.locator('.template-card').count();
    await page.click('text=Handover (SBAR)');
    await page.fill('#f-situation', 'offline note');
    await page.click(copyBtn(size));
    await page.waitForTimeout(200);
    const c = /offline note/.test(await clip(page));
    page.on('dialog', (d) => d.accept());
    await page.goto(base + 'privacy.html');
    const p = await page.textContent('h1');
    const errs = log.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(e));
    return { ok: cards === 11 && c && p === 'Privacy notice' && !errs.length, actual: `${cards} cards, copied ${c}, privacy "${p}", other errors ${JSON.stringify(errs)}, failed ${JSON.stringify([...new Set(log.failed)])}` };
});
await probe('E11', 'one bar of signal (requests hang): the saved copy opens promptly', ['phone'], async ({ page }) => {
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    net.hang = true;
    const t0 = Date.now();
    try {
        await page.goto(base + '?again', { waitUntil: 'commit', timeout: 40000 });
        await page.waitForSelector('.template-card', { timeout: 40000 });
    } finally { net.hang = false; }
    const s = (Date.now() - t0) / 1000;
    return { ok: s < 6, actual: `notes list shown after ${s.toFixed(1)} s` };
});

// ---- Printing ----
await probe('E12', 'printing on landscape paper uses the full width', ['desktop'], async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', Array.from({ length: 90 }, (_, i) => `line ${i + 1}`).join('\n'));
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 1047, height: 718 }); // A4 landscape less margins
    const share = await page.evaluate(() => document.querySelector('#preview').offsetWidth / document.querySelector('.layout').offsetWidth);
    return { ok: share > 0.95, actual: `the note takes ${Math.round(share * 100)}% of the page width` };
});
await probe('P18', 'printing a long note, portrait: nothing is cut off, form is hidden', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', Array.from({ length: 90 }, (_, i) => `line ${i + 1}`).join('\n'));
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 718, height: 1047 });
    const [h, full] = await page.evaluate(() => { const e = document.querySelector('#noteText'); return [e.clientHeight, e.scrollHeight]; });
    return { ok: full <= h + 1 && !(await page.isVisible('.note-form')), actual: `note box ${h}px, content ${full}px` };
});

await probe('E17', 'printing from dark mode gives dark text on white paper', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', 'Settled overnight');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    const pdf = await page.pdf({ format: 'A4' }); // backgrounds are left out, as browsers do by default
    await page.emulateMedia({ media: 'print' });
    const colour = await page.evaluate(() => getComputedStyle(document.querySelector('#noteText')).color);
    return { ok: Math.max(...colour.match(/\d+/g).slice(0, 3).map(Number)) < 90, actual: `note text colour in print: ${colour}, PDF ${pdf.length > 0}` };
});

// ---- Keyboard and screen reader ----
await probe('E13', 'home sections are named for screen readers', BOTH, async ({ page }) => {
    await page.goto(base);
    const named = {};
    for (const g of ['Acute care', 'Assessments', 'Routine care', 'Communication']) named[g] = await page.getByRole('region', { name: g, exact: true }).count();
    return { ok: Object.values(named).every((x) => x === 1), actual: JSON.stringify(named) };
});
await probe('E14', 'removing a skin area keeps keyboard focus in place', BOTH, async ({ page }) => {
    await open(page, 'skin');
    await page.click('text=+ Add an area');
    await page.click('text=+ Add an area');
    await page.focus('[aria-label="Remove area 1"]');
    await page.keyboard.press('Enter');
    const at = await page.evaluate(() => document.activeElement === document.body ? 'body (lost)' : document.activeElement.getAttribute('aria-label') || document.activeElement.textContent);
    return { ok: !/lost/.test(at), actual: `focus on ${at}` };
});
await probe('E15', 'Tab never leaves the focused control under the copy bar', ['phone'], async ({ page }) => {
    await open(page, 'deteriorating');
    await page.focus('#timeOfCare');
    const hidden = [];
    for (let i = 0; i < 90; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => {
            const a = document.activeElement; if (!a.closest('.note-form')) return null;
            const bar = document.querySelector('.copy-bar').getBoundingClientRect(); const b = (a.closest('label.option') || a).getBoundingClientRect();
            return b.top >= bar.top - 2 && b.top < innerHeight ? (a.id || a.value || a.textContent).slice(0, 40) : null;
        });
        if (r) hidden.push(r);
    }
    if (hidden.length) { // go back to the first hidden control, for the screenshot
        await page.evaluate(() => scrollTo(0, 0));
        await page.focus('#timeOfCare');
        for (let i = 0; i < 90 && !(await page.evaluate((t) => { const e = document.activeElement; return (e.id || e.value || e.textContent).startsWith(t); }, hidden[0])); i++) await page.keyboard.press('Tab');
    }
    return { ok: !hidden.length, actual: `${hidden.length} hidden stops: ${hidden.slice(0, 4).join(' | ')}` };
});

// ---- Theme, search, time ----
await probe('E16', 'theme button follows a system change to dark', BOTH, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(base);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForTimeout(200);
    const l = await page.getAttribute('#themeBtn', 'aria-label');
    return { ok: /light/.test(l), actual: `page is dark, button says "${l}"` };
});
await probe('P23', 'search: match, no match, odd input, clear', BOTH, async ({ page }) => {
    await page.goto(base);
    const count = () => page.locator('.group:not(.recent) li:visible').count();
    const out = {};
    for (const q of ['skin', 'NEWS2', 'cannula', '  VIP  ', 'zzz', '<b>(*[', '']) { await page.fill('#search', q); out[q] = await count() + (await page.isVisible('#noResults') ? ' none-msg' : ''); }
    return { ok: out.skin >= 1 && out.NEWS2 >= 1 && out.cannula === '1' && out.zzz === '0 none-msg' && out[''] === '11', actual: JSON.stringify(out) };
});
await probe('P24', 'time of care uses UK local time, in summer and winter', ['phone'], async ({ page }) => {
    const seen = [];
    for (const [iso, want] of [['2026-07-01T12:30:00Z', '2026-07-01T13:30'], ['2026-12-26T00:10:00Z', '2026-12-26T00:10']]) {
        await page.clock.setFixedTime(new Date(iso));
        await open(page, 'comfort');
        seen.push([await page.inputValue('#timeOfCare'), want]);
    }
    return { ok: seen.every(([a, b]) => a === b), actual: JSON.stringify(seen) };
});
await probe('P25', 'Clear needs two taps, then empties the note', BOTH, async ({ page }) => {
    await open(page, 'handover');
    await page.fill('#f-situation', 'x');
    await page.click('#clearBtn');
    const kept = await page.inputValue('#f-situation');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.click('#clearBtn');
    return { ok: kept === 'x' && await page.inputValue('#f-situation') === '' && over <= 0, actual: `first tap kept "${kept}", second emptied, overflow ${over}` };
});
await probe('P26', 'odd numbers are refused or queried', BOTH, async ({ page, size }) => {
    await open(page, 'deteriorating');
    const out = {};
    for (const [f, v] of [['rr', '-5'], ['rr', '1e3'], ['rr', '16 '], ['spo2', '101'], ['temp', '37,5'], ['temp', '370'], ['pain', '11'], ['hr', '٨٠'], ['glucose', '999']]) {
        await page.fill(`#f-${f}`, v);
        out[`${f}=${v}`] = await page.locator(`#f-${f}-msg`).textContent();
        await page.fill(`#f-${f}`, '');
    }
    await open(page, 'nutrition');
    await page.fill('#f-weight', '70'); await page.fill('#f-height', '1.75');
    out['height=1.75'] = `${await page.textContent('#f-height-msg')} BMI ${await page.textContent('#f-bmiResult')}`;
    return { ok: !!out['rr=-5'] && !!out['spo2=101'] && out['temp=37,5'] === '', actual: JSON.stringify(out) };
});
await probe('P27', 'storage blocked: the app still works', BOTH, async ({ page, log }) => {
    await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); });
    await open(page, 'comfort');
    await page.fill('#role', 'Staff nurse');
    return { ok: /Recorded by: Staff nurse/.test(await note(page)) && !log.errors.length, actual: `errors ${JSON.stringify(log.errors)}` };
});
// ---- Behaviour noted for the owner, not judged ----
await probe('N1', 'facts: future time, height in metres, lower-case details, editing and leaving after a copy', BOTH, async ({ page, size }) => {
    const out = {};
    await open(page, 'handover');
    await page.fill('#f-situation', 'x');
    await page.fill('#timeOfCare', '2030-01-01T10:00');
    await page.click(copyBtn(size)); await page.waitForTimeout(300);
    out.futureTime = await page.textContent('#copyStatus');
    await page.fill('#f-situation', 'xy');
    out.editAfterCopy = `"${await page.textContent('#copyStatus')}" on screen: ${await onScreen(page, '#copyStatus')}`;
    for (const t of ['spoke to mrs jones', 'lives at b15 2th', 'lives at B152TH']) { await page.fill('#f-situation', t); out[t] = await page.isVisible('#idWarning') ? 'warned' : 'no warning'; }
    await page.fill('#f-situation', 'x');
    await page.click(copyBtn(size)); await page.waitForTimeout(300);
    await page.click('.back');
    out.leaveAfterCopy = await page.locator('#keepBtn').waitFor({ timeout: 800 }).then(() => 'asks to discard', () => 'does not ask');
    await open(page, 'nutrition');
    await page.fill('#f-weight', '70'); await page.fill('#f-height', '1.75');
    await page.click(copyBtn(size)); await page.waitForTimeout(300);
    out.heightInMetres = `${await page.textContent('#f-bmiResult')}; ${await page.textContent('#copyStatus')}`;
    return { ok: true, actual: JSON.stringify(out) };
});
await finish();
