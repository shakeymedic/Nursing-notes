# Fixes from the Perplexity review

26 December 2026 | Starting revision `92bd0e9` | App version 1.1.4 to 1.1.5 | Nothing committed or deployed

Source: `docs/perplexity-review-astra.md` (28 findings). There is no `perplexity-security-*.md` file in this repository, so there were no security findings to work through.

| Result | Count | Findings |
|---|---|---|
| Fixed | 14 | B01 to B14 |
| Part fixed, rest needs owner decision | 1 | C14 |
| Needs owner decision | 13 | C01 to C13 |
| Not real | 0 | None |

**Most urgent for the owner:** C01, then C02 to C05. These are still live in the app and affect escalation advice.

There are no database security rules in this project, so nothing needs publishing separately. The fixes reach users only when this version is deployed.

## Fixed

Every fault was confirmed in the code first. Confidence that each was real and is now fixed in desktop Chromium: high. "Unit" means `tests/scores.test.mjs` or `tests/templates.test.mjs`; "browser" means the check with the same ID in `tests/e2e.mjs`.

| ID | What changed | Files | Tests |
|---|---|---|---|
| B01 | Words, symbols, impossible values and decimals in whole-number boxes are refused, with a message on the box, and stop the copy. Extreme but possible values (for example SpO2 45% or heart rate 260) are still scored and copied, with "Unusual value: please check it." | `js/note.js`, `js/app.js`, `js/templates.js`, `styles.css` | Unit, browser |
| B02 | Site and finding start as "Choose…". A part-filled area stops the copy. One column on small phones. | `js/templates.js`, `js/note.js`, `js/app.js`, `styles.css` | Unit, browser |
| B03 | Ticking a finding clears "None". Ticking "None" over a finding removes nothing, but shows an error and stops the copy. A site marked both intact and damaged also stops the copy. | `js/templates.js`, `js/note.js`, `js/app.js` | Unit, browser |
| B04 | Cannula and catheter days run to the time of care, not today. Insertion after care stops the copy. | `js/app.js`, `js/scores.js`, `js/templates.js`, `js/note.js` | Unit, browser |
| B05 | "Skip to content" keeps the note. Back, Forward and links ask before discarding an unfinished note. | `js/app.js`, `styles.css` | Browser |
| B06 | Copying flagged text first brings the warning on screen, with "Go to the text" and "No patient details: copy". Hidden text is no longer checked. | `js/app.js`, `js/note.js`, `styles.css` | Unit, browser |
| B07 | The role is saved only if "Remember my role on this device" is ticked; unticking forgets it. Text that looks like an identifier cannot be saved, and any saved by an older version is removed. Privacy notice updated to match. | `js/app.js`, `privacy.html` | Browser |
| B08 | Any edit after copying shows "Changed since copy". A late copy of an older version is not confirmed. | `js/app.js`, `styles.css` | Browser |
| B09 | A note cannot be copied without a time of care. | `js/note.js`, `js/app.js` | Unit, browser |
| B10 | If the host returns a 5xx error for one of the app's own files, the saved copy is used. Other failures are not hidden. | `sw.js` | Browser |
| B11 | Only this app's old caches are deleted. | `sw.js` | Browser |
| B12 | Section shortcuts and Preview move keyboard focus as well as the page, and respect reduced motion. | `js/app.js` | Browser |
| B13 | Arrow keys choose options, with one Tab stop per group. Tapping a chosen option again still clears it. | `js/app.js` | Browser |
| B14 | Light-theme focus ring is now dark blue: 8.7:1 on white, was 1.6:1. Single tick boxes had no visible ring in either theme; they do now. | `styles.css` | Browser |
| C14 (part) | Weight loss is compared with the existing 5% level before rounding, so 4.95% is no longer amber. A very small change shows as "Less than 0.1%", not "No change". The 5% level is unchanged. | `js/scores.js`, `js/templates.js` | Unit |

The version was raised to 1.1.5 in `js/app.js` and `sw.js`, as the README asks, so that saved offline copies update together.

## Needs owner decision

These change clinical wording, triage advice or what is recorded, so nothing was changed. The app behaviour is confirmed for all of them (high confidence). The last column says how far I checked the guidance myself.

