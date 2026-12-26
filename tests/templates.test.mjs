import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, SOURCES } from '../js/templates.js';
import * as note from '../js/note.js';

const { renderNote, fieldLines } = note;

const TYPES = new Set(['flag', 'checks', 'choice', 'select', 'text', 'number', 'date', 'time', 'textarea', 'rows', 'computed', 'advice']);

test('every template is well formed', () => {
    const ids = new Set();
    for (const t of TEMPLATES) {
        assert.ok(!ids.has(t.id), `duplicate template id ${t.id}`);
        ids.add(t.id);
        assert.ok(t.title && t.blurb && t.sections.length, t.id);
        for (const s of t.sources) assert.ok(SOURCES[s], `${t.id}: unknown source ${s}`);
        const fieldIds = new Set();
        for (const sec of t.sections) {
            for (const f of sec.fields) {
                assert.ok(TYPES.has(f.type), `${t.id}.${f.id}: bad type ${f.type}`);
                assert.ok(!fieldIds.has(f.id), `${t.id}: duplicate field ${f.id}`);
                fieldIds.add(f.id);
                if (['checks', 'choice', 'select'].includes(f.type)) assert.ok(f.options.length > 1, `${t.id}.${f.id}`);
                if (['computed', 'advice'].includes(f.type)) assert.equal(typeof f.compute, 'function');
            }
        }
    }
});

test('the list Jake asked for is all there', () => {
    const ids = TEMPLATES.map((t) => t.id);
    for (const id of ['first-contact', 'deteriorating', 'post-fall', 'skin', 'nutrition', 'falls', 'comfort', 'cannula', 'catheter', 'handover', 'declined']) {
        assert.ok(ids.includes(id), id);
    }
});

test('empty form gives an empty note; computed fields cope with no answers', () => {
    for (const t of TEMPLATES) {
        const r = renderNote(t, { __now: new Date() }, {});
        assert.equal(r.empty, true, t.id);
        assert.match(r.text, new RegExp(`^Nursing note: ${t.title.replace(/[()]/g, '\\$&')}`));
    }
});

test('deteriorating patient note', () => {
    const t = TEMPLATES.find((x) => x.id === 'deteriorating');
    const v = {
        __now: new Date(), rr: '26', spo2: '92', spo2scale: 'Scale 1', oxygen: 'Oxygen', o2detail: 'nasal cannulae 2 L/min',
        sbp: '95', dbp: '60', hr: '118', acvpu: 'Confusion (new)', temp: '38.6', prevNews: '4',
        concerns: ['Could this be an infection (think sepsis)'], escalatedTo: ['Ward doctor', 'Critical care outreach'], escTime: '14:10',
        sbarUsed: true, situation: 'NEWS2 15, new confusion'
    };
    const { text } = renderNote(t, v, { timeOfCare: '2026-10-26T14:05', role: 'Staff nurse' });
    assert.match(text, /Time of care: 26\/10\/2026 14:05/);
    assert.match(text, /- NEWS2: 15, high clinical risk/);
    assert.match(text, /Trend: Rising \(up 11 from 4\)/);
    assert.match(text, /Oxygen device and flow: nasal cannulae 2 L\/min/);
    assert.match(text, /Escalated to: Ward doctor; Critical care outreach/);
    assert.match(text, /Handed over using SBAR\./);
    assert.match(text, /Recorded by: Staff nurse/);
    assert.doesNotMatch(text, /RCP response/); // advice is screen only
    assert.doesNotMatch(text, /SpO2 scale:/);  // print: false
});

test('scale 2 on air at 95% scores 0 for SpO2', () => {
    const t = TEMPLATES.find((x) => x.id === 'deteriorating');
    const f = t.sections[1].fields.find((x) => x.id === 'newsResult');
    const v = { rr: '18', spo2: '95', spo2scale: 'Scale 2', oxygen: 'Air', sbp: '130', hr: '80', acvpu: 'Alert', temp: '37' };
    assert.match(f.compute(v).text, /^0, low/);
});

