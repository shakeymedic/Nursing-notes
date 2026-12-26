# End-to-end test findings

Tested 26 December 2026 on version 1.1.5 (commit 921563f), in Chromium only, at phone (390 x 844) and desktop (1280 x 800) size.

17 faults found, all fixed in the working copy. Nothing has been committed. No clinical wording, scores or thresholds were changed.

- The app was served from this folder with its live security headers. All outside addresses were blocked and the logo was replaced by a local file. The app has no sign-in, payments or database.
- Every fault was seen twice, each time in a new browser session, on the original code. The same steps passed twice after the fix.
- Each fault has a lasting test in `tests/` that failed on the original code and passes now.
- Screenshots of the faults, taken before the fixes, are in `tests/e2e-explore/screenshots/`, named by fault number and screen size. The E17 pictures are the PDF output. Faults about focus, history or screen readers do not show much in a picture; the steps are the better evidence.

Severity: **High** = could leave out or expose something important. **Medium** = a user gets stuck or misled. **Low** = untidy or minor.

"How sure" covers two things: that the fault is real in Chromium, and how likely it is on other browsers.

## Findings

| ID | Severity | Journey and size | Steps | Expected | Actual (before the fix) | How sure | Screenshot | Status |
|---|---|---|---|---|---|---|---|---|
| E04 | High | Filling in a date or time; both sizes | Deteriorating patient: tick Air, type only the hour in "Time escalated", then Copy note. Same with the day only in "Date inserted" on Cannula check (tick Left first) | Told to finish the time, or that it is missing | "Copied". The box shows 02:-- PM, but the note has no escalation time and nothing says so | Certain in Chromium. Phone pickers rarely allow a half-filled time, so it is mostly a risk with a keyboard | `E04-time-phone.png`, `E04-time-desktop.png`, `E04-date-phone.png`, `E04-date-desktop.png` | Fixed |
| E05 | High | Patient detail warning; both sizes | Handover: in Situation type "Rang son on +44 7700 900123", "Rang daughter on 0121 496 0123", "Spoke to Mrs O'Neill", "Spoke to Mrs J Smith" or "Spoke to Mr SMITH" | The warning the README and privacy notice describe for phone numbers and titled names | No warning, so the note copies straight away. The +44 rule could never match, and landlines were not covered | Certain (same on every browser) | `E05-phone.png`, `E05-desktop.png` | Fixed |
| E01 | Medium | Copying; phone | Open any note, tap Copy note without filling anything in | Told there is nothing to copy | Nothing appears to happen: the message is far below, off screen | Certain | `E01-phone.png` | Fixed |
| E02 | Medium | Copying; phone | Fill in a field, tap Copy note when the browser refuses clipboard access (refusal simulated) | Told to copy by hand | Nothing appears to happen: message and selected text are off screen | Certain about the display. How often browsers refuse is not known | `E02-phone.png` | Fixed |
| E03 | Medium | Copying; phone | Fill in a field, clear Time of care, tap Copy note | Told the time is missing | Page jumps to the time box with no explanation | Certain | `E03-phone.png` | Fixed |
| E11 | Medium | Poor signal; phone | Visit once, then reload when the connection accepts requests but never answers | The saved copy opens after the app's 4 second limit | 12.4 seconds, because three loading steps each wait 4 seconds | Certain for a connection that hangs completely. Fully offline was always fine | `E11-phone.png` | Fixed (4.8 s) |
| E17 | Medium | Printing; both sizes | Switch to dark mode, fill in Handover, print | Dark text on white paper | Pale grey text on white paper | Certain in Chromium's PDF output; not tried on a real printer | `E17-phone.png`, `E17-desktop.png` | Fixed |
| E15 | Medium | Keyboard; phone | Deteriorating patient: press Tab through the form | The control in use is always visible | 6 stops are hidden behind the bottom copy bar, e.g. "Air" and "Background" | Certain in Chromium. Likely with a phone keyboard's Next key, not tested | `E15-phone.png` | Fixed |
| E08 | Low | Paragraph layout; both sizes | Handover: type "Settled overnight.", "Pain controlled.", a blank line, "Eating well" on separate lines; choose Paragraph | Readable sentences | "Settled overnight., Pain controlled., , Eating well." | Certain (same on every browser) | `E08-phone.png`, `E08-desktop.png` | Fixed |
| E06 | Low | Patient detail warning; both sizes | Handover: Situation "Near Miss", Background "Known asthma" | No warning | Warns of a name with a title, and "Go to the text" goes to the role box | Certain, but uncommon wording | `E06-phone.png`, `E06-desktop.png` | Fixed |
| E07 | Low | Patient detail warning; both sizes | Skin check: add an area, type "Mrs Jones, 2 cm" in Size / notes, press Go to the text | Cursor goes to that text | Goes to the Site drop-down | Certain | `E07-phone.png`, `E07-desktop.png` | Fixed |
| E09 | Low | Odd input; both sizes | Handover: type only spaces in Situation, then All notes | Treated as empty | Shows "1 recorded" and asks whether to discard a note that is empty | Certain | `E09-phone.png`, `E09-desktop.png` | Fixed |
| E10 | Low | Back button; both sizes | Home, open Handover, type, Back, Discard note, then Back again | Goes to the page before the app | Reopens a blank Handover note | Certain in Chromium; very likely elsewhere | `E10-phone.png`, `E10-desktop.png` | Fixed |
| E12 | Low | Printing; desktop | Print any note on landscape A4 | Note uses the page width | Note is squeezed into 56% of the width. No text is lost | Certain in Chromium | `E12-desktop.png` | Fixed |
| E13 | Low | Screen reader; both sizes | Move through the home page by region | All four groups are named | "Acute care" and "Routine care" have no name (the space broke the link to the heading) | Certain from the accessibility tree; not tried with a real screen reader | `E13-phone.png`, `E13-desktop.png` | Fixed |
| E14 | Low | Keyboard; both sizes | Skin check: add two areas, remove the first with Enter | Focus stays near by | Focus is lost to the top of the page | Certain | `E14-phone.png`, `E14-desktop.png` | Fixed |
| E16 | Low | Dark mode; both sizes | Leave the app open while the device changes from light to dark | Button offers light mode | Button still says "Switch to dark mode" | Certain | `E16-phone.png`, `E16-desktop.png` | Fixed |