| ID | What the app does now | Decision needed | Guidance check |
|---|---|---|---|
| C01 Critical | Respiratory rate 0 plus Unresponsive shows amber advice: urgent review, observations at least hourly. | Wording and trigger for an immediate emergency or arrest prompt. | High: [RCUK 2025 algorithm](https://www.resus.org.uk/sites/default/files/2025-10/Adult%20in%20hospital%20algorithm%202025.pdf) treats absent signs of life, or doubt, as cardiac arrest. |
| C02 High | NEWS2 0 plus "I am worried" stays green, with 12-hourly monitoring. | Whether recorded concern should override the routine advice, and the wording. | High for urgent review on concern alone: [RCP additional guidance, p. 6](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf). |
| C03 High | Scale 2 is offered on an 88-92% target alone. SpO2 90% on air scores 3 on Scale 1 and 0 on Scale 2. | New hint wording, and whether to ask for confirmation. | High: [RCP, p. 5](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) requires hypercapnic respiratory failure confirmed on blood gas and a documented decision. |
| C04 High | First contact gives the same advice for NEWS2 5 and 7. | Separate wording for 7 or more. | High that the responses differ: [RCP, p. 4](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf). |
| C05 High | A single parameter scoring 3 says the team "will review", without "urgent". | Add urgency, and the extra step when infection is suspected. | High for suspected infection: [NICE NG253, 1.6.2](https://www.nice.org.uk/guidance/ng253/chapter/evaluating-risk) asks for high-priority review by FY2 or above. |
| C06 High | The sepsis prompt cites NG253 for everyone aged 16 or over. | Add the pregnancy exclusion and the maternity guideline. | High for the exclusion: [NICE NG253](https://www.nice.org.uk/guidance/ng253). I did not check the six-week definition in NG255. |
| C07 High | One handover option reads "DNACPR / ReSPECT in place". | How to record the plan and the CPR recommendation separately. | High: [RCUK](https://www.resus.org.uk/sites/default/files/2025-05/Guidance%20for%20people%20with%20a%20ReSPECT%20form.pdf) says a ReSPECT form may recommend that CPR is attempted. |
| C08 High | Post-fall GCS is a total only. | Whether to add E, V and M boxes, handling of untestable parts, and the deterioration wording. | High for the components: [NICE NG232, 1.3.3](https://www.nice.org.uk/guidance/ng232/chapter/Recommendations). |
| C09 High | "Deep tissue injury" alone triggers the "Category 3 at least" note. | Corrected wording. | Not rechecked. |
| C10 Medium | "Device-related" replaces the ulcer category. | Whether to add separate device, tissue type and category fields. | Not rechecked. |
| C11 Low | PURPOSE T is described as giving a score. | Wording. | Not rechecked. |
| C12 Medium | VIP 5 with "removed" still suggests resiting. VIP 4 and 5 do not say the signs are extensive. | VIP wording and actions. | Not rechecked. |
| C13 Medium | MUST score 3 with risk "Low" can be copied. | Whether the app may compare score and category, given the README note on BAPEN permission. | Not rechecked. |
| C14 (rest) Medium | Weight loss of 5% or more is amber whatever the time period, and whether or not it was planned. | Keep, remove or limit the amber cue. | Not rechecked. |

### Smaller choices to confirm

- **Leaving a copied note:** the app still asks before discarding, even if the note has been copied. This is the safer default but adds a tap.
- **Other possible contradictions:** pairs such as "Clear, straw-coloured" with "Cloudy" can still be ticked together, because whether they conflict is a clinical judgement. "Blanching redness" on a site ticked as intact is allowed for the same reason.
- **"Nothing here is saved or sent":** this banner is right for notes, but the role is saved if the user asks. The privacy notice now says so; the banner and home page wording are unchanged.
- **Privacy notice:** please read the new wording and its date (26 December 2026) before release.

## Final results

| Check | Before | After |
|---|---|---|
| `npm test` (smoke test and unit tests) | 22 of 22 passed | 31 of 31 passed |
| `node tests/e2e.mjs` (Chromium) | 66 of 66 passed | 109 of 109 passed |
| Build (`node scripts/smoke-test.js`, the Netlify command) | Passed | Passed (17 offline files, version 1.1.5) |

- **Fails before, passes after:** the new tests were run against the original code. All 11 new or extended unit tests failed, and each of B01 to B14 failed at least one browser check. Some of the unit tests fail there simply because the new checking functions do not exist; the browser checks show the faults themselves.
- **Existing tests changed:** the browser suite now discards an unfinished note when it moves between templates, because of B05, and uses a local copy of the logo so it no longer depends on GitHub.
- **Set-up:** the project has no lock file or dependencies to install. The browser tests used the Playwright already on this computer.
- **Not tested:** real phones, screen readers, Safari, Firefox, the live site, or the app shown inside emevidence.org.
