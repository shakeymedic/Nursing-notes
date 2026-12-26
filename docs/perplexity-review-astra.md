# EM Evidence Nursing Notes: clinical and functional review

26 December 2026 | Version 1.1.4 | Revision `c794587` | 11 templates

| ID | Finding | Type | Severity | Confidence |
|---|---|---|---|---|
| C01 | No breathing and unresponsive still gives an hourly monitoring prompt | Clinical | Critical | High |
| C02 | Explicit clinical concern leaves routine 12-hourly advice in place | Clinical | High | High |
| C03 | An oxygen target is mistaken for permission to use Scale 2 | Clinical | High | High |
| C04 | First contact gives the same response for NEWS2 5 and 7 | Clinical | High | High |
| C05 | A single red parameter lacks an urgent review instruction | Clinical | High | High |
| C06 | Adult sepsis signpost misses recent pregnancy | Clinical | High | High |
| C07 | Handover conflates a ReSPECT plan with a DNACPR recommendation | Clinical | High | High |
| C08 | Post-fall head injury record omits GCS components | Clinical | High | High |
| C09 | Deep tissue changes can be misread as at least Category 3 | Clinical | High | High |
| C10 | Device-related damage displaces the ulcer category | Clinical | Medium | High |
| C11 | PURPOSE-T is presented as a numerical score | Clinical | Low | High |
| C12 | VIP 4 and 5 omit extent; resiting advised even when access is no longer needed | Clinical | Medium | High |
| C13 | MUST score and risk can directly disagree | Clinical | Medium | High |
| C14 | Rounded weight loss drives an unsupported amber threshold | Clinical | Medium | High |
| B01 | Invalid observations score normally or silently disappear | Bug | High | High |
| B02 | Displayed skin findings are missing from the copied note | Bug | High | High |
| B03 | Mutually exclusive findings can be copied together | Bug | High | High |
| B04 | Retrospective device duration uses today's date | Bug | High | High |
| B05 | Back and Skip to content discard the draft | Bug | High | High |
| B06 | Identifier warning can be off-screen when copying on a phone | Bug | High | High |
| B07 | Flagged role text persists across Clear and reload | Bug | High | High |
| B08 | Copy confirmation survives edits to the note | Bug | Medium | High |
| B09 | Clearing the care time permits an undated note | Bug | Medium | High |
| B10 | A server error defeats a working offline copy | Bug | Medium | High |
| B11 | Service worker deletes unrelated caches on the origin | Bug | Medium | High |
| B12 | Section shortcuts scroll without moving keyboard focus | Bug | Medium | High |
| B13 | Radio controls do not support arrow-key selection | Bug | Medium | High |
| B14 | Light-theme keyboard focus is hard to distinguish | Bug | Medium | High |

**Priority:** Fix the emergency and clinical-concern prompts before relying on the escalation wording. The NEWS2 arithmetic matched the chart for valid inputs; the main risks are what the app accepts, what it advises and what reaches the record.

Severity reflects the plausible consequence if a learner follows the prompt or copies the note without noticing the defect, not evidence of actual harm. High confidence means the behaviour was reproduced or directly traced and, for clinical findings, the cited guidance addresses that point. The judgement about likelihood in practice is less certain. All examples are synthetic. Line numbers refer to the revision above.

## Clinical findings

### C01. No breathing and unresponsive still gives an hourly monitoring prompt

**Clinical | Critical | High confidence** · `js/templates.js:161,170–172,195–201`; `js/scores.js:91–101`

