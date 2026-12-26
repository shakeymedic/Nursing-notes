# Independent clinical adjudication: EM Evidence Nursing Notes

26 December 2026 | Audited against current workspace revision `3f7d9cd` (Version 1.1.5) | Source review: `docs/perplexity-review-astra.md` (revision `c794587`, Version 1.1.4)

Commit `3f7d9cd` fixed functional bugs and shifted line numbers in `js/templates.js` and `js/scores.js` without altering clinical content. All nine clinical findings rated critical or high in `docs/perplexity-review-astra.md` (C01 to C09) were independently checked against the current code and primary UK clinical guidance. Because Nursing Notes is an educational documentation aid for trained clinicians rather than a medical device, severity is judged strictly on plausible patient harm in a UK emergency department (ED) rather than worst-case hypothetical misuse.

## Summary

### Counts by verdict

- **CONFIRMED:** 2 (C03, C07)
- **REAL BUT OVERSTATED:** 7 (C01, C02, C04, C05, C06, C08, C09)
- **WRONG:** 0
- **CANNOT VERIFY:** 0

### Counts by UK ED clinician severity

- **urgent:** 2 (C03, C07)
- **important:** 4 (C01, C02, C06, C08)
- **minor:** 3 (C04, C05, C09)

### Urgent items

- **C03 (SpO2 Scale 2 selection rule):** The on-screen hint conflates a clinician-set 88 to 92% oxygen target with permission to use NEWS2 Scale 2, which can drop an acutely hypoxic patient from a red trigger (NEWS2 3) to NEWS2 0 and copy that falsely low score into the record.
- **C07 (Handover DNACPR / ReSPECT conflation):** Selecting the only handover resuscitation-plan checkbox copies "DNACPR / ReSPECT in place" into the electronic patient record (EPR), risking a ReSPECT plan that recommends CPR being misread as DNACPR during an emergency.

Overall certainty for summary counts: **High certainty** on code facts and source alignment; **Moderate-to-high certainty** on UK ED severity calibration (inherent clinical judgement).

---

## C01. No breathing and unresponsive still gives an hourly monitoring prompt

Original review rating: Clinical | Critical

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:175,183–186,196–216`; `js/scores.js:8–14,91–101`.

`rr` allows `0` (`rrPoints(0)` returns `3`) and `acvpu` includes `'Unresponsive'` (scores `3`). Leaving the other five parameters blank yields `score: 6`, `complete: false`, `singleRed: true`. On screen, `newsResult` renders an amber tile showing `≥6` and `2 of 7 recorded`. `newsAdvice` runs because `r.score >= 5` and shows an amber callout starting `"Already at this level before all observations are recorded. RCP response: Urgent response..."` and ending `"Monitoring: at least hourly. Follow your local escalation policy."` (The same occurs with `rr = 0` and `hr = 0` alone.) The advice box is screen-only (`js/note.js:18`) and is not copied into the EPR note.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Sources support the clinical claim.** Both cited sources were opened directly:

- [Resuscitation Council UK (RCUK) 2025 Adult in-hospital resuscitation algorithm, p. 1](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20in%20hospital%20algorithm%202025.pdf): instructs staff to `"Shout for HELP and assess patient"` and `"Check for responsiveness and normal breathing"`; if `"NO (or any doubt)"`, proceed immediately to cardiac arrest management (`"CALL for help/resuscitation team"` and `"START CPR"`).
- [NICE CG50, recommendation 1.11](https://www.nice.org.uk/guidance/CG50/chapter/recommendations): states `"Patients identified as 'clinical emergency' should bypass the graded response system."` and treats cardiac arrest separately from the graded response.
- [RCP NEWS2 Additional Implementation Guidance (2020), p. 7](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) also confirms that when a physiological measure cannot be obtained despite equipment being used, `"this should trigger an immediate response."`

**Certainty:** High certainty (all three sources opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Medium rather than Critical).

The on-screen prompt is genuinely wrong for absent breathing or circulation, so the defect is real. However, rating it Critical overstates the real-world clinical risk of an educational documentation aid: no trained UK ED clinician stands beside an apnoeic, unresponsive patient typing into a web note-writer to decide whether to wait an hour instead of calling 2222 and starting CPR, and the advice box is never copied into the EPR.

**Certainty:** High certainty on the defect; moderate-to-high certainty on downgrading from Critical to Medium.

### 4. Own UK ED severity

**important.** Showing `"Monitoring: at least hourly"` for respiratory rate 0 (or heart rate 0) with unresponsiveness is clinically glaring and unsuitable for an educational aid, particularly for students or newly qualified nurses, even though it is unlikely to cause immediate harm to a patient managed by a trained ED clinician.

**Certainty:** Moderate-to-high certainty.

### 5. Smallest correct wording change

In `newsAdvice` (`js/templates.js:209–216`), when `v.rr === '0'` or `v.hr === '0'`, replace the routine NEWS2 response callout with a red callout:

> "Possible clinical emergency or cardiac arrest (respiratory rate or heart rate recorded as 0): bypass routine NEWS2 escalation, call for immediate emergency help (2222 if arrest or in doubt), assess signs of life, and follow your local resuscitation policy."

Basis: [RCUK 2025 Adult in-hospital algorithm](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20in%20hospital%20algorithm%202025.pdf) and [NICE CG50, 1.11](https://www.nice.org.uk/guidance/CG50/chapter/recommendations).

**Certainty:** High certainty.

---

## C02. Explicit clinical concern leaves routine 12-hourly advice in place

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:170,209–216,231–239`; `js/scores.js:112–116`.

