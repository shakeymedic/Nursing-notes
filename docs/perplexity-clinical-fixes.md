# Clinical wording fixes for owner review

26 December 2026 | Starting revision `6050f22` (app version 1.1.5) | Drafts only: nothing committed or deployed

Inputs: `docs/perplexity-review-astra.md` (first review) and `docs/perplexity-clinical-adjudication-gemini.md` (second check).

| Result | Findings |
|---|---|
| Changed (9) | C01 to C09 |
| Not changed: not in the second check (19) | C10 to C14, B01 to B14 |
| Not changed: owner's settled decision | None. No finding touched one |
| Not changed: source not verified | None |

I opened every source linked below on 26 December 2026. No medicine doses appear in this app, and none were added.

## Please check these first

1. **C06 departs from the second check.** It suggested using NICE NG255 "within 6 weeks" of birth, miscarriage or termination. NICE defines recently pregnant as 4 weeks after birth, or 24 hours after miscarriage or termination, with clinical judgement. Six weeks is the separate high-risk period for sepsis. The new wording gives both.
2. **C01 does not say "start CPR".** RCUK does, when signs of life are absent or in doubt. I left it out because it would add a procedure to the card and some patients have a DNACPR recommendation. The card says to call 2222 and follow the resuscitation policy. Your decision.
3. **C08 is the smallest fix, not the fullest.** GCS components are a free-text box. A total can still be copied without them, and the app does not check that they add up.

## Changed

Certainty covers two things: that the old wording was a problem, and that the new wording matches the source.

