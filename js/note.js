// note.js - turns a template and the answers into plain text for pasting into the EPR.
// Pure (no DOM), so the tests can run it in Node.

import { formatDateTime, formatDate } from './scores.js';

export function isVisible(field, values) {
    return typeof field.showIf === 'function' ? !!field.showIf(values) : true;
}

function hasValue(v) {
    if (v === undefined || v === null || v === false) return false;
    if (Array.isArray(v)) return v.length > 0;
    return String(v).trim() !== '';
}

// One field -> zero or more lines (without the leading "- ").
export function fieldLines(field, values) {
    if (field.print === false || field.type === 'advice') return [];
    if (!isVisible(field, values)) return [];
    const raw = values[field.id];
    const unit = field.unit ? (field.unit.startsWith('/') || field.unit === '%' || field.unit === '°C' ? field.unit : ` ${field.unit}`) : '';

    switch (field.type) {
        case 'computed': {
            const r = field.compute(values);
            return r && r.text ? [`${field.label}: ${r.text}`] : [];
        }
        case 'flag':
            return raw === true ? [field.note || field.label] : [];
        case 'checks':
            return hasValue(raw) ? [`${field.label}: ${raw.join('; ')}`] : [];
        case 'rows': {
            const rows = (Array.isArray(raw) ? raw : []).filter((r) => field.columns.some((c) => hasValue(r[c.id])));
            if (!rows.length) return [];
            return [`${field.label}:`].concat(rows.map((r) => '  * ' + field.columns
                .map((c) => (hasValue(r[c.id]) ? String(r[c.id]).trim() : ''))
                .filter(Boolean).join(', ')));
        }
        case 'date':
            return hasValue(raw) ? [`${field.label}: ${formatDate(raw)}`] : [];
        case 'textarea': {
            if (!hasValue(raw)) return [];
            const text = String(raw).trim();
            return text.includes('\n') ? [`${field.label}:`, ...text.split('\n').map((l) => '  ' + l)] : [`${field.label}: ${text}`];
        }
        default:
            return hasValue(raw) ? [`${field.label}: ${String(raw).trim()}${unit}`] : [];
    }
}

// opts: { timeOfCare: 'yyyy-mm-ddThh:mm', role: 'RN', retrospective: bool, format: 'list' | 'paragraph' }
export function renderNote(template, values, opts = {}) {
    const out = [`Nursing note: ${template.title}`];
    if (opts.timeOfCare) out.push(`Time of care: ${formatDateTime(opts.timeOfCare)}`);
    if (opts.retrospective) out.push('Written in retrospect.');

    let body = 0;
    for (const section of template.sections) {
        const lines = section.fields.flatMap((f) => fieldLines(f, values));
        if (!lines.length) continue;
        body += lines.length;
        if (opts.format === 'paragraph') {
            // One sentence-style line per section, for records that strip line breaks.
            const parts = [];
            for (const l of lines) {
                const t = l.trim().replace(/^\* /, '');
                if (!t) continue; // a blank line in the typed text
                if (l.startsWith('  ') && parts.length) parts[parts.length - 1] += (/[.:;,!?]$/.test(parts[parts.length - 1]) ? ' ' : ', ') + t;
                else parts.push(t);
            }
            out.push('', `${section.title}: ${parts.map((x) => x.replace(/[.:]$/, '')).join('; ')}.`);
        } else {
            out.push('', section.title);
            for (const l of lines) out.push(l.startsWith('  ') ? l : `- ${l}`);
        }
    }
    if (opts.role) out.push('', `Recorded by: ${opts.role}`);
    return { text: out.join('\n'), empty: body === 0 };
}

// What was typed in a number box -> { value, error, warning }. An error means the value is not used
// or copied; a warning only asks the nurse to check it, because very ill patients have extreme values.
export function checkNumber(field, typed) {
    const t = String(typed === undefined || typed === null ? '' : typed).trim();
    const bad = (error) => ({ value: '', error, warning: '' });
    if (t === '') return bad('');
    if (!/^\d{1,6}(?:[.,]\d{0,2})?$/.test(t)) return bad('Enter a number only, without words, units or symbols.');
    const value = t.replace(',', '.').replace(/\.$/, '');
    const n = Number(value);
    if (!field.step && !Number.isInteger(n)) return bad('Enter a whole number.');
    if (field.limit && (n < field.limit[0] || n > field.limit[1])) return bad(field.limitMessage || `Enter a number from ${field.limit[0]} to ${field.limit[1]}.`);
    return { value, error: '', warning: n < field.min || n > field.max ? 'Unusual value: please check it.' : '' };
}

// Answers to put right before the note is copied, as [{ id, label, message }].
// opts: { timeOfCare, numberErrors: { fieldId: message } }
export function findProblems(template, values, opts = {}) {
    const out = [];
    if (!opts.timeOfCare) out.push({ id: 'timeOfCare', label: 'Time of care', message: 'Enter the date and time of care.' });
    const careDate = (opts.timeOfCare || '').slice(0, 10);
    for (const f of template.sections.flatMap((s) => s.fields)) {
        if (!isVisible(f, values)) continue;
        const v = values[f.id];
        let message = (opts.numberErrors && opts.numberErrors[f.id]) || '';
        if (f.exclusive && Array.isArray(v) && v.length > 1 && v.includes(f.exclusive)) {
            message = `"${f.exclusive}" cannot be recorded with other options. Untick whichever is wrong.`;
        }
        if (f.notAfterCare && v && careDate && v > careDate) message = 'This is after the time of care. Check both dates.';
        if (f.type === 'rows' && Array.isArray(v)) {
            v.forEach((r, i) => {
                const gaps = f.columns.filter((c) => c.required && !hasValue(r[c.id])).map((c) => c.label.toLowerCase());
                if (!message && gaps.length && f.columns.some((c) => hasValue(r[c.id]))) message = `Area ${i + 1}: choose the ${gaps.join(' and ')}, or remove the area.`;
            });
        }
        if (!message && f.check) message = f.check(values);
        if (message) out.push({ id: f.id, label: f.label, message });
    }
    return out;
}

// The free text that will be copied, as [{ id, text }], for the identifier check.
export function freeText(template, values) {
    const parts = [];
    for (const f of template.sections.flatMap((s) => s.fields)) {
        if (!isVisible(f, values)) continue;
        const v = values[f.id];
        if (['text', 'textarea'].includes(f.type) && typeof v === 'string') parts.push({ id: f.id, text: v });
        if (f.type === 'rows' && Array.isArray(v)) parts.push(...v.flatMap((r) => Object.values(r)).map((text) => ({ id: f.id, text })));
    }
    return parts;
}