## Not fixed: decisions for the owner

These were seen twice at both sizes unless stated. They are choices about how the app should behave, or clinical limits, so they were left alone.

| ID | What happens | Why it is a decision | How sure | Status |
|---|---|---|---|---|
| N1 | Height typed in metres (1.75) with weight 70 kg gives a BMI of 228571.4 kg/m². The app says "Unusual value: please check it" but still copies the note | Needs a clinical decision on the lowest height to refuse | Certain | Not fixed |
| N2 | Capillary glucose has no "unusual value" check: 999 is accepted without a prompt | Needs clinically agreed limits | Certain | Not fixed |
| N3 | A time of care in the future (2030) copies without a prompt | May be a typing slip, but nothing in the app says it should be refused | Certain | Not fixed |
| N4 | "mrs jones", "b15 2th" and "B152TH" do not trigger the patient detail warning | Catching them would also flag ordinary text such as "L5 2cm". The privacy notice already says the warning cannot catch everything | Certain of the behaviour; the false alarm rate is a judgement | Not fixed |
| N5 | Leaving a note that has just been copied still asks "Discard this note?" | Safe, but an extra tap every time | Certain | Not fixed |
| N6 | Phone only: after copying, an edit shows "Changed since copy" off screen. The copy button does go back to "Copy note" | Showing it would need a new message in the bottom bar | Certain | Not fixed |

## Journeys that passed

Both sizes unless stated, before and after the fixes.

- First visit: 11 notes listed, no sideways scroll, no console errors or failed requests.
- All 11 notes: every visible field filled in, including symbols, emoji, HTML and a 240-letter word. Every answer reached the note, and the copied text matched the preview in both layouts.
- Privacy: nothing typed was sent anywhere or saved on the device.
- Odd numbers: negatives, "1e3", 101% oxygen and non-Latin digits refused; "37,5" accepted as 37.5; 370 °C queried.
- Search: matches, no matches, extra spaces, symbols, and clearing.
- Back, Escape and repeated Back with an unfinished note: it asks, and Keep writing loses nothing.
- Reload with an unfinished note: the browser asks first, and staying loses nothing.
- Unknown note address goes to the home page; direct links to notes work.
- Offline after one visit: reload, open a note, copy, and the privacy page.
- Clear needs two taps, then empties the note.
- Printing a long note in portrait: all text shown, form hidden.
- Time of care uses UK time in summer and winter (phone only).
- The app still works when the browser blocks storage.

## Checks run

| Check | Original code with the new tests | Fixed code |
|---|---|---|
| `npm test` (smoke test and unit tests) | 40 pass, 3 fail | 43 pass, 0 fail |
| `node tests/e2e.mjs` | 21 checks fail, all for the faults above | 138 pass, 0 fail |

To repeat the exploration: `node tests/e2e-explore/sweep.mjs` and `node tests/e2e-explore/probes.mjs`. A probe takes a screenshot only when it finds a fault. Set `E2E_ROOT` to the folder of another version to test that one instead.

## Not tested

- Safari, Firefox, and real phones, printers or screen readers.
- The live Netlify site.
- The app shown inside emevidence.org.

The version number was not raised. The README asks for `VERSION` and `SW_VERSION` to go up together at release.
