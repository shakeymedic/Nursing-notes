// Every screen, every control, at phone and desktop size. Run: node tests/e2e-explore/sweep.mjs [screenshotDir]
import { probe, finish, open, note, clip, copyBtn, base } from './lib.mjs';
import { TEMPLATES } from '../../js/templates.js';

const BOTH = ['phone', 'desktop'];
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const problems = (log) => [...log.errors, ...log.failed];

await probe('S01', 'first visit: home shows every note, no errors', BOTH, async ({ page, log }) => {
    await page.goto(base, { waitUntil: 'networkidle' });
    const n = await page.locator('.template-card').count();
    const over = await wide(page);
    return { ok: n === TEMPLATES.length && over <= 0 && !problems(log).length, actual: `${n} cards, overflow ${over}, problems ${JSON.stringify(problems(log))}` };
});

for (const t of TEMPLATES) {
    await probe(`S02-${t.id}`, `${t.title}: fill every field, both layouts, copy`, BOTH, async ({ page, log, size }) => {
        await open(page, t.id);
        const tried = [];
        for (const f of t.sections.flatMap((s) => s.fields)) {
            const w = page.locator(`[data-field="${f.id}"]`);
            if (['computed', 'advice'].includes(f.type) || !(await w.isVisible())) continue;
            if (f.type === 'flag') await w.locator('input').check();
            if (f.type === 'checks') await w.locator('.option').last().click();
            if (f.type === 'choice') await w.locator('.option').nth(1).click();
            if (f.type === 'select') await w.locator('select').selectOption({ index: 2 });
            if (f.type === 'number') await w.locator('input').fill(String(f.limit ? f.limit[1] : Math.min(f.max || 6, 90)));
            if (f.type === 'text') await w.locator('input').fill(`zz ${f.id}`);
            if (f.type === 'textarea') await w.locator('textarea').fill(`zz ${f.id} <b>&amp;</b> "quote" é 😀 ${'long'.repeat(60)}`);
            if (f.type === 'date') await w.locator('input').fill('2026-01-02');
            if (f.type === 'time') await w.locator('input').fill('09:05');
            if (f.type === 'rows') { await w.locator('.btn').click(); await w.locator('select').nth(0).selectOption({ index: 2 }); await w.locator('select').nth(2).selectOption({ index: 4 }); await w.locator('.row-item input').fill('zz size'); }
            if (f.print !== false) tried.push(f);
        }
        const text = await note(page);
        const missing = tried.filter((f) => !text.includes(f.type === 'flag' ? (f.note || f.label) : `${f.label}:`)).map((f) => f.id);
        const over = await wide(page);
        if (process.argv[2]) await page.screenshot({ path: `${process.argv[2]}/note-${t.id}-${size}.png`, fullPage: true });
        const copies = [];
        for (const layout of ['list', 'paragraph']) {
            await page.click(`[data-format="${layout}"]`);
            await page.click(copyBtn(size));
            await page.waitForFunction(() => document.querySelector('#copyStatus').textContent.startsWith('Copied')).catch(() => {});
            copies.push(await clip(page) === await note(page) ? 'same' : `DIFFERENT (${await page.textContent('#copyStatus')})`);
        }
        const outside = log.requests.filter((r) => !r.includes('localhost') && !r.includes('about:blank'));
        const sent = log.requests.filter((r) => /zz/.test(r) || !r.startsWith('GET'));
        const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
        const ok = !missing.length && over <= 0 && copies.every((c) => c === 'same') && !problems(log).length && !sent.length && !/zz/.test(stored);
        return { ok, actual: `missing [${missing}], overflow ${over}, copies ${copies}, problems ${JSON.stringify(problems(log))}, sent ${sent.length}, outside ${[...new Set(outside)].length}` };
    });
}
await finish();
