# Search discovery report: jupiterpowerwash.com

Date: 2026-12-10. Scope: the live site (repo `SudoSuOps/jupwash`), its 12 local domains and the
infrastructure in front of it. Verdicts follow PencilCore rules: **TRUE** = requirement met and
checked; **FALSE** = conclusively not met; **UNKNOWN** = not enough evidence from here. Neither FALSE
nor UNKNOWN counts as cleared.

Evidence used:
- Repo at `0913f6e` plus this branch. `tests/search-discovery.test.mjs` encodes each requirement (11
  tests), next to the 23 existing site tests: **34/34 pass** (`npm test`).
- Live fetch of `https://jupiterpowerwash.com/robots.txt` and `/tequesta`: both served, content
  identical to the repo, full text in the HTML, phone 561.532.7120 only.
- Not reachable from the audit sandbox (network policy): raw HTTP headers, user-agent-specific
  crawler tests, DNS records, and the 12 local domains. Those items are marked UNKNOWN below.

## Verdicts

| # | Requirement | Verdict | Evidence / note |
|---|---|---|---|
| 1 | XML sitemap | **TRUE** | `/sitemap.xml`, 16 URLs. Test: sitemap equals the set of indexable canonicals, no noindex page listed. Lastmod refreshed for changed pages. |
| 2 | Public robots.txt | **TRUE** | Live fetch OK. Allows all, explicitly welcomes GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended; points to the sitemap. |
| 3 | Crawlable server-rendered HTML | **TRUE** | Static HTML on Cloudflare Pages, no client rendering. Test: every indexable page has one H1 and 100+ words (town pages 300+) before any JavaScript. Fixed here: the homepage had no `<main>` landmark. |
| 4 | LocalBusiness JSON-LD | **TRUE** | `LocalBusiness` + `HomeAndConstructionBusiness`, `@id` `/#business`, phone, address, geo, hours, areaServed, offers, priceRange, parent org with D-U-N-S. Town pages reference it via `provider`. `sameAs` stays empty until real profile URLs exist. No rating/review markup (test-enforced). |
| 5 | Accurate service areas | **TRUE** (as published) | Schema, llms.txt, the chat bot and town pages agree on Jupiter, Jupiter Island, Jupiter Inlet Colony, Tequesta, Palm Beach Gardens, Juno Beach (+ Abacoa, Admiral's Cove inside Jupiter). Test-enforced. Fixed here: each town page's FAQ listed its own town twice ("Tequesta ... along with ... Tequesta"). See #14 for Hobe Sound / North Palm Beach. |
| 6 | Name and phone "JUP Power Wash — 561-600-WASH" | **FALSE as written; resolved** | **Founder decision (2026-12-10): keep "Jupiter Power Wash / 561.532.7120".** The NAP test now locks that in. Site is consistent with itself (now test-enforced) but on **Jupiter Power Wash / 561.532.7120** everywhere: 19 pages, schema, llms.txt, chat bot, email, yard signs. Whether 561-600-WASH (561-600-9274) is live and owned: UNKNOWN. Needs a founder decision, see below. |
| 7 | Canonical URLs | **TRUE** | Every indexable page has an absolute canonical on `https://jupiterpowerwash.com`, matching its sitemap entry (test). `*.pages.dev` hosts send `X-Robots-Tag: noindex`. www→apex and http→https redirects on the live host: UNKNOWN (not testable from here). |
| 8 | Unique titles and descriptions | **TRUE** | Test: no duplicates among 16 indexable pages; titles ≤ 60 chars, descriptions ≤ 160. |
| 9 | Genuine service-area landing pages | **UNKNOWN** | 7 pages, one per served place, each with its own local copy, honest images, linked from the homepage and `/neighborhoods/`, no microsites. But they are 336–414 words and share 64–75% of their text with each other, and carry no real local proof (completed jobs, reviews). Google decides "genuine" vs "thin"; it cannot be proven by a test. Fix path: add real, consented job notes per town from Clean Reports as jobs happen (no client names). Do not invent them. |
| 10 | Half-day $495 | **TRUE** | Schema offer "up to 5 hours", every town page `Service.offers`, body copy, FAQ, llms.txt (test). |
| 11 | Full-day $995 | **TRUE** | Same places, "up to 10 hours" (test). |
| 12 | Mobile optimization | **TRUE** (markup) / **UNKNOWN** (speed) | Viewport tag on every page (test), responsive CSS, srcset images with width/height, lazy loading. Core Web Vitals field data: UNKNOWN (no Search Console / CrUX access from here). |
| 13 | Click-to-call and booking conversion tracking | **FALSE → TRUE in this PR** | Before: no tracking of any kind. Now: `js/track.js` on every page with a call/text link records `call_click`, `text_click`, `email_click`, plus `lead_submit` after a contact or coaster form succeeds. First party, no cookies, no IP or phone stored; it carries the first-touch `utm_source`, so each local domain's calls are countable. Events go to `POST /api/event` on the Worker (allow-listed, rate-limited, logged to Workers observability) and to `window.dataLayer` for a future GA4/Ads tag. There is no online booking; the contact form is the booking conversion. **Live only after the Worker is redeployed** (`wrangler deploy` in `worker/`); until then beacons fail silently. |
| 14 | Target communities | **TRUE** for 8 of 10, **FALSE** for 2 | Jupiter (homepage), Tequesta, Jupiter Island, Juno Beach, Palm Beach Gardens, Abacoa, Admiral's Cove, Jupiter Inlet Colony: pages live. **Hobe Sound and North Palm Beach have no page on purpose**: they are outside the published service area, and a page for a place you don't serve is a doorway page. Their domains forward to `/neighborhoods/`. Founder decision needed. |
| 15 | Geographic domain portfolio audit | **TRUE** (config) / **UNKNOWN** (live) | 12 domains mapped in `seo/neighborhood-domains.json`; each forwards to an indexable page with `utm_source` (test). Per Dec 10 change log they are Porkbun 301 forwards. Live status codes, single hop and HTTPS on apex + www: not testable from here. Check each with `curl -sI https://<domain>/` and `https://www.<domain>/` (expect one `301` to the mapped URL). |
| 16 | Consolidate duplicate content | **TRUE** | One indexable host; no domain serves its own copy (test); old `/neighborhoods/<slug>` and no-hyphen paths 301 to the top-level pages; pages.dev noindex; source paths return a real 404 with noindex. |
| 17 | No doorway pages or artificial backlinks | **TRUE** (site) / **UNKNOWN** (backlinks) | No microsites, no pages for unserved places, no link schemes in the repo. Inbound link profile: UNKNOWN (needs Search Console / Bing Webmaster). |
| 18 | Bunny, Pangolin or other infra doesn't block legit crawlers | **UNKNOWN** | Today the site is **not** behind Bunny or Pangolin: it is Cloudflare Pages + a Cloudflare Worker (repo `_headers`, `functions/`, `worker/wrangler.toml`). robots.txt allows every crawler and a non-browser fetch got full pages. Not checked: Cloudflare dashboard bot settings. **Action:** Cloudflare → Security → Bots: confirm "Block AI bots" is off and Bot Fight Mode is not challenging verified bots. For the later move off Cloudflare: Pangolin resources are login-protected by default, so the site resource must be public (no SSO); Bunny Shield / WAF rules must allow verified Googlebot, Bingbot and the AI search bots. |
| 19 | No fabricated reviews, locations or completed projects | **TRUE** | No review or rating markup (test). Images are labeled illustrations or "South Florida living. Not a job photo." No client names. The street address (1609 Berkshire Ave) is founder-supplied and already published; see note below. |
| 20 | Search engine accounts (GBP, Bing Places, Search Console, Bing Webmaster, IndexNow) | **UNKNOWN** | No access from here. These, plus real reviews, are the biggest local-pack levers left. |

## Decisions for the founder

1. **Name and phone (NAP). DECIDED 2026-12-10: keep Jupiter Power Wash / 561.532.7120.** The ask said "JUP Power Wash — 561-600-WASH"; every surface says
   "Jupiter Power Wash — 561.532.7120". Recommendation: keep **Jupiter Power Wash** as the listed
   name (matches the domain, brand kit, signs and any Google profile); use "JUP" as a nickname in
   copy. Switch the phone only once 561-600-WASH rings through and is on the Google Business Profile,
   then swap it everywhere in one PR (the NAP test fails on a partial swap). A vanity number can be
   shown as "561-600-WASH (9274)" while `tel:` links use digits.
2. **Hobe Sound and North Palm Beach.** Either add them to the service area (then a real page is
   fine) or keep them out (current state, domains forward to the hub).
3. **Public street address.** If 1609 Berkshire Ave is a home and customers don't visit, Google
   wants a service-area business with the address hidden on the Business Profile. The site schema can
   keep the address, but it must match what the profile shows.

## Does it pencil?

**Yes, conditionally.**
- This PR costs nothing to run: static files plus a few log lines on the existing Worker.
- The 12 local domains cost about $11–12 each a year at renewal, roughly **$140/yr**. One half-day
  job ($495) a year from search covers that more than three times. Until today nobody could tell
  whether they bring in any jobs; with `utm_source` + call tracking, each domain's calls are now
  countable. Re-check in 90 days and let any domain that shows zero visits and zero calls lapse at renewal.
- Margin per job is still UNKNOWN (labor cost not supplied), so ROI is measured in jobs, not dollars.
- The next dollar of search value is not on the site. It is a verified Google Business Profile with
  real reviews, then Bing Places and consistent citations. Those cost time, not money.
