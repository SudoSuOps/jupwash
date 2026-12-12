# Jupiter Power Wash customer experience review

12 December 2026 · Baseline 625f482 · Residential, neighborhood, specialty, coaster and post-visit flows

## Findings and changes

| Customer moment | Friction found | Change and verification |
| --- | --- | --- |
| First visit | The primary photo action depends on a texting app. The phone header hid the quote button. | Keep free quotes available in the header. Show visit duration, both residential prices, photo text and phone options without relying on a messaging app. Label the new responsive fleet artwork as an illustration. |
| Deciding what fits | Two price claims sat next to a yearly plan. Specialty cleaning is separate. | Link each visit to the request form. Show $495 for up to five hours, $995 for up to ten, and $1,495 for two full days. Solar, commercial and car requests have their own scope. |
| Choosing a town | Customers arriving via a local page had to select their town again. | Carry an approved area slug into an editable town selector. Abacoa and Admirals Cove map to Jupiter. Rebuild the seven town pages from the generator. |
| Asking for an estimate | The original form requested details before asking what needed cleaning. Customers learned late that one method of contact was enough. | Lead with multi-select services, then optional notes, photo previews, job location and reply details. Name, location and one contact method remain required. SMS consent remains optional and unchecked. |
| Sending photos | The submitted set could differ from the customer's selection, without clear notice. | Preview each prepared photo before sending. Add or remove images across picks. Flag unreadable files and over-limit selections. A failed request leaves the draft intact. |
| Delivery | Two different forms handled responses separately. The success text gave no reference and a confirmation email assumed a residential job. | Share the controller and preserve coaster codes. Display a reference after successful acceptance. Distinguish a request from a booking. Server changes clarify confirmations, handle attachment errors and reduce customer data in diagnostics. |
| Navigating and getting help | Mobile navigation lacked Escape dismissal. The chat control could cover form fields. | Add keyboard dismissal and focus handling, keep chat clear of the estimate form and route its estimate shortcut to the quote page. |
| Trust | Counts and a satisfaction percentage had no supporting records in the repository. | Replace these measures with service details. Keep sample artwork separate from actual work. Existing testimonials and insurance statements need verification by the operator before reuse in other marketing. |
| After the visit | The sample showed illustrations where the real report contains written visit data. An unavailable report looked like a missing report. | Explain link sharing and written reports. Show retry on connection errors. Reveal print and rebook controls after a successful load. Hide a previous report link when a crew member changes the record. |

## Regression checks

Run `npm run build` with Node.js 22 or later. Rebuild location pages with `python3 scripts/build_neighborhoods.py`. Run `python3 scripts/version_assets.py` after changes to shared assets. A second generation should leave tracked files unchanged.

The test suite covers internal links and fragments across 19 HTML pages, 16 indexable URLs, service-area boundaries, canonical tags, structured data, phone consistency, asset versions, photo handling, duplicate submissions, permission-aware replies and mocked API delivery. It includes success and failure controls for contact requests. The test doubles send no leads, email or SMS.

## Release and measurement

1. Check both Cloudflare Pages builds against the merged Git commit. Confirm the new copy, pricing, estimate controls and town handoff on the primary domain.
2. Track the API Worker separately. A successful static deployment alone cannot confirm the version of the email handler. Confirm its revision before relying on the new server behavior.
3. After release, compare first-touch sources, successful requests and phone or message clicks over equal windows. A click does not establish a completed call, booking or paid job. Establish actual booking rates from operator records.
4. Review the existing contact inbox and service process separately for response times and resolved leads. Never put household details in campaign parameters or event names.

No live customer submissions, production report creation, paid advertising, domain changes or directory updates are part of these checks.
