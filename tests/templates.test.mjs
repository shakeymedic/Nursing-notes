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