test('skin note lists damage rows and hides advice', () => {
    const t = TEMPLATES.find((x) => x.id === 'skin');
    const v = { tool: 'Waterlow', score: '15 (high risk)', damage: [{ site: 'Sacrum', side: 'Midline', finding: 'Category 2', size: '2 x 1 cm' }, {}] };
    const { text } = renderNote(t, v, {});
    assert.match(text, /Areas of concern:\n {2}\* Sacrum, Midline, Category 2, 2 x 1 cm/);
    assert.doesNotMatch(text, /report and refer/);
});

test('nutrition note works out BMI and weight change', () => {
    const t = TEMPLATES.find((x) => x.id === 'nutrition');
    const { text } = renderNote(t, { weight: '63', height: '170', prevWeight: '70', prevWhen: '3 months ago', mustScore: '2', mustRisk: 'High' }, {});
    assert.match(text, /BMI: 21\.8 kg\/m²/);
    assert.match(text, /Weight change: 10% lost since 3 months ago \(70 kg to 63 kg\)/);
    assert.match(text, /MUST score: 2/);
});

test('cannula note prints VIP wording and dwell time', () => {
    const t = TEMPLATES.find((x) => x.id === 'cannula');
    const { text } = renderNote(t, { __now: new Date(2026, 9, 26), site: 'Forearm', side: 'Left', inserted: '2026-10-23', vip: '2' }, {});
    assert.match(text, /In place for: 3 days \(inserted 23\/10\/2026\)/);
    assert.match(text, /VIP score: 2 \(two of: pain at the site, redness, swelling\)\. Early stage of phlebitis\./);
});

test('hidden fields do not print', () => {
    const t = TEMPLATES.find((x) => x.id === 'first-contact');
    const { text } = renderNote(t, { allergy: 'No known allergies', allergyDetail: 'penicillin' }, {});
    assert.doesNotMatch(text, /penicillin/);
});

test('multi-line free text is indented', () => {
    const f = { id: 'plan', type: 'textarea', label: 'Plan' };
    assert.deepEqual(fieldLines(f, { plan: 'one\ntwo' }), ['Plan:', '  one', '  two']);
});

test('paragraph format puts each section on one line', () => {
    const t = TEMPLATES.find((x) => x.id === 'skin');
    const v = { tool: 'Waterlow', score: '15', damage: [{ site: 'Sacrum', finding: 'Category 2' }], heels: true };
    const { text } = renderNote(t, v, { format: 'paragraph' });
    assert.match(text, /\nAssess risk: Risk tool: Waterlow; Score and risk category: 15\./);
    assert.match(text, /\nSkin inspection: Areas of concern: Sacrum, Category 2\./);
    assert.match(text, /\nSurface: Heels offloaded\./);
});