**Problem:** Enter respiratory rate 0 and Unresponsive, leaving the other observations blank. The app shows amber “≥6”, urgent medical review and “at least hourly”. This is the correct partial sum but the wrong primary instruction for possible arrest. A clinical emergency bypasses graded NEWS2 escalation. The [RCUK 2025 adult in-hospital algorithm, p. 1](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20in%20hospital%20algorithm%202025.pdf) calls for immediate help and assessment of signs of life, with the arrest pathway if absent or in doubt; see also [NICE CG50, 1.11](https://www.nice.org.uk/guidance/CG50/chapter/recommendations).

**Suggested fix:** Interrupt routine score advice for apparent absent breathing or circulation. Prompt immediate help, assessment and the local emergency/arrest pathway, not completion of the form. Do not infer arrest or a CPR decision from one typed number. Preserve the observations for retrospective documentation.

### C02. Explicit clinical concern leaves routine 12-hourly advice in place

**Clinical | High | High confidence** · `js/templates.js:195–201,217–225`; `js/scores.js:112–116`

**Problem:** With NEWS2 0, tick “I am worried even though the score is low”. The green advice remains “Continue routine NEWS2 monitoring” at least every 12 hours. Adding suspected infection only appends a generic signpost. The introductory caveat does not change the actionable message. [RCUK 2025 ALS, prevention of in-hospital arrest](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines), [NICE CG50, 1.8](https://www.nice.org.uk/guidance/CG50/chapter/recommendations) and [RCP additional guidance, p. 6](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) support escalation on concern alone. With suspected infection, zero plus clinical concern can be low rather than very low risk, with 4–6-hourly reassessment for low risk, not routine 12-hourly monitoring ([NICE NG253, low risk](https://www.nice.org.uk/guidance/NG253/chapter/managing-suspected-sepsis); [1.6.3–1.6.6](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk)).

**Suggested fix:** Keep the numerical score, but put urgent clinical review above routine frequencies when concern is recorded. If infection is suspected, direct the user to reassess sepsis risk and follow the applicable pathway. Do not mechanically assign a sepsis risk from ticks alone.

### C03. An oxygen target is mistaken for permission to use Scale 2

**Clinical | High | High confidence** · `js/templates.js:45–49,162–165`; `js/scores.js:23–33`

**Problem:** The only selection criterion shown is a clinician-set 88–92% target, with hypercapnic respiratory failure merely an example. At SpO₂ 90% on air, otherwise normal, switching scales changes NEWS2 from 3 with a red parameter to 0. The [RCP implementation guidance, p. 5, oxygen scales](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) explicitly separates prescribing an oxygen target from choosing Scale 2. It requires confirmed hypercapnic respiratory failure on current or previous blood gas analysis and a competent clinician's documented decision.

**Suggested fix:** Make Scale 1 the visible default. Explain and require confirmation of the documented Scale 2 decision and qualifying history before switching. Retain the selected scale in the note.

### C04. First contact gives the same response for NEWS2 5 and 7

**Clinical | High | High confidence** · `js/templates.js:83–85`; compare `js/scores.js:91–101`

**Problem:** Enter 7 in First contact. The prompt says “urgent response” and directs the user to another template. The Deteriorating patient template correctly distinguishes emergency response at 7 or more from urgent review at 5–6. See [RCP NEWS2, charts 2 and 4](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) and [additional guidance, p. 4](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf).

**Suggested fix:** Share the response logic. Show immediate emergency escalation at 7 or more before suggesting any further documentation. A total of 3–4 alone cannot identify a single red parameter: prompt the user to check the chart rather than guessing.

### C05. A single red parameter lacks an urgent review instruction

**Clinical | High | High confidence** · `js/scores.js:102–106`; `js/templates.js:195–201,222–223`

**Problem:** Respiratory rate 25 with otherwise normal observations gives 3. The text says the team “will review” with hourly monitoring, without saying the review is urgent. Suspected infection adds no priority or competency requirement. The [RCP NEWS2 report, single red score](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) specifies urgent assessment. [NICE NG253, 1.6.2](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk) calls for high-priority review by a clinician competent in acute illness, FY2 or above, to decide risk when infection is suspected or confirmed.

**Suggested fix:** State urgency separately from observation frequency. For suspected infection, add the high-priority review requirement without automatically labelling every isolated 3 as high-risk sepsis.

### C06. Adult sepsis signpost misses recent pregnancy

**Clinical | High | High confidence** · `js/templates.js:25,156,222–223`

**Problem:** “NICE NG253 for people aged 16 or over” omits pregnancy and recent pregnancy. The separate NEWS2 introduction mentions pregnancy, but not the post-pregnancy period. [NG253, scope](https://www.nice.org.uk/guidance/ng253) excludes both. [NICE NG255, Could this be sepsis?](https://www.nice.org.uk/guidance/NG255/chapter/could-this-be-sepsis) includes birth, miscarriage or termination in the preceding six weeks.

**Suggested fix:** Put the exclusions and NG255 maternity pathway alongside the infection prompt and its source. Keep this distinction specific to sepsis assessment.

### C07. Handover conflates a ReSPECT plan with a DNACPR recommendation

**Clinical | High | High confidence** · `js/templates.js:747–750`; `js/note.js:30–31`

**Problem:** Selecting the only relevant handover option copies “DNACPR / ReSPECT in place”. A person with a ReSPECT recommendation to attempt CPR gets the same text as someone with a DNACPR recommendation. [RCUK, “Is ReSPECT the same as a DNACPR form?”](https://www.resus.org.uk/sites/default/files/2025-05/Guidance%20for%20people%20with%20a%20ReSPECT%20form.pdf) explicitly distinguishes the two.

**Suggested fix:** Record plan presence and the verified CPR recommendation separately, including “not checked”. Refer to the current original plan. Never infer a decision from the existence of a form.

### C08. Post-fall head injury record omits GCS components

**Clinical | High | High confidence** · `js/templates.js:303–317`; `js/note.js:46–47`

**Problem:** Head injury plus GCS 13 produces only “GCS: 13/15”. No structured field captures eye, verbal or motor responses. [NICE NG232, 1.3.1–1.3.3](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations) requires the components to accompany the total in every record and communication. The displayed initial observation intervals are correct, but the prompt stops at two-hourly and omits the restart rule for deterioration after the first two hours ([1.9.10–1.9.13](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations)).

**Suggested fix:** Capture E, V and M, support untestable components and only total a valid set. Print the components with the total. Add the deterioration exception, urgent reassessment and a pointer to the full neuro-observation chart, not just a “started” tick.

### C09. Deep tissue changes can be misread as at least Category 3

**Clinical | High | High confidence** · `js/templates.js:367–381`

**Problem:** Selecting “Deep tissue injury” alone triggers “a wound whose underlying structures cannot be seen” is at least Category 3. This generalises a particular necrotic wound example. Lack of visible deep structures alone does not establish full-thickness loss. The [NWCSP categorisation tool, pp. 7–8 and 11–12](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf) distinguishes full-thickness loss, directly palpable structures and skin changes not fitting a category. It directs the latter to description and the vulnerable-skin prevention pathway.

**Suggested fix:** Remove the blanket conversion. Separate intact discolouration from an obscured wound, describe depth, texture, temperature and pain, and seek local specialist advice where uncertain. Keep the national examples in context.

### C10. Device-related damage displaces the ulcer category

**Clinical | Medium | High confidence** · `js/templates.js:364–376`

**Problem:** One “Finding” drop-down makes “Device-related” an alternative to Categories 1–4. A mask-related Category 2 ulcer cannot be recorded as both using the structured options. There is no explicit mucosal exception. The [NWCSP tool, p. 6](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf) advises categorising device-related skin ulcers where possible, recording device and cause, but not categorising mucosal ulcers.

**Suggested fix:** Make device association, device/cause, tissue type and category separate fields. Suppress category for mucosal pressure ulcers.

### C11. PURPOSE-T is presented as a numerical score

**Clinical | Low | High confidence** · `js/templates.js:345,350–351`

**Problem:** The introduction asks for a risk score from PURPOSE-T and the field still says “Score and risk category”. The [University of Leeds PURPOSE-T manual, Summary and Step 3](https://ctru.leeds.ac.uk/wp-content/uploads/2019/01/PURPOSE-T-version-2-User-Manual-V2.pdf) uses a colour profile and decision pathway rather than a score. Free text permits a correct response despite the wording.

**Suggested fix:** Ask for the assessed pathway when PURPOSE-T is chosen. Keep score prompts for numerical tools.

### C12. VIP 4 and 5 omit extent; resiting advised even when access is no longer needed

**Clinical | Medium | High confidence** · `js/scores.js:167–174`; `js/templates.js:618,637–648,656–659`

**Problem:** Both upper grades omit that the signs are extensive. Selecting 5 and “No - removed, tip intact” still suggests “Start treatment and resite cannula”. The [current IVTEAM VIP guide, grades 0–5](https://ivteam.com/vip-score/) specifies extent, removal from 2 and urgent treatment at 5. The [Jackson scorecard, p. 1](https://multimedia.3m.com/mws/media/2300670O/vip-scorecard.pdf) uses “resite” but retains the extent criterion. [NICE QS61, statement 5](https://www.nice.org.uk/guidance/qs61/chapter/quality-statement-5-vascular-access-devices) supports removal when no longer needed and inspection at least every shift.

**Suggested fix:** Restore extent in both the options and note. Distinguish removal from replacement if access remains indicated. Make urgent escalation explicit at 5 and state the minimum inspection frequency alongside local policy.

### C13. MUST score and risk can directly disagree

**Clinical | Medium | High confidence** · `js/templates.js:474–477`

**Problem:** Enter 3 and select Low. Both are copied and the advice defers to the selected category. [BAPEN MUST, Step 4](https://www.bapen.org.uk/pdfs/must/must-full.pdf) maps 0 to low, 1 to medium and 2 or more to high. This is a transcription conflict, not a failure to calculate MUST.

**Suggested fix:** Ask the user to reconcile incompatible entries against their original form before copying. Retain category-only entry for subjective assessment and do not recreate the screening tool.

### C14. Rounded weight loss drives an unsupported amber threshold

**Clinical | Medium | High confidence** · `js/scores.js:131–138`; `js/templates.js:457–465`

**Problem:** 101 kg to 96 kg is 4.9505% loss, displayed as 5% and flagged amber even with “2 years ago” entered. 250 kg to 249.9 kg is labelled “No change”. [BAPEN MUST, Step 2](https://www.bapen.org.uk/pdfs/must/must-full.pdf) uses unplanned loss over 3–6 months; the [BAPEN calculator](https://www.bapen.org.uk/must-and-self-screening/must-calculator/) explicitly distinguishes planned loss. This is a misleading cue, not an automatically assigned MUST score.

**Suggested fix:** Compare before rounding. Show a small non-zero change as such. Prefer neutral arithmetic unless the time window and intention are established.

## Functional findings

### B01. Invalid observations score normally or silently disappear

**Bug | High | High confidence** · `js/app.js:315–327,380–383,450–459`; `js/templates.js:161–175,312–316`; `js/scores.js:3,67–78`

**Problem:** The renderer uses text inputs and ignores minimum, maximum and step. SpO₂ 198%, RR 16, air, systolic BP 120, HR 80, Alert and 37°C produced complete NEWS2 0, low risk. GCS 17 printed as 17/15. Conversely, typing “6/10” in Pain and “twenty” in RR left both visible but absent from the clipboard when another answer was present.

**Suggested fix:** Keep raw and validated values separate. Validate finite decimal syntax, precision and hard limits before scoring or copying. Show an accessible error on the offending control. Distinguish impossible values from credible clinical extremes requiring confirmation; do not silently discard, clamp or normalise them.

### B02. Displayed skin findings are missing from the copied note

**Bug | High | High confidence** · `js/app.js:331–349`; `js/templates.js:364–371`; `js/note.js:32–37`; `styles.css:291–293`

**Problem:** Add an area. Site and Finding display “Back of head” and “Blanching redness”, but the stored row is empty until each select changes. Typing “2 cm” alone produced only “* 2 cm”. Changing just the finding to Category 2 still omitted the site. At 320 px the selects were only 87 px internally, making verification harder.

**Suggested fix:** Start both selects with an explicit empty option, never a presumed clinical finding. Flag incomplete rows before copy and use one full-width column on narrow screens. Test leaving the first real choice selected.

### B03. Mutually exclusive findings can be copied together

**Bug | High | High confidence** · `js/app.js:266–281`; `js/templates.js:293–296,363–371,492–496,707–709`; `js/note.js:30–37`

**Problem:** The post-fall note printed “None seen; Head injury”. In Skin check, “Tick all” under intact skin followed by Sacrum, Category 2 copied the sacrum as both intact and injured. “None” is likewise an ordinary independent checkbox for eating and catheter problems.

**Suggested fix:** Make negative options exclusive. Check intact versus damaged sites, accounting for laterality, and ask for clarification rather than deleting clinical observations. Apply the same rules after bulk selection.

### B04. Retrospective device duration uses today's date

**Bug | High | High confidence** · `js/app.js:138–155,386–388`; `js/templates.js:626–631,681–686`; `js/scores.js:144–150`

**Problem:** Cannula inserted 3 January 2025, care recorded for 5 January 2025, written in retrospect on 26 December 2026: the note said 722 days, not 2. Both cannula and catheter calculations use the current clock rather than the selected care date. The calendar-day helper itself works.

**Suggested fix:** Pass the local calendar date of care into both computations. Recalculate when it changes and flag insertion after care instead of printing an inconsistent chronology.

### B05. Back and Skip to content discard the draft

**Bug | High | High confidence** · `index.html:17`; `js/app.js:133–142,221,492–507`

**Problem:** The skip link changes the fragment to `#main`. The router treats this as home and clears state. Back returned an empty RR field. Browser Back then Forward also lost a completed skin row. Same-document navigation does not run the unload guard. This affects keyboard users and phone Back navigation.

**Suggested fix:** Focus main without changing the template route. Protect every dirty route transition, including history and All notes, with a cancellable discard action. Retain drafts in memory only.

### B06. Identifier warning can be off-screen when copying on a phone

**Bug | High | High confidence** · `js/app.js:202–203,232–235,439–442,450–470`; `js/note.js:81–90`

**Problem:** In the 320 × 640 touch test, a synthetic DOB marker triggered the warning, but its top was about 2,732 px down the viewport when the sticky Copy note button successfully copied the flagged text. Conversely, hiding an allergy detail left its warning active when that detail no longer printed.

**Suggested fix:** Check only content that will be copied. Surface an active warning at both copy actions and move focus to it before clipboard access. Provide a way to correct the text and handle false positives explicitly.

### B07. Flagged role text persists across Clear and reload

**Bug | High | High confidence** · `js/app.js:17–20,139,161–164,439–442,477–486`; `privacy.html:27,38–41`

**Problem:** The unrestricted role field writes each keystroke to local storage before the identifier check. A synthetic flagged marker was still in the field and storage after Clear and appeared under “Recorded by” on an offline reload. The detailed preferences notice mentions the saved role, but the summary says everything typed disappears. This is local persistence, not evidence of transmission.

**Suggested fix:** Keep arbitrary text in memory. Persist only an explicitly chosen non-identifying role, offer a visible forget action and reconcile the summary with the behaviour. Do not rely solely on pattern matching.

### B08. Copy confirmation survives edits to the note

**Bug | Medium | High confidence** · `js/app.js:431–443,450–474`

**Problem:** Copy a nutrition note at 101 kg and change it to 96 kg. The preview showed 96 kg and the clipboard still contained 101 kg, but the status still said “Copied. Paste it into the record...”. Only the button label has a timeout.

**Suggested fix:** Associate success with a particular note revision. On any change to the rendered text, replace the status with “Changed since copy” and reset both buttons. Ignore late clipboard completions for a superseded revision.

### B09. Clearing the care time permits an undated note

**Bug | Medium | High confidence** · `js/app.js:90–94,149–155,450–459`; `js/note.js:53–55`

**Problem:** Clearing Time of care and entering a situation allowed copying with no date or time, despite “Time of care on every note”. This also removes the reference point for a retrospective account.

**Suggested fix:** Require a valid care time or explicitly support a marked unknown time. Do not silently replace a missing retrospective time with now.

### B10. A server error defeats a working offline copy

**Bug | Medium | High confidence** · `sw.js:49–63`

**Problem:** After successful installation, returning HTTP 503 locally for `js/app.js` left zero template cards on reload, although the cached script returned 200. A 503 resolves the fetch promise, so the catch-only fallback never runs. Fully offline reloads worked.

**Suggested fix:** For known same-origin app-shell assets, fall back to a matching good cached response on transient 5xx errors as well as timeouts/network failures. Do not mask arbitrary failed requests or cache error pages.

### B11. Service worker deletes unrelated caches on the origin

**Bug | Medium | High confidence** · `sw.js:3,33–38`

**Problem:** An isolated localhost browser context had a synthetic unrelated cache before installation. Only `nn-v1.1.4` remained after activation. The worker deletes every other cache name, not just older Nursing Notes versions. Impact depends on sharing the origin; no live cache was touched.

**Suggested fix:** Namespace the app's caches by app and scope and delete only previous versions it owns. Test activation with a sentinel cache owned by another app.

### B12. Section shortcuts scroll without moving keyboard focus

**Bug | Medium | High confidence** · `js/app.js:176–179,214–218,232–234`

**Problem:** Activating the Cannula “VIP score” shortcut with Enter scrolled the page, but Tab moved to the next navigation link, “Care”, not the VIP controls. The default anchor behaviour is cancelled. Preview also uses scrolling alone.

**Suggested fix:** Programmatically focus the target legend, fieldset or preview heading with `tabindex="-1"`, then scroll as needed. Respect reduced motion and keep the template fragment intact.

### B13. Radio controls do not support arrow-key selection

**Bug | Medium | High confidence** · `js/app.js:188–200,285–299`

**Problem:** With Left selected in Cannula side, Right Arrow left focus and selection on Left. Every option is a tabbable button with a radio role and a click handler. This also affects the layout selector. Tab and Space remain possible, but the announced interaction differs from the [W3C radio-group keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/).

**Suggested fix:** Use native grouped radios and an explicit clear option, or implement roving focus, arrow navigation, selection and a single tab stop per group.

### B14. Light-theme keyboard focus is hard to distinguish

**Bug | Medium | High confidence** · `styles.css:12,35,89,198,249–256`

**Problem:** Keyboard focus on a choice produced a 3 px gold outline (#ffbf47) on white, calculated contrast 1.64:1. The same colour is used on checkbox tiles. This is below the 3:1 minimum for the author-supplied focus indicator against its surroundings ([WCAG 2.2, 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)).

**Suggested fix:** Add a dark contrasting outer ring or a theme-specific focus colour. Check selected and unselected controls on each surface.

## Verification and clinical coverage

- **Local tests, high confidence:** The smoke check passed for 17 precache entries and matching versions. All 22 Node tests passed. The existing Chromium suite initially passed 63 of 66 checks: the three console assertions failed when the external logo was blocked. With only that image intercepted and supplied from a local icon, all 66 passed at 320 × 640, 360 × 740 and 1280 × 860. The test files were unchanged. No live app or external logo request was needed.
- **Offline and mobile, high confidence for the configurations tested:** In a fresh local Chromium context with touch and mobile layout, all 11 templates reloaded offline at 320 × 640 with a 320 px document width. Offline note copying, BMI calculation and the privacy page worked. This does not establish physical Android behaviour. A separate controlled 503 test failed as described in B10.
- **NEWS2, high confidence:** Compared 957 values against [RCP chart 1 and the response charts](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf): RR 0–80, SpO₂ 50–100 on Scale 1 and Scale 2 on air and oxygen, systolic BP 30–300, pulse 0–250, temperature 25.0–45.0 in tenths. All matched. All five ACVPU states on air and oxygen matched; a maximum total of 20 was reproduced. Checked the 16+ and pregnancy caveat, missing-parameter display, trend, red trigger, 0, 1–4, 5–6 and ≥7 bands and monitoring minima against the [RCP clarifications, pp. 2–7](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf). Continuous monitoring at ≥7 is not itself an error.
- **Admission and deterioration, high confidence:** Structured handover and the hospital arrest number 2222 agree with [RCUK ALS 2025](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines). Checked the family review prompt against [NHS England Martha's Rule](https://www.england.nhs.uk/patient-safety/marthas-rule/), confusion against [NICE CG103](https://www.nice.org.uk/guidance/CG103/chapter/recommendations), and the 0–10 pain scale against [RCEM adult acute pain guidance](https://rcem.ac.uk/wp-content/uploads/2024/10/Management_of_Acute_Pain_in_Adults_2024_v1.pdf). Nasal cannulae at 2 L/min is a documentation example compatible with [BTS oxygen guidance](https://www.brit-thoracic.org.uk/document-library/guidelines/emergency-oxygen/bts-guideline-for-oxygen-use-in-healthcare-and-emergency-settings-summary-of-recommendations/), not a prescribed rate. No medicine doses, dose conversions or treatment calculators were present.
- **Falls and post-fall care, high confidence:** Checked the no-prediction-score recommendation, individual risks and interventions against [NICE NG249, 1.1–1.3](https://www.nice.org.uk/guidance/ng249/chapter/Recommendations), standing BP example against [NG136, 1.1.5–1.1.6](https://www.nice.org.uk/guidance/ng136/chapter/Recommendations), rail assessment against [MHRA guidance](https://www.gov.uk/guidance/bed-rails-management-and-safe-use) and pre-move checks and unwitnessed falls against [QS86 statement 4](https://www.nice.org.uk/guidance/QS86/chapter/Quality-statement-4-Checks-for-injury-after-an-inpatient-fall). GCS range 3–15, aspirin monotherapy exception and initial neurological observation intervals match [NG232, definitions, 1.5.13 and 1.9.11](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations). The aspirin exception is not a general exemption from assessment.
- **Skin, high confidence for national advice; moderate for local examples:** Checked categorisation and skin tone against the [NWCSP tool](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf), pressure relief and skin review against [NICE CG179, 1.1](https://www.nice.org.uk/Guidance/CG179/chapter/recommendations). Two-hourly turns are an example, not a national default; the 30° tilt is a documented [NHS positioning technique, appendix 16](https://www.bcpft.nhs.uk/about-us/our-policies-and-procedures/p/1070-pressure-ulcers-prevention-and-management/file). The Category 2 reporting prompt defers to local policy; [NHS England reporting guidance](https://www.england.nhs.uk/long-read/policy-guidance-on-recordi) distinguishes where the injury arose and actual harm from category alone.
- **Nutrition, high confidence:** Checked BMI in kg/m², percentage change relative to previous weight, the 0–6 MUST range, risk bands and acute illness with no intake or likely no intake for more than five days against [BAPEN MUST](https://www.bapen.org.uk/pdfs/must/must-full.pdf) and the [calculator](https://www.bapen.org.uk/must-and-self-screening/must-calculator/). Checked screening and swallowing referral against [NICE CG32, 1.2 and 1.6](https://www.nice.org.uk/guidance/CG32/chapter/recommendations), and Level 5 minced and moist and Level 1 slightly thick against [NHS Highland's IDDSI tables](https://www.nhshighland.scot.nhs.uk/media/04lfjn0n/swallowing-matters.pdf).
- **Devices, high confidence for the specified checks; moderate for local indications:** Reviewed all VIP grades and actions against [IVTEAM](https://ivteam.com/vip-score/) and all six gauge/colour pairs, 24G yellow to 14G orange, against [Royal Devon's cannula size table](https://www.royaldevon.nhs.uk/media/5nldo1qa/venous-access-device-policy-v9-2026_redacted.pdf). Checked catheter need, closed drainage, bag position, hygiene and removal against [NICE QS61 statement 4](https://www.nice.org.uk/guidance/qs61/chapter/quality-statement-4-urinary-catheters) and [CG139, 1.2](https://www.nice.org.uk/guidance/cg139/chapter/recommendations). Daily short-term review, example indications and 12 Ch are supported by [Wolverhampton policy](https://www.royalwolverhampton.nhs.uk/repo/about-us/documents/policies/IP_20_PUBLIC_Policy_Printable_Version.pdf), [Royal Cornwall, 6.3](https://doclibrary-rcht.cornwall.nhs.uk/DocumentsLibrary/RoyalCornwallHospitalsTrust/Clinical/CorporateClinical/AdultUrinaryCatheterisationPolicy.pdf) and [Cornwall catheter guidance](https://docs.cios.icb.nhs.uk/DocumentsLibrary/NHSCornwallAndIslesOfScilly/Services/InfectionControl/UrinaryCatheterisationInAdults.pdf). A size example is not a patient-specific recommendation.
- **Communication and documentation, high confidence for scope:** Compared retrospective documentation, timing, refusal and record accuracy with the [NMC Code, sections 4 and 10](https://www.nmc.org.uk/standards/code/read-the-code-online/) and decision-specific capacity with [NICE NG108](https://www.nice.org.uk/guidance/NG108/chapter/recommendations). Recording options, free-text examples and technical input limits were not treated as instructions to perform every listed action.

## Areas not checked

- Physical Android hardware, Android keyboards, TalkBack, other screen readers, iOS, non-Chromium browsers, installed-app lifecycle, embedded use, network timeouts, real storage eviction and a full WCAG audit.
- Production hosting, external logo availability, real EPR paste behaviour, real patient records, live clinical workflows and local escalation, tissue viability, incident-reporting or device policies. No conclusion on the availability of every embedded reference link.
- Independent clinical sign-off, legal or regulatory compliance, proprietary assessment forms and scores not implemented here. No restricted BNF, BNFc or TOXBASE content was accessed. No drug, poisoning or diabetes treatment regimen was present to compare with those references or JBDS.