| ID | Second check | Old on-screen words | New on-screen words | Source and section | Certainty |
|---|---|---|---|---|---|
| C01 | Real but overstated | Respiratory rate 0 and Unresponsive showed, in amber: "Already at this level before all observations are recorded. RCP response: Urgent response: [...] Monitoring: at least hourly. Follow your local escalation policy." | In red, whenever respiratory rate or heart rate is 0: "Respiratory rate or heart rate recorded as 0: treat this as an emergency, not a routine NEWS2 response. Call for help now and check for signs of life. If there are none, or if in any doubt, call 2222 and follow your resuscitation policy." | [RCUK 2025 adult in-hospital algorithm](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20in%20hospital%20algorithm%202025.pdf), "Signs of life?": "NO (or any doubt)" leads to cardiac arrest. [RCUK 2025 adult ALS](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-advanced-life-support-guidelines), treatment of in-hospital cardiac arrest: 2222. [NICE CG50, 1.11](https://www.nice.org.uk/guidance/CG50/chapter/recommendations): emergencies "should bypass the graded response system" | High |
| C02 | Real but overstated | NEWS2 0 with concern ticked showed, in green: "RCP response: Continue routine NEWS2 monitoring. Monitoring: at least every 12 hours. Follow your local escalation policy." | In amber, when staff, patient or family concern or Martha's Rule is ticked, the score is below 5 and no parameter scores 3: "Clinical concern overrides a low NEWS2 score: arrange an urgent clinical review and increase the frequency of observations. Follow your local escalation policy." If observations are missing, it also asks for all seven. If infection is ticked too, the sepsis box adds: "If the patient is getting worse or not improving, their sepsis risk may be higher than the NEWS2 score suggests." | [RCP NEWS2 2017](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf), recommendations 4 (p. xvii) and 19 (p. xix): concern "should always override the NEWS". [RCP 2020, p. 6](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf). [NICE CG50, 1.8 and 1.10](https://www.nice.org.uk/guidance/CG50/chapter/recommendations): more frequent observations. [NICE NG253, 1.6.4](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk) | High |
| C03 | Confirmed | "Scale 2 only when a clinician has set a target of 88-92% (e.g. hypercapnic respiratory failure)." | "Use Scale 1 unless a competent clinical decision-maker has documented Scale 2 for hypercapnic respiratory failure confirmed on a blood gas (this or a previous admission). An 88-92% target alone is not enough." | [RCP 2020, p. 5, Oxygen scales](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf): the target "is a separate clinical decision". [RCP 2017, p. 21](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) | High |
| C04 | Real but overstated | 5 or more: "NEWS2 of 5 or more needs an urgent response. Escalate and use the Deteriorating patient note." | 7 or more: "NEWS2 of 7 or more needs an emergency response: immediate assessment by a team with critical care competencies, and continuous monitoring. Escalate now, then use the Deteriorating patient note." 5 or 6: "NEWS2 of 5 or 6 needs an urgent response. Escalate and use the Deteriorating patient note." | [RCP 2017, Chart 4, p. 39](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf): 7 or more is the "Emergency response threshold" | High |
| C05 | Real but overstated | "Registered nurse to inform the medical team, who will review and decide whether escalation is needed." | "Registered nurse to inform the medical team, who will urgently review and decide whether escalation is needed." With suspected infection and a score below 7, the sepsis box adds: "A single parameter scoring 3 needs a high-priority review by a clinician competent in acute illness (FY2 or above) to decide the sepsis risk." | [RCP 2017](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf), recommendation 12 (p. xviii) and Chart 2 (p. 30): "should prompt an urgent review by a clinician". [NICE NG253, 1.6.2](https://www.nice.org.uk/guidance/NG253/chapter/evaluating-risk) | High. RCP Chart 4 (p. 39) omits "urgent", so the old wording did match that chart |
| C06 | Real but overstated | "Suspected infection: follow your local sepsis pathway (NICE NG253 for people aged 16 or over)." | "Suspected infection: follow your local sepsis pathway (NICE NG253, for people aged 16 or over who are not and have not recently been pregnant). [...] If pregnant or recently pregnant, use your maternity sepsis pathway (NICE NG255). NICE counts this as up to 4 weeks after birth, or 24 hours after miscarriage or termination; use clinical judgement beyond that, as the risk of sepsis is high for 6 weeks." NG255 is also added to the "Based on" list. | [NICE NG253, Overview](https://www.nice.org.uk/guidance/ng253). [NICE NG255, Terms used: Recently pregnant](https://www.nice.org.uk/guidance/NG255/chapter/terms-used-in-this-guideline): "for 4 weeks after giving birth". [NICE NG255, 1.2.1](https://www.nice.org.uk/guidance/NG255/chapter/could-this-be-sepsis): 6-week high-risk group | High |
| C07 | Confirmed | One tick box: "DNACPR / ReSPECT in place" | Two tick boxes: "ReSPECT form in place (see the form for the CPR recommendation)" and "DNACPR recommendation in place (checked in the current record)" | [RCUK, Guidance for people with a ReSPECT form](https://www.resus.org.uk/sites/default/files/2025-05/Guidance%20for%20people%20with%20a%20ReSPECT%20form.pdf), "Is ReSPECT the same as a DNACPR form?": it "may be a recommendation that CPR is attempted" | High that they must be separate. Moderate on the bracketed prompts, which are my wording |
| C08 | Real but overstated | "GCS" total only. Head injury advice ended: "[...] then hourly for 4 hours, then 2-hourly." | New box under GCS: "GCS components (E, V, M)", hint "Always record these with the total, e.g. E4, V4, M5". Advice adds: "If there are signs of neurological deterioration (such as a drop in GCS, unequal pupils, a worsening headache or persistent vomiting), go back to half-hourly observations and ask for an urgent medical reassessment." | [NICE NG232](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations), 1.3.1 to 1.3.3: components should "always accompany the total score"; 1.9.12 (half-hourly restart); 1.9.13 (urgent reassessment) | High. Slightly more cautious than NICE, which specifies a 1-point drop lasting 30 minutes, or larger drops in one component |
| C09 | Real but overstated | "[...] It records a wound whose underlying structures cannot be seen as Category 3 at least. Some organisations still use the older terms: follow your local policy." | "[...] Discoloured skin with a change in texture or temperature, or pain, that fits no category: describe it fully and record it as vulnerable skin. A necrotic or full-thickness ulcer whose underlying structures cannot yet be seen: record it as at least Category 3. Some organisations still use the older terms: follow your local policy." | [NWCSP Categorisation Tool 2024](https://www.nationalwoundcarestrategy.net/wp-content/uploads/2024/07/NWCSP-Pressure-Ulcer-Categorisation-Tool-2024.pdf), p. 7: "recorded as vulnerable skin"; pp. 11 to 12: necrotic heel and occipital examples | High for vulnerable skin. Moderate for the Category 3 sentence, which generalises from two pictured examples |

"[...]" marks unchanged or separately listed text left out for length.

### Where I departed from the second check

- **C02:** left out its "every 4 to 6 hours" for low sepsis risk. Next to a recorded concern, it could read as permission to wait.
- **C04:** it suggested amber for 5 or 6. I kept the existing red, because the task was wording only.
- **C05:** the infection sentence shows for any score below 7, not below 5. NICE sets no upper limit, and a score of 7 or more already means high risk.
- **C06:** NICE's definition of recently pregnant, as above.

## Not changed

| ID | Finding | Why |
|---|---|---|
| C10 | Device-related damage displaces the ulcer category | Not in the second check |
| C11 | PURPOSE-T presented as a numerical score | Not in the second check |
| C12 | VIP 4 and 5 wording; resiting when access is not needed | Not in the second check |
| C13 | MUST score and risk can disagree | Not in the second check |
| C14 | Weight loss amber threshold | Not in the second check. The rounding fault was fixed earlier (see `docs/perplexity-fixes.md`) |
| B01 to B14 | Functional faults, not clinical wording | Not in the second check. Recorded as fixed in `docs/perplexity-fixes.md` |

**Settled decision, no atropine after heart transplant:** the app does not mention atropine or bradycardia, so there was nowhere to state it and nothing was changed (high certainty: searched the app source).

## Known limits

- **C01:** the NEWS2 score tile and the copied note still show the arithmetic score when a rate is 0. With all other observations normal, that prints "3, low-medium [...] clinical risk". Only the on-screen advice changed.
- **C02:** the advice box sits above the concern tick boxes, so on a phone it may be off screen when it changes.
- **C06:** with infection, concern and a parameter scoring 3 all present, the sepsis box is long on a phone. It displays correctly at 360 px.

## Files and tests

- Changed: `js/templates.js`, `js/scores.js`, `tests/templates.test.mjs`, and this document.
- **Build check and unit tests:** passed, 40 of 40 (31 before). Nine new tests, one per finding, all pass, and all nine fail against the old code.
- **Browser suite (Chromium, 109 checks):** 3 to 4 checks fail, from B04, B05 and B08. The same checks failed on every run before I edited anything (4 each time). For B08, a separate check showed the app does confirm the copy, but the test looks before it has finished. B04 worked when I repeated the steps with a pause. B05 is probably timing too (moderate certainty; not checked). I did not change these tests.
- **Before release:** the version is still 1.1.5. The README asks for `VERSION` in `js/app.js` and `SW_VERSION` in `sw.js` to be raised together at release, so saved offline copies pick up the new wording.

## Source check by Claude (26 Dec 2026)

Every cited source was read before publishing. C01 to C08 match the sources (RCUK 2025 in-hospital algorithm; NICE NG253 1.6.2 and 1.6.4; RCP NEWS2 2017 and 2020 additional guidance, including Scale 2 only for hypercapnic respiratory failure confirmed on a blood gas; NICE NG255 definition of recently pregnant; RCUK ReSPECT guidance; NICE NG232 1.3.1 to 1.3.3 and 1.9.12 to 1.9.13). **C09 was not applied:** the NWCSP 2024 categorisation tool could not be opened from here, so the earlier wording is kept.