test('partial NEWS2 is never called low risk', () => {
    const t = TEMPLATES.find((x) => x.id === 'deteriorating');
    const f = t.sections[1].fields.find((x) => x.id === 'newsResult');
    const r = f.compute({ rr: '16', hr: '80' });
    assert.match(r.text, /^At least 0 \(2 of 7 parameters recorded/);
    assert.doesNotMatch(r.text, /low/i);
    const a = t.sections[1].fields.find((x) => x.id === 'newsAdvice').compute({ rr: '16', hr: '80' });
    assert.doesNotMatch(a.text, /12 hours/);
    const red = t.sections[1].fields.find((x) => x.id === 'newsAdvice').compute({ rr: '30' });
    assert.match(red.text, /^Already at this level/);
});

test('per-parameter NEWS2 badges', () => {
    const t = TEMPLATES.find((x) => x.id === 'deteriorating');
    const byId = Object.fromEntries(t.sections[0].fields.map((f) => [f.id, f]));
    assert.equal(byId.rr.score({ rr: '26' }), 3);
    assert.equal(byId.rr.score({ rr: '' }), false);
    assert.equal(byId.spo2.score({ spo2: '95', spo2scale: 'Scale 2', oxygen: 'Oxygen' }), 2);
    assert.equal(byId.acvpu.score({ acvpu: 'Voice' }), 3);
});

test('post-fall head injury advice', () => {
    const t = TEMPLATES.find((x) => x.id === 'post-fall');
    const f = t.sections[1].fields.find((x) => x.id === 'headAdvice');
    assert.equal(f.compute({ witnessed: 'Witnessed', injuries: ['None seen'] }), null);
    assert.match(f.compute({ witnessed: 'Unwitnessed' }).text, /NG232/);
});

// ---- Checks before copying ----
const template = (id) => TEMPLATES.find((x) => x.id === id);
const field = (id, fieldId) => template(id).sections.flatMap((s) => s.fields).find((f) => f.id === fieldId);
const problemsIn = (id, values, opts = { timeOfCare: '2026-10-26T14:05' }) => note.findProblems(template(id), values, opts).map((p) => p.id);

test('B01: impossible or non-numeric values are refused with a message', () => {
    for (const [id, fieldId, typed] of [
        ['deteriorating', 'spo2', '198'], ['deteriorating', 'rr', 'twenty'], ['deteriorating', 'rr', '16.5'], ['deteriorating', 'hr', '-80'],
        ['deteriorating', 'hr', '1e2'], ['deteriorating', 'pain', '6/10'], ['deteriorating', 'prevNews', '21'],
        ['post-fall', 'gcs', '17'], ['post-fall', 'gcs', '2'], ['nutrition', 'mustScore', '7'], ['nutrition', 'fluids', '1,500']
    ]) {
        const r = note.checkNumber(field(id, fieldId), typed);
        assert.equal(r.value, '', `${fieldId} ${typed}`);
        assert.ok(r.error, `${fieldId} ${typed}`);
    }
});

test('B01: valid values, and unusual values in a very ill patient, are kept', () => {
    assert.deepEqual(note.checkNumber(field('deteriorating', 'temp'), ' 37,5 '), { value: '37.5', error: '', warning: '' });
    assert.deepEqual(note.checkNumber(field('deteriorating', 'spo2'), '100'), { value: '100', error: '', warning: '' });
    assert.deepEqual(note.checkNumber(field('deteriorating', 'spo2'), ''), { value: '', error: '', warning: '' });
    for (const [fieldId, typed] of [['spo2', '45'], ['sbp', '25'], ['hr', '260'], ['temp', '24.5']]) {
        const r = note.checkNumber(field('deteriorating', fieldId), typed);
        assert.equal(r.value, typed);
        assert.equal(r.error, '');
        assert.match(r.warning, /check/);
    }
});

test('B01b: height typed in metres is refused; unusual heights and glucose ask for a check', () => {
    const h = field('nutrition', 'height');
    for (const typed of ['1.65', '49.9', '301']) {
        const r = note.checkNumber(h, typed);
        assert.equal(r.value, '', typed);
        assert.match(r.error, /centimetres/, typed);
    }
    for (const typed of ['110', '225']) assert.match(note.checkNumber(h, typed).warning, /check/, typed);
    assert.deepEqual(note.checkNumber(h, '165'), { value: '165', error: '', warning: '' });
    for (const id of ['deteriorating', 'post-fall']) {
        const g = field(id, 'glucose');
        for (const typed of ['3.9', '20.1']) assert.match(note.checkNumber(g, typed).warning, /check/, typed);
        for (const typed of ['4', '20', '6.5']) assert.equal(note.checkNumber(g, typed).warning, '', typed);
        assert.ok(note.checkNumber(g, '100').error);
    }
});

test('B01: a refused number stops the copy', () => {
    assert.deepEqual(problemsIn('deteriorating', {}, { timeOfCare: '2026-10-26T14:05', numberErrors: { rr: 'Enter a number' } }), ['rr']);
});

test('B02: skin rows start blank and must be complete once used', () => {
    const cols = field('skin', 'damage').columns;
    for (const id of ['site', 'finding']) assert.equal(cols.find((c) => c.id === id).options[0], '');
    assert.deepEqual(problemsIn('skin', { damage: [{}] }), []);
    assert.deepEqual(problemsIn('skin', { damage: [{ size: '2 cm' }] }), ['damage']);
    assert.deepEqual(problemsIn('skin', { damage: [{ finding: 'Category 2' }] }), ['damage']);
    assert.deepEqual(problemsIn('skin', { damage: [{ site: 'Back of head', finding: 'Blanching redness' }] }), []);
});

test('B03: contradictory findings stop the copy', () => {
    assert.deepEqual(problemsIn('post-fall', { injuries: ['None seen', 'Head injury'] }), ['injuries']);
    assert.deepEqual(problemsIn('post-fall', { injuries: ['None seen'] }), []);
    assert.deepEqual(problemsIn('nutrition', { eatingIssues: ['None', 'Poor appetite'] }), ['eatingIssues']);
    assert.deepEqual(problemsIn('catheter', { problems: ['None', 'Bypassing'] }), ['problems']);
    const damage = [{ site: 'Sacrum', finding: 'Category 2' }];
    assert.deepEqual(problemsIn('skin', { intact: ['Sacrum', 'Heels'], damage }), ['damage']);
    assert.deepEqual(problemsIn('skin', { intact: ['Heels'], damage }), []);
    // every exclusive option must be a real option
    for (const f of TEMPLATES.flatMap((t) => t.sections).flatMap((s) => s.fields)) if (f.exclusive) assert.ok(f.options.includes(f.exclusive), f.id);
});

test('B04: a device put in after the time of care stops the copy', () => {
    for (const id of ['cannula', 'catheter']) {
        assert.deepEqual(problemsIn(id, { inserted: '2026-10-27' }), ['inserted']);
        assert.deepEqual(problemsIn(id, { inserted: '2026-10-26' }), []);
    }
});

test('B06: hidden text is not checked for identifiers, because it is not copied', () => {
    const typed = (values) => note.freeText(template('first-contact'), values);
    assert.deepEqual(typed({ allergy: 'No known allergies', allergyDetail: 'DOB 1/1/50' }), []);
    assert.deepEqual(typed({ allergy: 'Allergies recorded (below)', allergyDetail: 'penicillin' }), [{ id: 'allergyDetail', text: 'penicillin' }]);
});

test('B09: a note needs a time of care', () => {
    assert.deepEqual(problemsIn('comfort', { state: 'Awake' }, { timeOfCare: '' }), ['timeOfCare']);
});

test('C14: weight change is compared before it is rounded', () => {
    const change = (prevWeight, weight) => field('nutrition', 'change').compute({ prevWeight, weight });
    assert.equal(change('101', '96').tone, 'neutral');  // 4.95%
    assert.equal(change('100', '95').tone, 'amber');    // exactly 5%
    assert.match(change('250', '249.9').text, /^Less than 0\.1% lost/);
    assert.match(change('249.9', '250').text, /^Less than 0\.1% gained/);
    assert.match(change('70', '70').text, /^No change/);
});

// ---- Clinical wording (docs/perplexity-clinical-fixes.md) ----
const advice = (id, fieldId, values) => field(id, fieldId).compute(values);
const NORMAL = { rr: '16', spo2: '98', spo2scale: 'Scale 1', oxygen: 'Air', sbp: '125', hr: '72', acvpu: 'Alert', temp: '36.8' };
const INFECTION = 'Could this be an infection (think sepsis)';

test('C01: a rate of 0 gives emergency advice, not routine NEWS2 monitoring', () => {
    for (const v of [{ rr: '0', acvpu: 'Unresponsive' }, { hr: '0' }, { ...NORMAL, rr: '0' }, { rr: '0', martha: true }]) {
        const a = advice('deteriorating', 'newsAdvice', v);
        assert.equal(a.tone, 'red');
        assert.match(a.text, /2222/);
        assert.doesNotMatch(a.text, /hourly|Monitoring:/);
    }
    assert.doesNotMatch(advice('deteriorating', 'newsAdvice', { ...NORMAL, rr: '8' }).text, /2222/);
    assert.equal(advice('deteriorating', 'newsAdvice', { rr: '', hr: '' }), null);
});

test('C02: recorded concern replaces routine monitoring advice', () => {
    const concerns = ['I am worried even though the score is low', 'Patient says they feel worse', 'Family or carer worried'];
    for (const c of concerns) assert.ok(field('deteriorating', 'concerns').options.includes(c), c);
    for (const extra of [...concerns.map((c) => ({ concerns: [c] })), { martha: true }]) {
        for (const v of [{ ...NORMAL, ...extra }, { ...NORMAL, rr: '21', ...extra }, extra]) {
            const a = advice('deteriorating', 'newsAdvice', v);
            assert.equal(a.tone, 'amber');
            assert.match(a.text, /urgent clinical review/);
            assert.doesNotMatch(a.text, /12 hours|4 to 6 hours|routine/);
        }
    }
    assert.match(advice('deteriorating', 'newsAdvice', NORMAL).text, /12 hours/);
    // a higher score keeps its own, stronger response
    assert.match(advice('deteriorating', 'newsAdvice', { ...NORMAL, rr: '26', oxygen: 'Oxygen', hr: '115', martha: true }).text, /Emergency response/);
});

test('C03: the Scale 2 hint asks for a blood gas and a documented decision', () => {
    const { hint } = field('deteriorating', 'spo2scale');
    assert.match(hint, /^Use Scale 1 unless/);
    assert.match(hint, /documented Scale 2 .* confirmed on a blood gas/);
    assert.match(hint, /target alone is not enough/);
});

test('C04: first contact separates NEWS2 5 to 6 from 7 or more', () => {
    const at = (news) => advice('first-contact', 'newsAdvice', { news });
    assert.equal(at(''), null);
    assert.equal(at('4'), null);
    for (const n of ['5', '6']) assert.match(at(n).text, /urgent response/);
    for (const n of ['7', '20']) assert.match(at(n).text, /emergency response/);
});

test('C05: a single parameter scoring 3 needs urgent review, and high priority if infection is suspected', () => {
    assert.match(advice('deteriorating', 'newsAdvice', { ...NORMAL, rr: '25' }).text, /urgently review/);
    const sepsis = (v) => advice('deteriorating', 'sepsisAdvice', { ...v, concerns: [INFECTION] }).text;
    assert.match(sepsis({ ...NORMAL, rr: '25' }), /high-priority review .* \(FY2 or above\)/);
    assert.doesNotMatch(sepsis(NORMAL), /high-priority/);
});

test('C06: the sepsis prompt sends pregnant and recently pregnant people to NG255', () => {
    assert.equal(advice('deteriorating', 'sepsisAdvice', NORMAL), null);
    const { text } = advice('deteriorating', 'sepsisAdvice', { concerns: [INFECTION] });
    assert.match(text, /NG253, for people aged 16 or over who are not and have not recently been pregnant/);
    assert.match(text, /NG255.*4 weeks after birth, or 24 hours after miscarriage or termination.*6 weeks/);
    assert.ok(template('deteriorating').sources.includes('sepsisMaternity'));
});

test('C07: ReSPECT and DNACPR are recorded separately', () => {
    const options = field('handover', 'risks').options;
    assert.equal(options.filter((o) => /ReSPECT/.test(o)).length, 1);
    assert.equal(options.filter((o) => /DNACPR/.test(o)).length, 1);
    assert.ok(!options.some((o) => /ReSPECT/.test(o) && /DNACPR/.test(o)));
    const { text } = renderNote(template('handover'), { risks: [options.find((o) => /ReSPECT/.test(o))] }, {});
    assert.match(text, /ReSPECT form in place/);
    assert.doesNotMatch(text, /DNACPR/);
});

test('C08: GCS components print with the total, and deterioration restarts observations', () => {
    const { text } = renderNote(template('post-fall'), { gcs: '13', gcsParts: 'E4, V4, M5' }, {});
    assert.match(text, /- GCS: 13\/15\n- GCS components \(E, V, M\): E4, V4, M5/);
    assert.match(advice('post-fall', 'headAdvice', { witnessed: 'Unwitnessed' }).text, /back to half-hourly .* urgent medical reassessment/);
});

test('C09 (not applied): the categorisation advice keeps the earlier wording', () => {
    const { text } = advice('skin', 'categoryAdvice', { damage: [{ site: 'Heels', finding: 'Deep tissue injury' }] });
    assert.match(text, /underlying structures cannot be seen as Category 3 at least/);
});

// ---- docs/perplexity-e2e-findings.md ----
test('E08: paragraph layout keeps multi-line text readable', () => {
    const situation = 'Settled overnight.\nPain controlled\n\nEating well.';
    const { text } = renderNote(template('handover'), { situation, background: 'Asthma' }, { format: 'paragraph' });
    assert.match(text, /\nSBAR: Situation: Settled overnight\. Pain controlled, Eating well; Background: Asthma\.$/);
});

test('E06: each area of a skin note is checked for identifiers separately', () => {
    const typed = note.freeText(template('skin'), { damage: [{ site: 'Heels', size: 'Near Miss' }, { site: 'Sacrum' }] });
    assert.ok(typed.every((x) => x.id === 'damage' && !x.text.includes('\n')));
});