The template introduction (`js/templates.js:170`) states `"Your concern always counts, whatever the score."` However, `newsAdvice` (`js/templates.js:209–216`) inspects only `news2From(v)` and ignores `v.concerns` and `v.martha`. With all seven observations normal (NEWS2 0) and `'I am worried even though the score is low'` (or Martha's Rule) ticked, `newsAdvice` stays green: `"RCP response: Continue routine NEWS2 monitoring. Monitoring: at least every 12 hours. Follow your local escalation policy."` Ticking `'Could this be an infection (think sepsis)'` leaves that green callout intact and adds an amber callout below (`js/templates.js:236–237`): `"Suspected infection: follow your local sepsis pathway (NICE NG253 for people aged 16 or over)."`

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Sources support the claim, with one small nuance on NICE NG253.** All cited sources were opened directly:

- [RCUK 2025 Adult ALS Guidelines (Prevention of in-hospital cardiac arrest)](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines): hospitals should empower staff to call for help based on `"clinical concern, rather than solely on vital signs."`
- [NICE CG50, recommendation 1.8](https://www.nice.org.uk/guidance/CG50/chapter/recommendations): the response strategy should be `"triggered by either physiological track and trigger score or clinical concern."`
- [RCP NEWS2 Additional Implementation Guidance (2020), p. 6](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf): `"Any concern about a patient's clinical condition should prompt an urgent clinical review"`, irrespective of NEWS.
- [NICE NG253, Evaluating risk (1.6.3–1.6.6)](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk) and [Managing suspected sepsis (Low risk, 1.8.22–1.8.25)](https://www.nice.org.uk/guidance/NG253/chapter/managing-suspected-sepsis): defines low risk as NEWS2 1 to 4 or `"a NEWS2 score of 0 and cause for clinical concern"`, requiring `"registered health practitioner review within 1 hour"` (1.8.22) and reassessment `"every 4 to 6 hours, for those at low risk"` (1.6.5). Nuance: recommendations 1.6.3 and 1.6.4 tie that NG253 upgrade to specific causes for concern (mottled/ashen skin, non-blanching rash, cyanosis, or deterioration/lack of improvement), alongside clinical judgement.

**Certainty:** High certainty (all four sources opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Medium rather than High).

Displaying green 12-hourly routine monitoring advice while the clinician has ticked `"I am worried even though the score is low"` or Martha's Rule is a genuine on-screen contradiction. However, High overstates the risk in a UK ED: the introduction already states that clinical concern overrides the score, the advice box is not copied to the EPR, ED nursing observations are not run on 12-hourly ward intervals, and a clinician who has opened the Deteriorating patient template and ticked explicit concern is unlikely to abandon escalation because of a generic NEWS2 reference line.

**Certainty:** High certainty on the contradiction; moderate-to-high certainty on severity downgrade.

### 4. Own UK ED severity

**important.** Contradictory green reassurance when clinical concern or Martha's Rule is ticked could undermine escalation by a junior nurse or learner and is straightforward to fix cleanly.

**Certainty:** High certainty.

### 5. Smallest correct wording change

In `newsAdvice` (`js/templates.js:209–216`), when NEWS2 is below 5 (no single red parameter) and either `'I am worried even though the score is low'`, `'Family or carer worried'`, `'Patient says they feel worse'`, or `v.martha` is selected, switch the callout to amber and prepend:

> "Clinical concern overrides a low NEWS2 score: arrange an urgent clinical review and increase monitoring rather than continuing routine 12-hourly observations. If infection is suspected, reassess sepsis risk (low risk requires reassessment every 4 to 6 hours)."

Basis: [NICE CG50, 1.8](https://www.nice.org.uk/guidance/CG50/chapter/recommendations), [RCP NEWS2 Additional Implementation Guidance (2020), p. 6](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf), and [NICE NG253, 1.6.3–1.6.6 and 1.8.22](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk).

**Certainty:** High certainty.

---

## C03. An oxygen target is mistaken for permission to use Scale 2

Original review rating: Clinical | High

### 1. Code check

**Matches the claim, with one minor detail in the original suggested fix.** Current lines: `js/templates.js:59–64,176–178`; `js/scores.js:23–34,68–72`.

The on-screen hint for `spo2scale` (`js/templates.js:178`) reads verbatim: `"Scale 2 only when a clinician has set a target of 88-92% (e.g. hypercapnic respiratory failure)."` Hypercapnic respiratory failure is presented merely as an example, and no mention is made of blood gas confirmation or a documented Scale 2 decision. Entering SpO2 90% on Air with otherwise normal observations scores `3` (single red parameter, Low-medium risk, hourly monitoring) on Scale 1, but `0` (Low risk, 12-hourly monitoring) on Scale 2. Unlike the screen-only advice issues, this downgraded NEWS2 score is printed directly into the copied EPR note (`NEWS2: 0, low clinical risk... SpO2 (scale 2) 90 = 0`). (Minor note: `js/scores.js:70` already prints `SpO2 (scale 2)` in the note breakdown when Scale 2 is selected, though Scale 1 is not visibly pre-selected on screen.)

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Source strongly supports the claim.** Both RCP documents were opened directly:

- [RCP NEWS2 Additional Implementation Guidance (2020), p. 5 ("Oxygen scales")](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf): explicitly states Scale 2 must only be used in patients `"confirmed to have hypercapnic respiratory failure on blood gas analysis"` on a prior or current admission, with a documented decision by a competent clinical decision-maker. It specifically warns that putting COPD patients without confirmed hypercapnia on Scale 2 `"This is not in line with NEWS2 guidance."` and clarifies: `"Agreeing a target oxygen saturation for a patient is a separate clinical decision"` from choosing the NEWS2 scale.
- [RCP NEWS2 Final Report (2017), p. xix (recs 25–27) and p. 21](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf): gives the same blood gas confirmation and documented competent-clinician requirements.

**Certainty:** High certainty (both sources opened and verified).

### 3. Verdict

**CONFIRMED.**

This is a real clinical rule error that actively teaches a misconception the RCP had to publish dedicated 2020 guidance to correct. In a UK ED, patients with COPD routinely receive a clinician-set 88 to 92% oxygen target pending blood gases without confirmed hypercapnic respiratory failure. Following the app's hint downgrades acute hypoxia by up to 3 NEWS2 points, removes a red trigger, and writes a falsely reassuring NEWS2 score into the EPR note.

**Certainty:** High certainty.

### 4. Own UK ED severity

**urgent.** Although ED observations are normally also charted on the hospital EPR, this template actively computes and prints a NEWS2 score using an incorrect eligibility rule that occurs on everyday ED shifts and can plausibly mask acute hypoxia and delay escalation.

**Certainty:** Moderate-to-high certainty.

### 5. Smallest correct wording change

Replace the `spo2scale` hint (`js/templates.js:178`) with:

> "Use Scale 1 by default. Use Scale 2 only when a competent clinical decision-maker has documented Scale 2 for confirmed hypercapnic respiratory failure (prior or current blood gas); an 88–92% oxygen target alone is not enough."

Basis: [RCP NEWS2 Additional Implementation Guidance (2020), p. 5](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) and [RCP NEWS2 Final Report (2017), p. 21](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf).

**Certainty:** High certainty.

---

## C04. First contact gives the same response for NEWS2 5 and 7

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:97–99`; compare `js/scores.js:91–101`.

In `First contact / admission`, `newsAdvice` (`js/templates.js:98–99`) checks only `Number(v.news) >= 5` and shows a red callout: `"NEWS2 of 5 or more needs an urgent response. Escalate and use the Deteriorating patient note."` Entering `7` or higher produces the same text as entering `5`, whereas `news2Response` (`js/scores.js:92–96`, used in `Deteriorating patient`) distinguishes `>= 7` as High risk / Emergency response with critical care competencies and continuous monitoring.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Sources support the distinction.** Both cited sources were opened directly:

- [RCP NEWS2 Final Report (2017), Chart 2 (p. 30) and Chart 4 (p. 39)](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf): separates aggregate score 5 to 6 (`"Key threshold for urgent response"`, hourly monitoring) from 7 or more (`"Emergency response threshold"`, `"Continuous monitoring of vital signs"`, immediate notification of specialist registrar or above and critical care/airway skills).
- [RCP NEWS2 Additional Implementation Guidance (2020), p. 4](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf): distinguishes 5 to 6 (hourly monitoring, `"assessment is expected within 60 minutes"`) from 7 or above (30-minute monitoring initially, `"assessment is expected within 30 minutes"`).

**Certainty:** High certainty (both sources opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Low rather than High).

The prompt genuinely conflates NEWS2 5 to 6 and 7 or more. However, rating this High inflates the risk: the callout is already red, already tells the clinician to escalate, and directs them straight to the Deteriorating patient template (which contains the full NEWS2 7+ emergency wording), while the clinician has already calculated the score on their clinical observation chart.

**Certainty:** High certainty.

### 4. Own UK ED severity

**minor.** A trained ED clinician entering a pre-calculated NEWS2 of 7+ into an admission summary note and seeing a red escalation alert is very unlikely to delay emergency care because the banner says "urgent response" instead of "emergency response". Still, distinguishing 7 or more is a trivial, cleaner fix.

**Certainty:** High certainty.

### 5. Smallest correct wording change

In `js/templates.js:98–99`, split `>= 7` from `5–6`:

- For `>= 7` (`tone: 'red'`): `"NEWS2 of 7 or more needs an emergency response (immediate senior medical and critical care review, continuous monitoring). Escalate now and use the Deteriorating patient note."`
- For `5–6` (`tone: 'amber'`): `"NEWS2 of 5 or 6 needs an urgent response. Escalate and use the Deteriorating patient note."`

Basis: [RCP NEWS2 Final Report (2017), Chart 4, p. 39](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) and [RCP NEWS2 Additional Implementation Guidance (2020), p. 4](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf).

**Certainty:** High certainty.

---

## C05. A single red parameter lacks an urgent review instruction

Original review rating: Clinical | High

### 1. Code check

**Matches the quoted text.** Current lines: `js/scores.js:102–106`; `js/templates.js:209–216,236–237`.

For `singleRed` (score below 5), `news2Response` (`js/scores.js:102–106`) returns level `'Low-medium (a single parameter scores 3)'`, monitoring `'At least hourly'`, and response `'Registered nurse to inform the medical team, who will review and decide whether escalation is needed.'` Ticking suspected infection displays the generic sepsis signpost (`js/templates.js:236–237`) without adding a single-red-parameter competency or high-priority requirement.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Partially supported; the original review missed that the app matches RCP Chart 4 almost verbatim.** Both cited sources were opened directly:

- [RCP NEWS2 Final Report (2017), Chart 4 (p. 39)](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf): for `3 in single parameter`, the official RCP clinical response table states registered nurse to inform the medical team caring for the patient, `"who will review and decide whether escalation of care is necessary"`, with minimum 1-hourly monitoring. The app's wording is a direct paraphrase of Chart 4.
- However, [RCP NEWS2 Final Report (2017), pp. 29–30 and Chart 2 (p. 30)](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) does state that a single red score `"should prompt an urgent review by a clinician"` and labels the trigger `"Urgent ward-based response"`. (The RCP report itself is slightly inconsistent between Chart 2 and Chart 4.)
- [NICE NG253, recommendation 1.6.2](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk): when infection is suspected or confirmed and a single parameter scores 3, instructs clinicians to `"request a high-priority review by a clinician with core competencies"` (FY2 or above) to decide sepsis risk level (see also [1.8.24](https://www.nice.org.uk/guidance/NG253/chapter/managing-suspected-sepsis)).

**Certainty:** High certainty (all sources opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Low rather than High).

Calling this High is significantly overstated because the app's general NEWS2 wording faithfully reproduces RCP NEWS2 Chart 4 (p. 39), displays an amber alert with hourly monitoring and medical team review, and for suspected infection explicitly directs users to their local sepsis pathway and NICE NG253. Adding `"urgent"` to align Chart 4 with Chart 2, and noting high-priority FY2+ review when infection is suspected, is a modest polish improvement rather than a high-severity clinical defect.

**Certainty:** High certainty.

### 4. Own UK ED severity

**minor.** The existing wording is aligned with RCP Chart 4 and already prompts medical review, hourly observations, and local sepsis guidance; a trained UK ED clinician is very unlikely to be misled into delaying care.

**Certainty:** High certainty.

### 5. Smallest correct wording change

1. In `js/scores.js:105`, insert one word: `"Registered nurse to inform the medical team for an urgent review to decide whether escalation is needed."` (Basis: [RCP NEWS2 Final Report (2017), Chart 2 and p. 30](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf).)
2. In `sepsisAdvice` (`js/templates.js:236–237`), when `news2From(v).singleRed` and total score is below 5, append: `"With a single parameter scoring 3, request a high-priority review by a clinician (FY2 or above) to decide sepsis risk."` (Basis: [NICE NG253, 1.6.2](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk).)

**Certainty:** High certainty.

---

## C06. Adult sepsis signpost misses recent pregnancy

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:32,170,236–237`.

`intro` (`js/templates.js:170`) states `"NEWS2 is for adults (16 and over) and is not validated in pregnancy. Use your local paediatric or maternity chart for those patients."` It does not mention recent pregnancy. `sepsisAdvice` (`js/templates.js:237`) reads `"Suspected infection: follow your local sepsis pathway (NICE NG253 for people aged 16 or over)."` and `SOURCES.sepsis` (`js/templates.js:32`) lists `"NICE NG253: Suspected sepsis in people aged 16 or over (2025)"`, neither noting the pregnancy or recent-pregnancy exclusion.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Sources support the claim.** Both cited sources were opened directly:

- [NICE NG253 Overview (2025, updated September 2026)](https://www.nice.org.uk/guidance/ng253): states explicitly that NG253 covers `"people aged 16 or over who are not and have not recently been pregnant."` and links to the separate guideline for pregnant or recently pregnant people.
- [NICE NG255, Could this be sepsis? (recommendation 1.2.1)](https://www.nice.org.uk/guidance/NG255/chapter/could-this-be-sepsis): identifies people who are pregnant or have `"given birth or had a termination of pregnancy or miscarriage"` within the past 6 weeks as being in a `"high risk group for sepsis"`.

**Certainty:** High certainty (both sources opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Medium rather than High).

This is a genuine and clinically relevant omission: a postpartum patient or someone within 6 weeks of miscarriage or termination is no longer pregnant, so the existing `"not validated in pregnancy"` caveat does not flag them, yet they fall outside NG253 and under NG255. However, High overstates severity slightly because the app does not compute a sepsis risk tier itself and already directs the clinician to `"follow your local sepsis pathway"`.

**Certainty:** High certainty on the omission; moderate-to-high certainty on Medium severity.

### 4. Own UK ED severity

**important.** Postpartum and post-pregnancy sepsis within 6 weeks is a high-risk ED presentation with a distinct national pathway (NICE NG255), and updating a single sentence in the sepsis signpost removes an avoidable blind spot.

**Certainty:** High certainty.

### 5. Smallest correct wording change

Update `sepsisAdvice` (`js/templates.js:237`) to:

> "Suspected infection: follow your local sepsis pathway (NICE NG253 for non-pregnant adults aged 16 or over; if pregnant or within 6 weeks of birth, miscarriage or termination, use the maternity sepsis pathway, NICE NG255)."

Basis: [NICE NG253 Overview](https://www.nice.org.uk/guidance/ng253) and [NICE NG255, 1.2.1](https://www.nice.org.uk/guidance/NG255/chapter/could-this-be-sepsis).

**Certainty:** High certainty.

---

## C07. Handover conflates a ReSPECT plan with a DNACPR recommendation

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:764–768`; `js/note.js:30–31`.

In `Handover (SBAR)`, the `risks` checkbox group includes a single combined option: `'DNACPR / ReSPECT in place'`. Selecting it prints `Risks to note: DNACPR / ReSPECT in place` directly into the copied EPR handover note (`js/note.js:31`). By contrast, `Deteriorating patient` (`js/templates.js:269–271`) uses `'Treatment escalation plan / ReSPECT form in place (see record)'` without conflating ReSPECT with DNACPR.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Source strongly supports the claim.** Both cited RCUK documents were opened directly:

- [RCUK, Guidance for people with a ReSPECT form (May 2025), "Is ReSPECT the same as a DNACPR form?"](https://www.resus.org.uk/sites/default/files/2025-05/Guidance%20for%20people%20with%20a%20ReSPECT%20form.pdf): answers `"No."` and explains that a ReSPECT form includes `"a recommendation that CPR is attempted, or a recommendation that it is not attempted."`
- [RCUK 2025 Adult ALS Guidelines (Prevention of in-hospital cardiac arrest)](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines) similarly emphasises integrating resuscitation decisions with emergency care treatment plans to avoid inadvertent deprivation of indicated treatments.

**Certainty:** High certainty (both sources opened and verified).

### 3. Verdict

**CONFIRMED.**

This defect writes misleading resuscitation-status text directly into the permanent EPR clinical note. Any nurse using the handover template for a patient who has a ReSPECT plan recommending CPR is forced to paste the string `"DNACPR / ReSPECT in place"` into the record, creating a well-known UK patient safety hazard.

**Certainty:** High certainty.

### 4. Own UK ED severity

**urgent.** Although clinicians should verify the original ReSPECT or DNACPR document before withholding resuscitation, pasting `"DNACPR / ReSPECT in place"` into an ED or ward handover note for a patient who is for CPR can plausibly cause dangerous confusion or delayed CPR during an unexpected arrest.

**Certainty:** High certainty.

### 5. Smallest correct wording change

In `js/templates.js:766`, replace `'DNACPR / ReSPECT in place'` with `'ReSPECT / treatment escalation plan in place (check original record for CPR recommendation)'` — or, preferably, replace that single tick box with separate options: `'ReSPECT / treatment escalation plan in place (see original record)'` and `'DNACPR recommendation verified on current record'`.

Basis: [RCUK Guidance for people with a ReSPECT form (2025)](https://www.resus.org.uk/sites/default/files/2025-05/Guidance%20for%20people%20with%20a%20ReSPECT%20form.pdf).

**Certainty:** High certainty.

---

## C08. Post-fall head injury record omits GCS components

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:317–318,327,331`; `js/note.js:46–47,82–92`.

In `Post-fall check`, `gcs` (`js/templates.js:327`) is a numeric-only field (`type: 'number'`, `limit: [3, 15]`, `unit: '/15'`). `checkNumber` (`js/note.js:86`) rejects any letters, so the clinician cannot enter E, V, and M components even manually; the copied EPR note prints only `GCS: 13/15`. Meanwhile, `headAdvice` (`js/templates.js:317–318`) summarises the initial NICE NG232 observation intervals (`"half-hourly until GCS 15; with GCS 15, half-hourly for 2 hours, then hourly for 4 hours, then 2-hourly."`) without stating the deterioration restart rule or urgent reassessment criteria.

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Source strongly supports the claim.** [NICE NG232 (2023), Recommendations](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations) was opened directly:

- Recommendations 1.3.1 to 1.3.3: 1.3.1 bases monitoring and handover on the 3 separate GCS responses (E, V, M); 1.3.2 requires total GCS out of 15; 1.3.3 mandates: `"Describe the individual components of the GCS in all communications and every patient record"` and ensure they always accompany the total score.
- Recommendations 1.9.10 to 1.9.13: 1.9.10 defines minimum documented neurological observations (GCS, pupils, limb movements, and vital signs); 1.9.11 gives the initial frequency schedule quoted by the app; 1.9.12 instructs staff to `"Revert to half-hourly observations and follow the original frequency schedule"` if a patient with GCS 15 deteriorates after the initial 2-hour period; 1.9.13 states `"Urgently reassess a person with a head injury"` (by a supervising doctor) for defined neurological deterioration including a sustained 1-point GCS drop (greater weight on motor), a drop of 3 or more in E or V, or 2 or more in M.

**Certainty:** High certainty (source opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Medium rather than High).

Every factual claim about both the code and NICE NG232 is accurate, and blocking E/V/M entry in a head injury note that prints `GCS: 13/15` directly contravenes NICE NG232 1.3.3 and can obscure motor deterioration. However, in a UK ED, formal neurological observations (including E, V, M, pupils, and limb movements) are documented on the dedicated head injury / neurological observation chart alongside the nursing summary note, so rating this High (on par with conflating ReSPECT with DNACPR or downgrading hypoxia on Scale 2) slightly overstates the standalone clinical risk.

**Certainty:** High certainty on the defect; moderate certainty on downgrading from High to Medium.

### 4. Own UK ED severity

**important.** Producing a head injury record that forces a total-only GCS breaches a core UK head injury documentation standard (NICE NG232 1.3.3) and weakens handover of baseline eye, verbal, and motor responses; adding E/V/M fields and one sentence on reverting to half-hourly observations on deterioration is clinically worthwhile.

**Certainty:** High certainty.

### 5. Smallest correct wording change

1. Replace the single numeric `gcs` field (`js/templates.js:327`) with structured `E` (1–4, or untestable), `V` (1–5, or untestable), and `M` (1–6, or untestable) choices that compute and print e.g. `GCS: 13/15 (E4, V4, M5)` (or component-only if untestable) — or, as the absolute smallest text-only interim change, add a `gcsComponents` text field (`label: 'GCS components (E, V, M)'`, `hint: 'e.g. E4, V4, M5'`) printed alongside `GCS`.
2. Append one sentence to `headAdvice` (`js/templates.js:318`): `"Revert to half-hourly observations and arrange urgent medical reassessment if GCS drops or new neurological signs develop; record full observations on the neurological observation chart."`

Basis: [NICE NG232, 1.3.1–1.3.3 and 1.9.10–1.9.13](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations).

**Certainty:** High certainty.

---

## C09. Deep tissue changes can be misread as at least Category 3

Original review rating: Clinical | High

### 1. Code check

**Matches the claim.** Current lines: `js/templates.js:381–384,392–396`.

Selecting `'Deep tissue injury'` (or `'Unstageable'`) in the `damage` row triggers `categoryAdvice` (`js/templates.js:392–396`), a neutral-tone screen-only callout stating that the 2024 tool uses Categories 1 to 4 only and `"records a wound whose underlying structures cannot be seen as Category 3 at least."` before advising users to `"follow your local policy."` The callout is not copied into the EPR note (which prints `Deep tissue injury`).

**Certainty:** High certainty (verified directly in current source files).

### 2. Source check

**Source strongly supports the claim.** [NWCSP Pressure Ulcer Categorisation Tool 2024](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf) was opened directly:

- Page 7: lists only Categories 1 to 4, then explicitly addresses discoloured intact skin with texture, temperature, or pain changes that do not fit Categories 1 to 4: it must be `"clearly documented with a full description of the clinical signs."` and `"recorded as vulnerable skin so that the pressure ulcer prevention pathway"` is triggered, using standard categorisation only if the skin subsequently breaks down.
- Pages 11 to 12: the `"It is as a minimum a Category 3 pressure ulcer."` and `"recorded as a minimum category 3."` guidance applies specifically to necrotic/full-thickness ulcers (dry necrotic heel wound, occipital ulcer) where palpation and anatomy suggest possible Category 4 depth that cannot yet be confirmed until underlying structures are visible — not to intact discoloured skin (deep tissue injury) and not to every wound where deep structures are unseen (such as partial-thickness Category 2 ulcers).

**Certainty:** High certainty (source opened and verified).

### 3. Verdict

**REAL BUT OVERSTATED** (Low rather than High).

The app genuinely mischaracterises NWCSP 2024 by triggering a blanket "at least Category 3" statement when `'Deep tissue injury'` is selected and phrasing the Category 3 rule too broadly. However, rating this High substantially overstates the clinical risk: the callout is neutral, screen-only, defers to local policy, does not alter the printed note, and any resulting error is over-categorisation/miscoding rather than missed acute pressure-ulcer care.

**Certainty:** High certainty.

### 4. Own UK ED severity

**minor.** In a UK ED, misreading deep tissue injury as at least Category 3 is a wound-categorisation and incident-reporting inaccuracy rather than a plausible cause of immediate patient harm, though the wording should still be corrected to match NWCSP 2024 accurately.

**Certainty:** High certainty.

### 5. Smallest correct wording change

Replace the `categoryAdvice` text (`js/templates.js:395`) with:

> "The 2024 NWCSP categorisation tool uses Categories 1 to 4 only (not unstageable or deep tissue injury). Describe intact discoloured skin with texture, temperature or pain changes fully and record it as vulnerable skin for the prevention pathway; record a full-thickness or necrotic ulcer whose depth is obscured as at least Category 3. Follow your local policy."

Basis: [NWCSP Pressure Ulcer Categorisation Tool 2024, pp. 7–8 and 11–12](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf).

**Certainty:** High certainty.
